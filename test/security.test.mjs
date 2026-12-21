import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID, scryptSync, randomBytes } from "node:crypto";
import { openDatabase } from "../modules/storage/sqlite.mjs";
import { identity } from "../modules/identity/accounts.mjs";
import { application } from "../modules/jetgo/app.mjs";
import { body, environment } from "../modules/security/schema.mjs";
import { validPhoto } from "../modules/translation/attachments.mjs";
const pass = randomBytes(20).toString("hex");
const minute = 60000;
test("existing scrypt credentials migrate only on successful login", async () => {
  const db = openDatabase(),
    auth = identity(db),
    salt = randomBytes(16);
  const verifier = scryptSync(pass, salt, 64, {
    N: 131072,
    r: 8,
    p: 1,
    maxmem: 192 * 1024 * 1024,
  });
  db.prepare("INSERT INTO accounts VALUES(?,?,?,?,?,1)").run(
    randomUUID(),
    "legacy",
    salt,
    verifier,
    "traveler",
  );
  await assert.rejects(auth.login("legacy", pass + "x"));
  assert.equal(
    db.prepare("SELECT length(verifier) n FROM accounts").get().n,
    64,
  );
  await auth.login("legacy", pass);
  assert.equal(
    db.prepare("SELECT length(verifier) n FROM accounts").get().n,
    32,
  );
  db.close();
});
test("access expiry, single use rotation, replay revocation, idle cutoff and device isolation", async () => {
  let now = 0;
  const db = openDatabase(),
    auth = identity(db, () => now);
  await auth.register("visitor", pass);
  const a = await auth.signIn("visitor", pass),
    b = await auth.signIn("visitor", pass);
  now += 15 * minute;
  assert.throws(() => auth.requireRole(a.access));
  const c = auth.refresh(a.refresh);
  assert.ok(auth.requireRole(c.access));
  assert.throws(() => auth.refresh(a.refresh));
  assert.throws(() => auth.requireRole(c.access));
  assert.throws(() => auth.refresh(c.refresh));
  const d = auth.refresh(b.refresh);
  auth.touch(d.access);
  now += 30 * minute;
  assert.throws(() => auth.refresh(d.refresh));
  db.close();
});
test("absolute expiry is preserved through refresh and activity", async () => {
  let now = 0;
  const db = openDatabase(),
    auth = identity(db, () => now);
  for (const [handle, role, hours] of [
    ["staff", "reviewer", 12],
    ["guest", "traveler", 168],
  ]) {
    now = 0;
    await auth.operator.provision(handle, pass, role);
    let pair = await auth.signIn(handle, pass);
    for (now = 14 * minute; now < hours * 60 * minute; now += 14 * minute) {
      pair = auth.refresh(pair.refresh);
      auth.touch(pair.access);
    }
    now = hours * 60 * minute;
    assert.throws(() => auth.refresh(pair.refresh));
  }
  db.close();
});
test("generic registration, role guards, strict cookies, step up, all device revoke and immutable audit", async () => {
  const db = openDatabase(),
    app = application(db, {}, undefined, true);
  const login = { handle: "example", password: pass };
  let cookies;
  const call = (route, d = {}, token, refresh) =>
    app.handle(route, d, token, (v) => (cookies = v), {
      id: randomUUID(),
      ip: "test",
      agent: "qa",
      refresh,
    });
  assert.deepEqual(
    await call("register", login),
    await call("register", login),
  );
  assert.equal(cookies, undefined);
  const first = await call("login", login);
  assert.equal(first.role, "traveler");
  assert.match(
    cookies[0],
    /^__Host-jetgo=.+Max-Age=900; Path=\/; HttpOnly; SameSite=Strict; Secure$/,
  );
  assert.match(cookies[1], /Max-Age=604800/);
  const token = cookies[0].split("=")[1].split(";")[0];
  await call("login", login);
  const refresh = cookies[1].split("=")[1].split(";")[0];
  await assert.rejects(call("partners", { action: "list" }, token));
  await assert.rejects(call("logoutAll", {}, token));
  await assert.rejects(
    call("logoutAll", { confirmPassword: pass + "!" }, token),
  );
  await call("logoutAll", { confirmPassword: pass }, token);
  assert.ok(cookies.every((c) => c.includes("Max-Age=0")));
  await assert.rejects(call("refresh", {}, undefined, refresh));
  assert.throws(() => app.auth.requireRole(token));
  assert.equal(
    db.prepare("SELECT token_version FROM account_security").get()
      .token_version,
    1,
  );
  const records = db.prepare("SELECT * FROM audit_logs").all();
  assert.ok(records.some((r) => r.status === "failed"));
  assert.ok(!JSON.stringify(records).includes(pass));
  assert.throws(() => db.exec("DELETE FROM audit_logs"));
  assert.throws(() => db.exec("UPDATE audit_logs SET status='ok'"));
  db.close();
});
test("auth failures persist across instances and expire after 15 minutes", async () => {
  const db = openDatabase();
  let now = 0;
  const auth = identity(db, () => now);
  await auth.register("member", pass);
  for (let i = 0; i < 5; i++)
    await assert.rejects(auth.signIn("member", pass + "x", "ip"));
  const restart = identity(db, () => now);
  await assert.rejects(restart.signIn("member", pass, "other"), /later/);
  await assert.rejects(restart.signIn("someone", pass, "ip"), /later/);
  now += 15 * minute;
  assert.ok(await restart.signIn("member", pass, "ip"));
  db.close();
});
test("production secrets, route allowlist, media, authority and input boundaries", () => {
  assert.throws(() => environment({}));
  assert.throws(() => body("operator", {}));
  assert.throws(() =>
    body("login", { handle: "tenant", password: pass, role: "reviewer" }),
  );
  assert.throws(() => body("partners", { action: "invalid" }));
  assert.throws(() =>
    body("travel", { action: "search", query: JSON.parse('{"__proto__":1}') }),
  );
  assert.deepEqual(body("me", { user_id: "other", role: "reviewer" }), {});
  assert.equal(body("assist", { language: "nl" }).language, "nl");
  assert.equal(validPhoto("/9j/abcd"), false);
});

test("desk retries return the same conversation without repeating a message", async () => {
  const db = openDatabase(),
    app = application(db, {});
  await app.auth.register("visitor", pass);
  const access = await app.auth.login("visitor", pass);
  const d = {
    action: "start",
    support: true,
    body: "Hello",
    requestKey: randomUUID(),
  };
  const call = (payload) =>
    app.handle("desk", payload, access, () => {}, {
      id: randomUUID(),
      ip: "test",
      agent: "qa",
    });
  const a = await call(d),
    b = await call(d);
  assert.equal(a.id, b.id);
  assert.equal(b.messages.length, 1);
  await assert.rejects(call({ ...d, body: "different" }));
  db.close();
});
