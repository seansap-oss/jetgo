import test from "node:test";
import assert from "node:assert/strict";
import handler from "../api/index.js";
function call(op, changes = {}) {
  const res = {
    headers: {},
    code: 200,
    end() {
      return this;
    },
    setHeader(k, v) {
      this.headers[k] = v;
    },
    status(n) {
      this.code = n;
      return this;
    },
    json(value) {
      this.body = value;
      return this;
    },
  };
  return handler(
    {
      query: { op },
      method: "POST",
      headers: {
        origin: "https://jetgo.vercel.app",
        host: "jetgo.vercel.app",
        "x-lantern": "1",
        "content-type": "application/json",
      },
      body: {},
      ...changes,
    },
    res,
  );
}
test("liveness, untrusted origins, unknown actions and safe JSON errors", async () => {
  const health = await call("health", { method: "GET" });
  assert.deepEqual(health.body, { ok: true });
  assert.ok(health.headers["X-Request-Id"]);
  assert.equal(
    (
      await call("me", {
        headers: {
          origin: "https://example.org",
          host: "jetgo.vercel.app",
          "x-lantern": "1",
          "content-type": "application/json",
        },
      })
    ).code,
    403,
  );
  assert.equal((await call("me", { method: "GET" })).code, 403);
  const denied = await call("operator");
  assert.equal(denied.code, 400);
  assert.equal(denied.body.request_id, denied.headers["X-Request-Id"]);
  assert.deepEqual(Object.keys(denied.body).sort(), ["error", "request_id"]);
  assert.equal(
    (await call("me", { query: { op: "me", role: "admin" } })).code,
    403,
  );
  assert.equal(
    (await call("login", { body: { handle: "abc", password: "too short" } }))
      .code,
    400,
  );
});

test("maintenance and protected asset routes reject anonymous requests", async () => {
  for (const op of ["maintenance", "asset"])
    assert.equal((await call(op, { method: "GET" })).code, 403);
});
