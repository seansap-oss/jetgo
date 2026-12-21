import { get, put } from "@vercel/blob";
import { DatabaseSync } from "node:sqlite";
import {
  mkdtempSync,
  readFileSync,
  writeFileSync,
  unlinkSync,
  rmdirSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { seal, unseal } from "../security/vault.mjs";
import { alert } from "../security/monitor.mjs";
const scope = "sqlite-backup-v1";
export function inspectCopy(bytes, restore = false) {
  const dir = mkdtempSync(join(tmpdir(), "jetgo-check-")),
    path = join(dir, "restore.sqlite");
  let db;
  try {
    writeFileSync(path, bytes, { mode: 0o600, flag: "wx" });
    db = new DatabaseSync(path);
    db.exec(
      "PRAGMA trusted_schema=OFF;PRAGMA foreign_keys=ON;PRAGMA secure_delete=ON;PRAGMA busy_timeout=2000",
    );
    if (
      db.prepare("PRAGMA integrity_check").get().integrity_check !== "ok" ||
      db.prepare("PRAGMA foreign_key_check").get()
    )
      throw Error("Integrity verification failed");
    const tables = new Set(
      db
        .prepare("SELECT name FROM sqlite_master WHERE type='table'")
        .all()
        .map((r) => r.name),
    );
    if (!tables.has("accounts") || !tables.has("sessions"))
      throw Error("Incomplete database");
    const events = tables.has("audit_logs")
      ? db
          .prepare(
            "SELECT * FROM audit_logs WHERE timestamp>=? ORDER BY timestamp",
          )
          .all(Date.now() - 48 * 3600000)
      : [];
    if (restore) {
      db.exec("BEGIN IMMEDIATE; DELETE FROM sessions");
      for (const table of [
        "families",
        "spent",
        "factor_setup",
        "recovery_codes",
      ])
        if (tables.has(table)) db.exec("DELETE FROM " + table);
      db.exec("COMMIT");
    }
    db.close();
    db = null;
    return { events, bytes: readFileSync(path) };
  } finally {
    db?.close();
    try {
      unlinkSync(path);
      rmdirSync(dir);
    } catch {}
  }
}
export function restoreBytes(encrypted, master) {
  return inspectCopy(unseal(master, scope, encrypted), true).bytes;
}
export async function backup(
  master,
  id,
  store = { get, put },
  now = Date.now(),
  exported,
) {
  async function download(name) {
    const r = await store.get(name, {
      access: "private",
      useCache: false,
      abortSignal: AbortSignal.timeout(7000),
    });
    if (!r?.stream) throw Error("Missing private file");
    return Buffer.from(await new Response(r.stream).arrayBuffer());
  }
  async function save(name, bytes, replace = true) {
    return store.put(name, bytes, {
      access: "private",
      contentType: "application/octet-stream",
      addRandomSuffix: false,
      allowOverwrite: replace,
      abortSignal: AbortSignal.timeout(7000),
    });
  }
  const data = exported ?? (await download("jetgo/pilot-v1.sqlite"));
  const { events } = inspectCopy(data);
  const day = Math.floor(now / 86400000),
    target = "jetgo/backups/day-" + (day % 14) + ".bin";
  await save(target, seal(master, scope, data));
  const encrypted = await download(target);
  const restored = unseal(master, scope, encrypted);
  if (!restored.equals(data)) throw Error("Backup mismatch");
  restoreBytes(encrypted, master);
  await save(
    "jetgo/security/events-" + (day % 31) + ".bin",
    seal(master, "audit-v1", Buffer.from(JSON.stringify(events))),
  );
  const failures = events.filter(
    (e) =>
      e.action === "login" &&
      e.status === "failed" &&
      e.timestamp > now - 86400000,
  ).length;
  const report = {
    verified: new Date(now).toISOString(),
    size: data.length,
    engine: exported ? "postgres" : "sqlite",
    slot: day % 14,
    failures,
  };
  await save("jetgo/security/latest.json", Buffer.from(JSON.stringify(report)));
  if (!exported && data.length > 9437184) await alert("storage-high", id);
  if (failures >= 20) await alert("login-failures", id);
  return report;
}
export async function latest() {
  const r = await get("jetgo/security/latest.json", {
    access: "private",
    useCache: false,
    abortSignal: AbortSignal.timeout(4000),
  });
  return r?.stream ? new Response(r.stream).json() : null;
}
