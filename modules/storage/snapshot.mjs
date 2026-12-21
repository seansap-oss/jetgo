import { get, head, put } from "@vercel/blob";
import { DatabaseSync } from "node:sqlite";
import {
  mkdtempSync,
  writeFileSync,
  readFileSync,
  unlinkSync,
  rmdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { application } from "../jetgo/app.mjs";
import { RuleError } from "../storage/sqlite.mjs";

const path = "jetgo/pilot-v1.sqlite";
// The private download is an HTTP response. Use the store metadata's
// canonical version for writes, never a newer version than we actually read.
const version = (s) => s?.replace(/^W\//, "").replace(/^"(.+)"$/, "$1");
export class Conflict extends Error {}
export async function execute(route, data, session, ctx) {
  const old = await get(path, {
    access: "private",
    useCache: false,
    abortSignal: AbortSignal.timeout(8000),
  });
  const dir = mkdtempSync(join(tmpdir(), "jetgo-")),
    file = join(dir, "state.db");
  let db,
    tag = old?.blob.etag,
    recorded = 0,
    cookie = null,
    external = false;
  try {
    if (old)
      writeFileSync(
        file,
        Buffer.from(await new Response(old.stream).arrayBuffer()),
        { mode: 0o600 },
      );
    db = new DatabaseSync(file);
    db.exec(
      "PRAGMA busy_timeout=3000; PRAGMA journal_mode=DELETE; PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON",
    );
    if (
      db
        .prepare(
          "SELECT 1 FROM sqlite_master WHERE type='table' AND name='jetgo_frozen'",
        )
        .get()
    )
      throw new RuleError(
        "Database migration in progress. Please try again shortly.",
      );
    const count = () => db.prepare("SELECT total_changes() n").get().n;
    async function save() {
      if (tag && recorded === count()) return;
      const buffer = readFileSync(file);
      if (buffer.length > 12582912)
        throw new RuleError(
          "Pilot storage capacity reached. Contact the administrator.",
        );
      try {
        if (old && !external) {
          const meta = await head(path, {
            abortSignal: AbortSignal.timeout(5000),
          });
          if (!tag || version(meta.etag) !== version(tag)) {
            console.warn(
              "Snapshot changed before write",
              tag?.length,
              meta.etag?.length,
            );
            throw new Conflict();
          }
          tag = meta.etag;
        }
        const result = await put(path, buffer, {
          access: "private",
          abortSignal: AbortSignal.timeout(9000),
          contentType: "application/octet-stream",
          addRandomSuffix: false,
          ...(tag
            ? { ifMatch: tag, allowOverwrite: true }
            : { allowOverwrite: false }),
        });
        tag = result.etag;
        recorded = count();
      } catch (e) {
        if (!(e instanceof Conflict))
          console.warn(
            "Snapshot write",
            e.constructor.name,
            tag?.length,
            tag?.startsWith('"'),
          );
        if (
          !external &&
          /precondition|already exists|etag/i.test(e.name + " " + e.message)
        )
          throw new Conflict();
        throw e;
      }
    }
    const app = application(
      db,
      process.env,
      async () => {
        await save();
        external = true;
      },
      true,
    );
    await app.bootstrap();
    app.cleanup();
    let result, problem;
    try {
      result = await app.handle(route, data, session, (s) => (cookie = s), ctx);
    } catch (e) {
      if (!(e instanceof RuleError)) throw e;
      problem = e;
    }
    await save();
    if (problem) throw problem;
    return { result, cookie };
  } finally {
    db?.close();
    try {
      unlinkSync(file);
      rmdirSync(dir);
    } catch {}
  }
}
