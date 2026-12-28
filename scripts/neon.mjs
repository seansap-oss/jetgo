import pg from "pg";
import { get, head, put } from "@vercel/blob";
import { readFileSync } from "node:fs";
import { neonConfig } from "../modules/storage/postgres/neon.mjs";
import {
  freezeImage,
  importPilot,
  exportPilot,
} from "../modules/storage/postgres/transfer.mjs";
import { seal, unseal } from "../modules/security/vault.mjs";
import { inspectCopy } from "../modules/storage/recovery.mjs";
import { createHash } from "node:crypto";

let step = "configuration";
async function run() {
  const env = process.env;
  if (env.VERCEL_ENV !== "production" || env.JETGO_DATABASE_URL) return;
  const owner = new pg.Client(neonConfig(env, true)),
    runtime = new pg.Pool({ ...neonConfig(env), max: 1 });
  step = "connect";
  await owner.connect();
  try {
    const q = (sql, args) => owner.query(sql, args);
    step = "schema";
    const {
      rows: [state],
    } = await q(
      "select to_regnamespace('jetgo') is not null installed,exists(select from pg_tables where schemaname='public') occupied",
    );
    if (!state.installed) {
      if (state.occupied) throw Error();
      await q("begin");
      for (const file of [
        "20261221000100_jetgo_private",
        "20261223000100_ai_control",
        "20261228000100_request_limits",
      ]) {
        const sql = readFileSync("supabase/migrations/" + file + ".sql", "utf8")
          .replaceAll(/,\s*anon,\s*authenticated/g, "")
          .replace(
            " NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS",
            "",
          );
        await q(sql);
      }
      await q("select set_config('jetgo.initial_secret',$1,true)", [
        neonConfig(env).password,
      ]);
      await q(
        "DO $$ BEGIN EXECUTE format('ALTER ROLE jetgo_server LOGIN PASSWORD %L',current_setting('jetgo.initial_secret')); END $$",
      );
      await q("commit");
    }
    step = "runtime access";
    const check = await runtime.query(
      "select current_user='jetgo_server' and not (rolsuper or rolcreatedb or rolcreaterole or rolbypassrls or rolreplication) and (select count(*)=46 and bool_and(rowsecurity) from pg_tables where schemaname='jetgo') ok from pg_roles where rolname=current_user",
    );
    if (!check.rows[0]?.ok) throw Error();
    if ((await q("select 1 from jetgo.cutover where singleton")).rowCount) {
      step = "verify";
      inspectCopy(await exportPilot(runtime));
      return;
    }
    step = "source";
    const path = "jetgo/pilot-v1.sqlite",
      blob = await get(path, { access: "private", useCache: false });
    if (!blob?.stream || !blob.blob.etag) throw Error();
    const bytes = Buffer.from(await new Response(blob.stream).arrayBuffer());
    inspectCopy(bytes);
    step = "backup";
    const key = env.JETGO_VAULT_KEY,
      scope = "sqlite-backup-v1",
      hash = createHash("sha256").update(bytes).digest("hex");
    await q(
      "create schema if not exists jetgo_archive; revoke all on schema jetgo_archive from public,jetgo_server; create table if not exists jetgo_archive.source(digest text primary key,image bytea not null); revoke all on jetgo_archive.source from public,jetgo_server; alter table jetgo_archive.source enable row level security",
    );
    await q(
      "insert into jetgo_archive.source values($1,$2) on conflict do nothing",
      [hash, seal(key, scope, bytes)],
    );
    const saved = (
      await q("select image from jetgo_archive.source where digest=$1", [hash])
    ).rows[0].image;
    if (!unseal(key, scope, saved).equals(bytes)) throw Error();
    console.log("Jetgo encrypted backup verified");
    step = "rehearsal";
    await importPilot(owner, bytes, true);
    step = "freeze";
    const frozen = await freezeImage(bytes);
    const clean = (t) => t?.replace(/^W\//, "").replace(/^"(.+)"$/, "$1");
    const tag = (await head(path)).etag;
    if (!tag || clean(tag) !== clean(blob.blob.etag)) throw Error();
    if (!bytes.equals(frozen))
      await put(path, frozen, {
        access: "private",
        ifMatch: tag,
        allowOverwrite: true,
        addRandomSuffix: false,
        contentType: "application/octet-stream",
      });
    step = "import";
    await importPilot(owner, frozen);
    step = "verify";
    inspectCopy(await exportPilot(runtime));
    console.log("Jetgo import verified");
  } finally {
    await runtime.end();
    await owner.end();
  }
}
run().catch((e) => {
  // A suspended legacy store may still list files while refusing private reads.
  // Only publish the public shell. No account access before verified cutover.
  if (step === "source" && e.constructor.name === "BlobError") {
    console.warn(
      "Jetgo legacy source unavailable. Account maintenance remains active.",
    );
    return;
  }
  console.error(
    "Jetgo setup stopped",
    step,
    /^[0-9A-Z]{5}$/.test(e.code) ? e.code : e.constructor.name,
  );
  process.exitCode = 1;
});
