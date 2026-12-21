import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import {
  readFileSync,
  writeFileSync,
  mkdtempSync,
  unlinkSync,
  rmdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TOTP } from "otpauth";
import { openDatabase } from "../modules/storage/sqlite.mjs";
import { application } from "../modules/jetgo/app.mjs";
import { sharedLimit } from "../modules/security/leases.mjs";
import { authorized } from "../modules/security/monitor.mjs";
import { backup, restoreBytes } from "../modules/storage/recovery.mjs";
import { privateMedia, validateTicket } from "../modules/security/media.mjs";
const key = () => randomBytes(32).toString("base64url");
const master = key(),
  pass = key();
function store() {
  const files = new Map();
  return {
    files,
    async get(k) {
      const item = files.get(k);
      return item
        ? { stream: new Response(item.buf).body, blob: { etag: item.tag } }
        : null;
    },
    async head(k) {
      return { etag: files.get(k).tag };
    },
    async put(k, data, opt = {}) {
      if (opt.ifMatch && files.get(k)?.tag !== opt.ifMatch)
        throw Error("precondition");
      if (files.has(k) && opt.allowOverwrite === false)
        throw Error("already exists");
      files.set(k, { buf: Buffer.from(data), tag: randomUUID() });
    },
  };
}
test("reviewer enrollment, replay prevention, recovery and password rotation", async () => {
  const db = openDatabase(),
    app = application(db, { JETGO_VAULT_KEY: master });
  await app.auth.operator.provision("staff", pass, "reviewer");
  let token;
  const call = (name, d = {}) =>
    app.handle(
      name,
      d,
      token,
      (h) => (token = h[0].split("=")[1].split(";")[0]),
      { id: randomUUID(), ip: "test", agent: "qa" },
    );
  const login = { handle: "staff", password: pass };
  await call("login", login);
  await assert.rejects(call("partners", { action: "list" }), /authenticator/);
  const before = token;
  const setup = await call("enroll", { confirmPassword: pass });
  assert.match(setup.image, /^data:image\/png/);
  const otp = new TOTP({ secret: setup.secret }).generate();
  const { codes } = await call("activate", { otp });
  assert.equal(codes.length, 8);
  assert.throws(() => app.auth.requireRole(before));
  assert.ok((await call("me")).security.enabled);
  await call("partners", { action: "list" });
  assert.ok(
    !JSON.stringify(
      db.prepare("SELECT hash FROM recovery_codes").all(),
    ).includes(codes[0]),
  );
  await assert.rejects(call("login", login), /authenticator/);
  await assert.rejects(call("login", { ...login, otp }));
  await call("login", { ...login, otp: codes[0] });
  await assert.rejects(call("login", { ...login, otp: codes[0] }));
  const old = token,
    next = key();
  await call("password", { next, confirmPassword: pass, otp: codes[1] });
  assert.throws(() => app.auth.requireRole(old));
  await assert.rejects(call("login", { ...login, otp: codes[2] }));
  await call("login", { ...login, password: next, otp: codes[2] });
  db.close();
});
test("leases share an atomic limit across workers with window reset", async () => {
  let time = 0;
  const blobs = store(),
    a = sharedLimit(blobs, () => time),
    b = sharedLimit(blobs, () => time);
  const values = await Promise.all(
    Array.from({ length: 110 }, (_, i) => (i % 2 ? a : b)("abcdef")),
  );
  assert.equal(values.filter(Boolean).length, 100);
  assert.equal(await a("abcdef"), false);
  time = 60000;
  assert.equal(await b("abcdef"), true);
});
test("scheduled backup validates SQLite, rejects altered files and never restores login sessions", async () => {
  const dir = mkdtempSync(join(tmpdir(), "jetgo-ops-")),
    path = join(dir, "test.sqlite");
  const db = openDatabase(path),
    app = application(db, {});
  await app.auth.register("traveler", pass);
  await app.auth.login("traveler", pass);
  db.close();
  try {
    const blobs = store();
    await blobs.put("jetgo/pilot-v1.sqlite", readFileSync(path));
    const result = await backup(master, "test", blobs);
    const encrypted = blobs.files.get(
      "jetgo/backups/day-" + result.slot + ".bin",
    ).buf;
    assert.ok(!encrypted.includes("SQLite format"));
    assert.throws(() => restoreBytes(encrypted, key()));
    writeFileSync(path, restoreBytes(encrypted, master));
    const restored = openDatabase(path);
    assert.equal(
      restored.prepare("SELECT count(*) n FROM sessions").get().n,
      0,
    );
    assert.equal(
      restored.prepare("SELECT count(*) n FROM accounts").get().n,
      1,
    );
    restored.close();
    encrypted[20] ^= 1;
    assert.throws(() => restoreBytes(encrypted, master));
    assert.equal(authorized("Bearer " + master, master), true);
    assert.equal(authorized("Bearer " + key(), master), false);
  } finally {
    unlinkSync(path);
    rmdirSync(dir);
  }
});
test("only matching scanner verdicts and owners can attach private media, tickets expire", async () => {
  const db = openDatabase(),
    blobs = store(),
    user = { id: "a" };
  const env = {
    JETGO_SCAN_URL: "https://scanner.example",
    JETGO_SCAN_TOKEN: key(),
    JETGO_VAULT_KEY: master,
    BLOB_READ_WRITE_TOKEN: key(),
  };
  const image = Buffer.from(
    "ffd8ffc0000b080001000101011100ffda0008010100003f0000ffd9",
    "hex",
  );
  let clean = false;
  const service = privateMedia(db, env, null, blobs, async () =>
    Response.json({
      clean,
      mime: "image/jpeg",
      sha256: createHash("sha256").update(image).digest("hex"),
    }),
  );
  async function upload() {
    const { id } = await service.upload(user, {
      action: "begin",
      mime: "image/jpeg",
      size: image.length,
    });
    const part = {
      action: "part",
      id,
      content: image.toString("base64"),
      part: 0,
    };
    await assert.rejects(service.upload({ id: "b" }, part));
    await service.upload(user, part);
    return service.upload(user, { action: "finish", id });
  }
  await assert.rejects(upload(), /inspection/);
  clean = true;
  const { url } = await upload();
  const ticket = Object.fromEntries(new URL(url).searchParams);
  assert.ok(validateTicket(ticket, master));
  assert.ok(!validateTicket({ ...ticket, until: "1000000000000" }, master));
  assert.throws(() => service.review({ id: "b" }, { photo: url }));
  service.review(user, { photo: url });
  db.close();
});
