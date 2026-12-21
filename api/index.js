import { supportLink } from "../modules/translation/attachments.mjs";
import { mediaReady } from "../modules/jetgo/media.mjs";
import { search } from "../modules/booking/service.mjs";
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
import { application } from "../modules/jetgo/app.mjs";
import { RuleError } from "../modules/storage/sqlite.mjs";

const path = "jetgo/pilot-v1.sqlite";
// The private download is an HTTP response. Use the store metadata's
// canonical version for writes, never a newer version than we actually read.
const version = (s) => s?.replace(/^W\//, "").replace(/^"(.+)"$/, "$1");
class Conflict extends Error {}
const pending = new Map();
function throttle(req, route) {
  if (!["register", "login"].includes(route)) return false;
  const ip =
    req.headers["x-vercel-forwarded-for"] ||
    req.socket?.remoteAddress ||
    "edge";
  const now = Date.now();
  for (const [k, r] of pending) if (r.until < now) pending.delete(k);
  const r = pending.get(ip) || { until: now + 60000, n: 0 };
  pending.set(ip, r);
  return ++r.n > 12;
}
async function execute(route, data, session) {
  const old = await get(path, { access: "private", useCache: false });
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
      "PRAGMA journal_mode=DELETE; PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON",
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
          const meta = await head(path);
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
      result = await app.dispatch(route, data, session, (s) => (cookie = s));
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
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  const route = req.query.op;
  if (
    req.method !== "POST" ||
    req.headers.origin !== "https://" + req.headers.host ||
    req.headers["x-lantern"] !== "1" ||
    req.headers["content-type"] !== "application/json"
  )
    return res.status(403).json({ error: "Use jetgo on this site." });
  if (
    typeof route !== "string" ||
    !/^\w{1,22}$/.test(route) ||
    req.body?.constructor !== Object ||
    JSON.stringify(req.body).length >
      (route === "assist"
        ? 3610000
        : route === "scan"
          ? 1110000
          : route === "trips"
            ? 32768
            : 8192)
  )
    return res.status(400).json({ error: "Check the request." });
  if (throttle(req, route))
    return res.status(429).json({ error: "Please wait a minute." });
  if (route === "capabilities")
    return res.json({
      wechat: supportLink(process.env),
      media: mediaReady(process.env),
      translate: !!process.env.GROQ_API_KEY,
      ai: !!process.env.GROQ_API_KEY,
      gemini: !!process.env.GEMINI_API_KEY,
      stays:
        !!process.env.DUFFEL_ACCESS_TOKEN && process.env.DUFFEL_STAYS === "1",
      amap: !!process.env.AMAP_WEB_SERVICE_KEY,
    });
  // Guest searches need no session, storage reads or third-party requests.
  if (route === "travel" && req.body.action === "search") {
    try {
      return res.json(search(req.body.query, process.env));
    } catch (error) {
      return res.status(400).json({
        error:
          error instanceof RuleError ? error.message : "Check your search.",
      });
    }
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN || !process.env.JETGO_ADMIN_PASSWORD)
    return res.status(503).json({
      error: "Private storage is not configured for this environment.",
    });
  for (let i = 0; i < 3; i++) {
    try {
      const { result, cookie } = await execute(
        route,
        req.body,
        req.cookies?.["__Host-jetgo"],
      );
      if (cookie) res.setHeader("Set-Cookie", cookie);
      return res.json(result ?? null);
    } catch (error) {
      if (error instanceof Conflict && i < 2) continue;
      if (error instanceof RuleError)
        return res.status(400).json({ error: error.message });
      console.error(
        "jetgo request failed",
        route,
        error.name,
        error.code || "",
        error.constructor?.name,
        error.stack
          ?.split("\n")
          .filter((line) => /^\s+at /.test(line))
          .slice(0, 5),
      );
      return res.status(503).json({
        error:
          "Unable to save or load right now. Please refresh before retrying.",
      });
    }
  }
}
