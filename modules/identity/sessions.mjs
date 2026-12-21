import { randomBytes, createHash } from "node:crypto";
import { check, write } from "../storage/sqlite.mjs";
/** @param {string} t */
export const digest = (t) => createHash("sha256").update(t).digest("hex");
const secret = () => randomBytes(32).toString("base64url");
const minute = 60000;
/** @param {import("node:sqlite").DatabaseSync} db @param {()=>number} clock */
export function sessions(db, clock) {
  db.exec(`
CREATE TABLE IF NOT EXISTS account_security(account TEXT PRIMARY KEY REFERENCES accounts(id), token_version INTEGER DEFAULT 0,totp_ciphertext BLOB,totp_enabled INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS recovery_codes(account TEXT REFERENCES accounts(id),hash TEXT UNIQUE NOT NULL,PRIMARY KEY(account,hash));
CREATE TABLE IF NOT EXISTS families(id TEXT PRIMARY KEY, account TEXT REFERENCES accounts(id),version INTEGER,access TEXT UNIQUE,refresh TEXT UNIQUE,idle INTEGER,deadline INTEGER);
CREATE TABLE IF NOT EXISTS spent(hash TEXT PRIMARY KEY,family TEXT REFERENCES families(id) ON DELETE CASCADE);
CREATE INDEX IF NOT EXISTS spent_family ON spent(family);
CREATE TRIGGER IF NOT EXISTS end_family AFTER DELETE ON sessions BEGIN DELETE FROM families WHERE access=OLD.hash; END;
`);
  /** @param {string} key */
  function lookup(key) {
    return /** @type {import("../security/types.js").SessionRow|undefined} */ (
      stmt.get(key)
    );
  }
  function cleanup() {
    db.prepare(
      "DELETE FROM sessions WHERE hash NOT IN (SELECT access FROM families WHERE idle>? AND deadline>?)",
    ).run(clock(), clock());
  }
  const stmt = db.prepare(
    "SELECT f.*,a.handle,a.role,a.enabled,s.expires,c.token_version FROM families f JOIN sessions s ON s.hash=f.access JOIN accounts a ON a.id=f.account JOIN account_security c ON c.account=a.id WHERE f.access=?",
  );
  /** @param {import("../security/types.js").SessionRow|undefined} row */
  function active(row) {
    return (
      row?.enabled &&
      row.version === row.token_version &&
      clock() < row.deadline &&
      clock() < row.idle
    );
  }
  /** @param {import("../security/types.js").Principal} a */
  function issue(a) {
    const access = secret(),
      refresh = secret(),
      now = clock();
    db.prepare("INSERT OR IGNORE INTO account_security(account) VALUES(?)").run(
      a.id,
    );
    db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
      digest(access),
      a.id,
      now + 15 * minute,
    );
    db.prepare(
      "INSERT INTO families SELECT ?,account,token_version,?,?,?,? FROM account_security WHERE account=?",
    ).run(
      secret(),
      digest(access),
      digest(refresh),
      now + 30 * minute,
      now + (a.role === "traveler" ? 168 : 12) * 60 * minute,
      a.id,
    );
    return { access, refresh };
  }
  /** @param {string} token @param {string} [role] */
  function requireRole(token, role) {
    check(typeof token === "string" && token.length === 43, "Sign in required");
    const row = lookup(digest(token));
    check(
      row &&
        active(row) &&
        clock() < row.expires &&
        (!role || role === row.role),
      "Access denied",
    );
    return { id: row.account, handle: row.handle, role: row.role };
  }
  /** @param {string} [token] @param {string} [refresh] */
  function logout(token, refresh) {
    if (token)
      db.prepare("DELETE FROM sessions WHERE hash=?").run(digest(token));
    if (refresh)
      db.prepare(
        "DELETE FROM sessions WHERE hash=(SELECT access FROM families WHERE refresh=? OR id=(SELECT family FROM spent WHERE hash=?))",
      ).run(digest(refresh), digest(refresh));
  }
  /** @param {string} token */
  function refresh(token) {
    check(typeof token === "string" && token.length === 43, "Sign in required");
    const hash = digest(token);
    const spent = db.prepare("SELECT family FROM spent WHERE hash=?").get(hash);
    if (spent) {
      db.prepare(
        "DELETE FROM sessions WHERE hash=(SELECT access FROM families WHERE id=?)",
      ).run(spent.family);
      check(false, "Sign in required");
    }
    return write(db, () => {
      const f = db
        .prepare("SELECT access FROM families WHERE refresh=?")
        .get(hash);
      check(f && typeof f.access === "string", "Sign in required");
      const row = lookup(f.access);
      check(row && active(row), "Sign in required");
      const access = secret(),
        refresh = secret();
      db.prepare("INSERT INTO spent VALUES(?,?)").run(hash, row.id);
      db.prepare("UPDATE sessions SET hash=?,expires=? WHERE hash=?").run(
        digest(access),
        clock() + 15 * minute,
        f.access,
      );
      db.prepare("UPDATE families SET access=?,refresh=? WHERE id=?").run(
        digest(access),
        digest(refresh),
        row.id,
      );
      return { access, refresh };
    });
  }
  /** @param {string} access */
  function touch(access) {
    requireRole(access);
    db.prepare("UPDATE families SET idle=? WHERE access=?").run(
      clock() + 30 * minute,
      digest(access),
    );
  }
  /** @param {string} access */
  function expiry(access) {
    const f = lookup(digest(access));
    return (
      f && {
        idle: Math.min(f.idle, f.deadline),
        deadline: f.deadline,
        expires: f.expires,
      }
    );
  }
  /** @param {string} id */
  function revoke(id) {
    db.prepare(
      "UPDATE account_security SET token_version=token_version+1 WHERE account=?",
    ).run(id);
    db.prepare("DELETE FROM sessions WHERE account=?").run(id);
  }
  return {
    issue,
    refresh,
    requireRole,
    logout,
    touch,
    expiry,
    revoke,
    cleanup,
  };
}
