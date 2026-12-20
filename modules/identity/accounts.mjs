import {
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { promisify } from "node:util";
import { check, write } from "../storage/sqlite.mjs";

const derive = promisify(scrypt);
const digest = (token) => createHash("sha256").update(token).digest("hex");
const key = (password, salt) =>
  derive(password, salt, 64, {
    N: 131072,
    r: 8,
    p: 1,
    maxmem: 192 * 1024 * 1024,
  });
const minute = 60_000;
function normalize(handle) {
  check(
    typeof handle === "string" && /^[a-zA-Z0-9_-]{3,40}$/.test(handle),
    "Invalid username",
  );
  return handle.toLowerCase();
}
function validate(password) {
  check(
    typeof password === "string" &&
      password.length >= 15 &&
      password.length <= 256,
    "Use a passphrase of 15 to 256 characters",
  );
}

export function identity(db, clock = Date.now) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS accounts(
      id TEXT PRIMARY KEY, handle TEXT UNIQUE NOT NULL, salt BLOB NOT NULL, verifier BLOB NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('traveler','merchant','reviewer')), enabled INTEGER DEFAULT 1);
    CREATE TABLE IF NOT EXISTS sessions(
      hash TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES accounts(id), expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS attempts(
      name TEXT PRIMARY KEY, until INTEGER NOT NULL, count INTEGER NOT NULL);
  `);
  async function create(handle, password, role) {
    const name = normalize(handle);
    validate(password);
    const id = randomUUID(),
      salt = randomBytes(16);
    const verifier = await key(password, salt);
    const result = db
      .prepare("INSERT OR IGNORE INTO accounts VALUES (?,?,?,?,?,1)")
      .run(id, name, salt, verifier, role);
    check(result.changes, "Account could not be registered");
    return id;
  }
  async function login(handle, password) {
    const name = normalize(handle);
    validate(password);
    const now = clock();
    db.prepare("DELETE FROM attempts WHERE until <= ?").run(now);
    const { count } = db
      .prepare(
        `INSERT INTO attempts VALUES (?,?,1)
      ON CONFLICT(name) DO UPDATE SET count=count+1 RETURNING count`,
      )
      .get(name, now + 15 * minute);
    check(count <= 5, "Try again later");
    const account = db
      .prepare("SELECT * FROM accounts WHERE handle=?")
      .get(name);
    const candidate = await key(password, account?.salt ?? randomBytes(16));
    check(
      timingSafeEqual(candidate, account?.verifier ?? Buffer.alloc(64)) &&
        account?.enabled,
      "Invalid credentials",
    );
    const token = randomBytes(32).toString("base64url");
    const lifetime = account.role === "traveler" ? 480 : 30;
    write(db, () => {
      db.prepare("DELETE FROM attempts WHERE name=?").run(name);
      db.prepare("DELETE FROM sessions WHERE expires <= ?").run(now);
      db.prepare("INSERT INTO sessions VALUES (?,?,?)").run(
        digest(token),
        account.id,
        now + lifetime * minute,
      );
    });
    return token;
  }
  function requireRole(token, role) {
    check(typeof token === "string" && token.length === 43, "Sign in required");
    const user = db
      .prepare(
        `SELECT a.id,a.handle,a.role FROM sessions s JOIN accounts a ON s.account=a.id
      WHERE s.hash=? AND s.expires>? AND a.enabled=1`,
      )
      .get(digest(token), clock());
    check(user && (!role || user.role === role), "Access denied");
    return user;
  }
  return {
    register: (handle, password) => create(handle, password, "traveler"),
    login,
    requireRole,
    logout: (token) =>
      db.prepare("DELETE FROM sessions WHERE hash=?").run(digest(token)),
    // Trusted local operator only. Never expose this object on the public router.
    operator: {
      provision: (handle, password, role) => create(handle, password, role),
      disable(id) {
        write(db, () => {
          db.prepare("UPDATE accounts SET enabled=0 WHERE id=?").run(id);
          db.prepare("DELETE FROM sessions WHERE account=?").run(id);
        });
      },
    },
  };
}
