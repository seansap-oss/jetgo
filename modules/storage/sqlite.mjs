import { DatabaseSync } from "node:sqlite";

export function openDatabase(path = ":memory:") {
  const db = new DatabaseSync(path);
  db.exec(
    "PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000; PRAGMA journal_mode = WAL;",
  );
  return db;
}

// No network calls inside a transaction. Writers serialize even across connections.
/** @template T @param {DatabaseSync} db @param {()=>T} fn @returns {T} */
export function write(db, fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export class RuleError extends Error {}
/** @param {unknown} condition @param {string} [message] @returns {asserts condition} */
export function check(condition, message = "Invalid request") {
  if (!condition) throw new RuleError(message);
}
