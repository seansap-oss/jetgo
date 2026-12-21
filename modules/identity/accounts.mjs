import { factors } from "./factors.mjs";
import {
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
  argon2,
} from "node:crypto";
import { promisify } from "node:util";
import { check, write } from "../storage/sqlite.mjs";

const derive = promisify(scrypt);
import { sessions, digest } from "./sessions.mjs";
const hash = promisify(argon2);
const modern = (password, salt) =>
  hash("argon2id", {
    message: Buffer.from(password),
    nonce: salt,
    memory: 65536,
    passes: 3,
    parallelism: 1,
    tagLength: 32,
  });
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

export function identity(db, clock = Date.now, vault) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS accounts(
      id TEXT PRIMARY KEY, handle TEXT UNIQUE NOT NULL, salt BLOB NOT NULL, verifier BLOB NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('traveler','merchant','reviewer')), enabled INTEGER DEFAULT 1);
    CREATE TABLE IF NOT EXISTS sessions(
      hash TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES accounts(id), expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS attempts(
      name TEXT PRIMARY KEY, until INTEGER NOT NULL, count INTEGER NOT NULL);
  `);
  const family = sessions(db, clock);
  const factor = factors(db, vault, clock);
  async function create(handle, password, role, blind = false) {
    const name = normalize(handle);
    validate(password);
    const id = randomUUID(),
      salt = randomBytes(16);
    const verifier = await modern(password, salt);
    const result = db
      .prepare("INSERT OR IGNORE INTO accounts VALUES (?,?,?,?,?,1)")
      .run(id, name, salt, verifier, role);
    if (blind) return result.changes ? id : null;
    check(result.changes, "Account could not be registered");
    return id;
  }
  async function verify(handle, password, ip) {
    const name = normalize(handle);
    validate(password);
    const now = clock();
    db.prepare("DELETE FROM attempts WHERE until <= ?").run(now);
    if (ip) {
      const { count } = db
        .prepare(
          "INSERT INTO attempts VALUES(?,?,1) ON CONFLICT(name) DO UPDATE SET count=count+1 RETURNING count",
        )
        .get("ip:" + ip, now + 15 * minute);
      check(count <= 5, "Try again later");
    }
    const { count } = db
      .prepare(
        `INSERT INTO attempts VALUES (?,?,1)
      ON CONFLICT(name) DO UPDATE SET count=count+1 RETURNING count`,
      )
      .get(digest(name), now + 15 * minute);
    check(count <= 5, "Try again later");
    const account = db
      .prepare("SELECT * FROM accounts WHERE handle=?")
      .get(name);
    const old = account?.verifier.length === 64;
    const candidate = await (old ? key : modern)(
      password,
      account?.salt ?? randomBytes(16),
    );
    const expected = account?.verifier ?? Buffer.alloc(32);
    check(
      candidate.length === expected.length &&
        timingSafeEqual(candidate, expected) &&
        account?.enabled,
      "Invalid credentials",
    );
    const replacement = old ? await modern(password, account.salt) : null;
    const current = db
      .prepare("SELECT enabled,verifier FROM accounts WHERE id=?")
      .get(account.id);
    check(
      current?.enabled && Buffer.from(current.verifier).equals(expected),
      "Invalid credentials",
    );
    if (replacement)
      db.prepare("UPDATE accounts SET verifier=? WHERE id=?").run(
        replacement,
        account.id,
      );
    db.prepare("DELETE FROM attempts WHERE name=?").run(digest(name));
    if (ip)
      db.prepare("UPDATE attempts SET count=count-1 WHERE name=?").run(
        "ip:" + ip,
      );
    return account;
  }
  async function signIn(handle, password, ip, code) {
    const account = await verify(handle, password, ip);
    factor.verify(account, code);
    return write(db, () => family.issue(account));
  }
  return {
    ...family,
    factor,
    verify,
    signIn,
    async changePassword(user, token, next, code) {
      validate(next);
      const salt = randomBytes(16),
        verifier = await modern(next, salt);
      family.requireRole(token, user.role);
      factor.verify(user, code);
      write(db, () => {
        db.prepare("UPDATE accounts SET salt=?,verifier=? WHERE id=?").run(
          salt,
          verifier,
          user.id,
        );
        family.revoke(user.id);
      });
    },
    async signup(handle, password, ip) {
      const now = clock();
      db.prepare("DELETE FROM attempts WHERE until<=?").run(now);
      const r = db
        .prepare(
          "INSERT INTO attempts VALUES(?,?,1) ON CONFLICT(name) DO UPDATE SET count=count+1 RETURNING count",
        )
        .get("register:" + ip, now + 15 * minute);
      check(r.count <= 5, "Try again later");
      if (normalize(handle) === "jetgo-admin") {
        validate(password);
        await modern(password, randomBytes(16));
        return;
      }
      return create(handle, password, "traveler", true);
    },
    register: (handle, password) => create(handle, password, "traveler"),
    login: async (...args) => (await signIn(...args)).access,
    // Trusted local operator only. Never expose this object on the public router.
    operator: {
      provision: (handle, password, role) => create(handle, password, role),
      disable(id) {
        write(db, () => {
          db.prepare("UPDATE accounts SET enabled=0 WHERE id=?").run(id);
          family.revoke(id);
        });
      },
    },
  };
}
