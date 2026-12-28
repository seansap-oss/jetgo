import { DatabaseSync } from "node:sqlite";
import {
  readFileSync,
  mkdtempSync,
  writeFileSync,
  unlinkSync,
  rmdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { application } from "../../jetgo/app.mjs";
import { tables } from "./dialect.mjs";
import { begin } from "./runtime.mjs";
const transient = new Set(["sessions", "families", "spent", "factor_setup"]);
const digest = (data) => createHash("sha256").update(data).digest("hex");
const columns = (db, table) =>
  db
    .prepare("PRAGMA table_info(" + table + ")")
    .all()
    .map((c) => c.name);
async function temporary(data, callback) {
  const dir = mkdtempSync(join(tmpdir(), "jetgo-transfer-")),
    path = join(dir, "jetgo.sqlite");
  let db;
  try {
    if (data) writeFileSync(path, data, { flag: "wx", mode: 0o600 });
    db = new DatabaseSync(path);
    db.exec(
      "PRAGMA trusted_schema=OFF;PRAGMA journal_mode=DELETE;PRAGMA foreign_keys=ON",
    );
    application(db, {});
    db.exec(
      "CREATE TABLE IF NOT EXISTS media_permits(actor TEXT,stamp INTEGER)",
    );
    return await callback(db, path);
  } finally {
    db?.close();
    try {
      unlinkSync(path);
      rmdirSync(dir);
    } catch {}
  }
}
function verify(db) {
  if (
    db.prepare("PRAGMA integrity_check").get().integrity_check !== "ok" ||
    db.prepare("PRAGMA foreign_key_check").get()
  )
    throw Error("Source integrity check failed");
}
export async function freezeImage(bytes) {
  return temporary(bytes, async (db, path) => {
    verify(db);
    if (
      !db
        .prepare("SELECT 1 FROM accounts WHERE role='reviewer' AND enabled=1")
        .get()
    )
      throw Error("Uninitialized source");
    if (
      !db
        .prepare(
          "SELECT 1 FROM sqlite_master WHERE type='table' AND name='jetgo_frozen'",
        )
        .get()
    ) {
      db.exec("CREATE TABLE jetgo_frozen(stamp INTEGER NOT NULL)");
      db.prepare("INSERT INTO jetgo_frozen VALUES(?)").run(Date.now());
    }
    return readFileSync(path);
  });
}
export async function importPilot(client, bytes, rehearsal = false) {
  return temporary(bytes, async (db) => {
    verify(db);
    if (
      !db
        .prepare("SELECT 1 FROM accounts WHERE role='reviewer' AND enabled=1")
        .get()
    )
      throw Error("Missing enabled staff account");
    if (
      !rehearsal &&
      !db
        .prepare(
          "SELECT 1 FROM sqlite_master WHERE type='table' AND name='jetgo_frozen'",
        )
        .get()
    )
      throw Error("Refusing import without source freeze");
    const extra = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'",
      )
      .all()
      .filter((r) => r.name !== "jetgo_frozen" && !tables.includes(r.name));
    if (extra.length) throw Error("Unknown source tables. Migration stopped.");
    await client.query("BEGIN");
    try {
      await client.query("SET LOCAL search_path=jetgo,pg_catalog");
      await client.query("LOCK TABLE jetgo.cutover IN ACCESS EXCLUSIVE MODE");
      if ((await client.query("SELECT 1 FROM jetgo.cutover")).rows.length)
        throw Error("Target already initialized");
      const counts = {};
      for (const t of tables) {
        if (
          (await client.query("SELECT 1 FROM jetgo." + t + " LIMIT 1")).rows
            .length
        )
          throw Error("Nonempty target table " + t);
        if (transient.has(t)) continue;
        const cols = columns(db, t);
        if (!cols.every((c) => /^[a-z_]+$/.test(c)))
          throw Error("Unknown column in " + t);
        const rows = db.prepare("SELECT * FROM " + t + " ORDER BY rowid").all();
        for (let i = 0; i < rows.length; i += 100) {
          const values = [];
          const groups = rows
            .slice(i, i + 100)
            .map(
              (r) =>
                "(" +
                cols
                  .map(
                    (c) =>
                      "$" +
                      values.push(
                        r[c] instanceof Uint8Array ? Buffer.from(r[c]) : r[c],
                      ),
                  )
                  .join(",") +
                ")",
            );
          await client.query(
            "INSERT INTO jetgo." +
              t +
              " (" +
              cols.join(",") +
              ") VALUES " +
              groups.join(","),
            values,
          );
        }
        counts[t] = rows.length;
        if (
          Number(
            (await client.query("SELECT count(*) n FROM jetgo." + t)).rows[0].n,
          ) !== rows.length
        )
          throw Error("Count mismatch on " + t);
      }
      if (!rehearsal)
        await client.query(
          "SELECT setval(pg_get_serial_sequence('jetgo.desk_messages','id'),coalesce(max(id),0)+1,false) FROM jetgo.desk_messages",
        );
      await client.query(
        "INSERT INTO jetgo.cutover(source_digest) VALUES($1)",
        [digest(bytes)],
      );
      await client.query(rehearsal ? "ROLLBACK" : "COMMIT");
      return counts;
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    }
  });
}
// Retain the established encrypted backup format via a consistent read-only export.
// Session and setup material is intentionally excluded from the export.
export async function exportPilot(source) {
  return temporary(null, async (db, path) => {
    const client = await source.connect();
    try {
      await begin(client);
      db.exec("BEGIN");
      for (const t of tables) {
        if (transient.has(t)) continue;
        const cols = columns(db, t);
        const stmt = db.prepare(
          "INSERT INTO " + t + " VALUES(" + cols.map(() => "?").join(",") + ")",
        );
        const { rows, fields } = await client.query(
          "SELECT " +
            cols.join(",") +
            " FROM jetgo." +
            t +
            (["offers", "reservations", "messages", "audit_logs"].includes(t)
              ? " ORDER BY rowid"
              : ""),
        );
        for (const r of rows)
          stmt.run(
            ...cols.map((k, i) =>
              fields[i].dataTypeID === 20 && r[k] != null ? BigInt(r[k]) : r[k],
            ),
          );
      }
      db.exec("COMMIT");
      verify(db);
      await client.query("COMMIT");
      return readFileSync(path);
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }
  });
}
