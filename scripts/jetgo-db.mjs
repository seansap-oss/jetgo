import pg from "pg";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { get, head, put } from "@vercel/blob";
import { connection, project } from "../modules/storage/postgres/client.mjs";
import {
  importPilot,
  exportPilot,
  freezeImage,
} from "../modules/storage/postgres/transfer.mjs";
import { executePostgres } from "../modules/storage/postgres/runtime.mjs";
import { randomUUID } from "node:crypto";
const stage = process.argv[2];
const migration = "supabase/migrations/20261221000100_jetgo_private.sql";
const config = parseEnv(readFileSync(".env.local", "utf8"));
async function main() {
  if (!config.JETGO_SETUP_DATABASE_URL) {
    console.log("Setup connection not supplied");
    process.exitCode = 2;
    return;
  }
  const uri = new URL(config.JETGO_SETUP_DATABASE_URL);
  const owner = connection(uri.href, "postgres");
  const client = new pg.Client(owner);
  await client.connect();
  try {
    const q = await client.query(
      "select current_user as actor, to_regnamespace('jetgo') is not null as installed, exists(select 1 from pg_roles where rolname='jetgo_server') as has_role, (select count(*) from pg_tables where schemaname='public') as public_tables",
    );
    const status = q.rows[0];
    if (status.actor !== "postgres") throw Error("Wrong owner");
    console.log({ project, ...status });
    if (stage === "check") return;
    const password = process.env.JETGO_RUNTIME_PASSWORD;
    if (!/^[A-Za-z0-9_-]{43}$/.test(password || ""))
      throw Error("Missing runtime key");
    uri.username = uri.hostname.startsWith("db.")
      ? "jetgo_server"
      : "jetgo_server." + project;
    uri.password = password;
    uri.search = "";
    if (stage === "install") {
      if (status.installed || status.has_role) throw Error("Existing objects");
      await client.query("BEGIN");
      try {
        await client.query(readFileSync(migration, "utf8"));
        for (const file of [
          "20261223000100_ai_control.sql",
          "20261228000100_request_limits.sql",
        ])
          await client.query(
            readFileSync("supabase/migrations/" + file, "utf8"),
          );
        await client.query(
          "select set_config('jetgo.initial_secret',$1,true)",
          [password],
        );
        await client.query(
          "DO $$ BEGIN EXECUTE format('ALTER ROLE jetgo_server LOGIN PASSWORD %L', current_setting('jetgo.initial_secret')); END $$",
        );
        await client.query("COMMIT");
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      }
    }
    const pool = new pg.Pool({ ...connection(uri.href), max: 1 });
    try {
      const grants = (
        await pool.query(`SELECT current_user AS username,count(*) total,
 count(*) filter(where rowsecurity) secured,
 count(*) filter(where has_table_privilege('anon',format('%I.%I',schemaname,tablename),'SELECT,INSERT,UPDATE,DELETE') or has_table_privilege('authenticated',format('%I.%I',schemaname,tablename),'SELECT,INSERT,UPDATE,DELETE')) exposed
 FROM pg_tables WHERE schemaname='jetgo'`)
      ).rows[0];
      console.log(grants);
      if (
        grants.username !== "jetgo_server" ||
        Number(grants.total) !== 46 ||
        grants.total !== grants.secured ||
        Number(grants.exposed)
      )
        throw Error("Unexpected grants");
      if (["import", "rehearse", "freeze"].includes(stage)) {
        const blob = await get("jetgo/pilot-v1.sqlite", {
          access: "private",
          useCache: false,
          abortSignal: AbortSignal.timeout(10000),
        });
        if (!blob?.stream) throw Error("No source");
        const bytes = Buffer.from(
          await new Response(blob.stream).arrayBuffer(),
        );
        if (stage === "freeze") {
          await importPilot(client, bytes, true);
          const path = "jetgo/pilot-v1.sqlite",
            tag = (await head(path, { abortSignal: AbortSignal.timeout(6000) }))
              .etag;
          const version = (s) =>
            s?.replace(/^W\//, "").replace(/^"(.+)"$/, "$1");
          if (!tag || version(tag) !== version(blob.blob.etag))
            throw Error("Concurrent write");
          await put(path, await freezeImage(bytes), {
            ifMatch: tag,
            allowOverwrite: true,
            access: "private",
            addRandomSuffix: false,
            contentType: "application/octet-stream",
            abortSignal: AbortSignal.timeout(9000),
          });
          console.log("Pilot writes paused following successful rehearsal");
          return;
        }
        const counts = await importPilot(client, bytes, stage === "rehearse");
        console.log({
          stage,
          accounts: counts.accounts,
          records: Object.values(counts).reduce((a, b) => a + b, 0),
        });
      }
      if (stage === "verify" || stage === "import") {
        const ctx = { id: randomUUID(), ip: "migration", agent: "operator" };
        const { result } = await executePostgres(
          "browse",
          { languages: ["en"] },
          undefined,
          ctx,
          pool,
        );
        if (!Array.isArray(result)) throw Error("Gateway check failed");
        console.log(
          "Export verified",
          (await exportPilot(pool)).length,
          "bytes",
        );
      }
    } finally {
      await pool.end();
    }
  } finally {
    await client.end();
  }
}
main().catch((e) => {
  console.error(
    "Jetgo setup stopped",
    /^[A-Z0-9_]+$/.test(e.code) ? e.code : e.name,
  );
  process.exitCode = 1;
});
