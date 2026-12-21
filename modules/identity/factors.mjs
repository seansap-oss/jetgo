import { Secret, TOTP } from "otpauth";
import QR from "qrcode";
import { randomBytes } from "node:crypto";
import { digest } from "./sessions.mjs";
import { check } from "../storage/sqlite.mjs";
import { seal, unseal } from "../security/vault.mjs";
export function factors(db, key, clock) {
  db.exec(`CREATE TABLE IF NOT EXISTS factor_setup(account TEXT PRIMARY KEY REFERENCES accounts(id),session TEXT,secret BLOB,until INTEGER);
 CREATE TABLE IF NOT EXISTS factor_steps(account TEXT PRIMARY KEY REFERENCES accounts(id),step INTEGER);`);
  const config = (id) =>
    db
      .prepare(
        "SELECT totp_enabled,totp_ciphertext FROM account_security WHERE account=?",
      )
      .get(id);
  const enabled = (id) => !!config(id)?.totp_enabled;
  const count = (id) =>
    db.prepare("SELECT count(*) n FROM recovery_codes WHERE account=?").get(id)
      .n;
  function status(user) {
    return {
      available: !!key,
      enabled: enabled(user.id),
      required: user.role === "reviewer" && !!key,
      remaining: count(user.id),
    };
  }
  function tote(user, secret) {
    return new TOTP({
      issuer: "jetgo",
      label: user.handle,
      secret,
      period: 30,
      digits: 6,
    });
  }
  function limit(id) {
    const now = clock(),
      name = "factor:" + id;
    db.prepare("DELETE FROM attempts WHERE name=? AND until<=?").run(name, now);
    const n = db
      .prepare(
        "INSERT INTO attempts VALUES(?,?,1) ON CONFLICT(name) DO UPDATE SET count=count+1 RETURNING count",
      )
      .get(name, now + 900000);
    check(n.count <= 5, "Try again later");
  }
  function accept(user, code, secret, replace = false) {
    const now = clock(),
      delta = /^\d{6}$/.test(code)
        ? tote(user, secret).validate({
            token: code,
            timestamp: now,
            window: 1,
          })
        : null;
    check(delta !== null, "Check your authenticator code");
    const step = Math.floor(now / 30000) + delta;
    if (replace)
      db.prepare("DELETE FROM factor_steps WHERE account=?").run(user.id);
    check(
      db
        .prepare(
          "INSERT INTO factor_steps VALUES(?,?) ON CONFLICT(account) DO UPDATE SET step=excluded.step WHERE step<excluded.step",
        )
        .run(user.id, step).changes === 1,
      "Wait for your next authenticator code",
    );
  }
  function verify(user, code) {
    if (!enabled(user.id)) return;
    check(code, "Enter your authenticator or recovery code");
    limit(user.id);
    if (/^[A-Fa-f0-9]{20}$/.test(code)) {
      check(
        db
          .prepare("DELETE FROM recovery_codes WHERE account=? AND hash=?")
          .run(user.id, digest(user.id + ":" + code.toUpperCase())).changes ===
          1,
        "Invalid recovery code",
      );
    } else
      accept(
        user,
        code,
        unseal(
          key,
          "totp:" + user.id,
          config(user.id).totp_ciphertext,
        ).toString(),
      );
    db.prepare("DELETE FROM attempts WHERE name=?").run("factor:" + user.id);
  }
  async function begin(user, token, existing) {
    check(key, "Authenticator setup needs the server vault.");
    verify(user, existing);
    const secret = new Secret({ size: 20 }).base32;
    const image = await QR.toDataURL(tote(user, secret).toString(), {
      width: 240,
      margin: 4,
    });
    db.prepare("INSERT OR REPLACE INTO factor_setup VALUES(?,?,?,?)").run(
      user.id,
      digest(token),
      seal(key, "pending:" + user.id, Buffer.from(secret)),
      clock() + 600000,
    );
    return { image, secret };
  }
  function finish(user, token, code) {
    const row = db
      .prepare(
        "SELECT * FROM factor_setup WHERE account=? AND session=? AND until>?",
      )
      .get(user.id, digest(token), clock());
    check(row, "Start setup again");
    const secret = unseal(key, "pending:" + user.id, row.secret);
    accept(user, code, secret.toString(), true);
    db.prepare(
      "UPDATE account_security SET totp_enabled=1,totp_ciphertext=? WHERE account=?",
    ).run(seal(key, "totp:" + user.id, secret), user.id);
    db.prepare("DELETE FROM factor_setup WHERE account=?").run(user.id);
    db.prepare("DELETE FROM recovery_codes WHERE account=?").run(user.id);
    const codes = Array.from({ length: 8 }, () =>
      randomBytes(10).toString("hex").toUpperCase(),
    );
    for (const code of codes)
      db.prepare("INSERT INTO recovery_codes VALUES(?,?)").run(
        user.id,
        digest(user.id + ":" + code),
      );
    db.prepare("DELETE FROM attempts WHERE name=?").run("factor:" + user.id);
    return codes;
  }
  return { verify, begin, finish, status, limit };
}
