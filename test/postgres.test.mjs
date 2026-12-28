import { neonConfig } from "../modules/storage/postgres/neon.mjs";
test("Neon runtime is production-only, restricted and TLS verified", () => {
  const env = {
    VERCEL_ENV: "production",
    VERCEL_PROJECT_ID: "prj_cnu3U75Px7i0eYv9ha8xZEwecJtR",
    DATABASE_URL_UNPOOLED:
      "postgres://neondb_owner:demo@ep-example.us-east-1.aws.neon.tech/neondb?sslmode=disable",
  };
  const config = neonConfig(env);
  assert.equal(config.user, "jetgo_server");
  assert.notEqual(config.password, "demo");
  assert.ok(config.ssl.rejectUnauthorized);
  assert.throws(() => neonConfig({ ...env, VERCEL_ENV: "preview" }));
  assert.throws(() => neonConfig({ ...env, VERCEL_PROJECT_ID: "other" }));
  assert.throws(() =>
    neonConfig({
      ...env,
      DATABASE_URL_UNPOOLED: env.DATABASE_URL_UNPOOLED.replace(
        ".tech/",
        ".tech.invalid/",
      ),
    }),
  );
});
import { permitPostgres } from "../modules/storage/postgres/limit.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { randomUUID, randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync, unlinkSync, rmdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { application } from "../modules/jetgo/app.mjs";
import { openDatabase } from "../modules/storage/sqlite.mjs";
import { connection } from "../modules/storage/postgres/client.mjs";
import { executePostgres } from "../modules/storage/postgres/runtime.mjs";
import {
  importPilot,
  exportPilot,
  freezeImage,
} from "../modules/storage/postgres/transfer.mjs";
import { inspectCopy } from "../modules/storage/recovery.mjs";
test("server connections reject other projects and elevated credentials", () => {
  assert.throws(() =>
    connection("postgres://postgres:demo@db.other.supabase.co/postgres"),
  );
  assert.throws(() =>
    connection(
      "postgres://postgres:demo@db.qospjgwdmlbnmcbtsdwx.supabase.co/postgres",
    ),
  );
  assert.ok(
    connection(
      "postgres://jetgo_server.qospjgwdmlbnmcbtsdwx:demo@aws-0-us-west-1.pooler.supabase.com:6543/postgres?sslmode=disable",
    ).ssl.rejectUnauthorized,
  );
});
test("Postgres migration, permissions, real gateway requests and backup", async (t) => {
  const pg = new PGlite();
  t.after(() => pg.close());
  const migration = readFileSync(
    "supabase/migrations/20261221000100_jetgo_private.sql",
    "utf8",
  );
  try {
    await pg.exec(
      "CREATE ROLE anon; CREATE ROLE authenticated; BEGIN;" +
        migration +
        readFileSync(
          "supabase/migrations/20261223000100_ai_control.sql",
          "utf8",
        ) +
        readFileSync(
          "supabase/migrations/20261228000100_request_limits.sql",
          "utf8",
        ) +
        "COMMIT;",
    );
  } catch (e) {
    throw Error(
      e.message + " at " + migration.slice(+e.position - 112, +e.position + 30),
    );
  }
  const client = {
    query: async (sql, values = []) => {
      try {
        if (sql.includes(";")) return (await pg.exec(sql)).at(-1);
        const r = await pg.query(sql, values);
        return { ...r, rowCount: r.affectedRows };
      } catch (e) {
        throw Error(e.message + " in " + sql.slice(0, 140));
      }
    },
    release() {},
  };
  const source = { connect: async () => client };
  const dir = mkdtempSync(join(tmpdir(), "jetgo-fixture-")),
    path = join(dir, "source.sqlite");
  const db = openDatabase(path),
    password = randomBytes(24).toString("hex"),
    app = application(db, { JETGO_ADMIN_PASSWORD: password });
  await app.bootstrap();
  await app.auth.register("visitor", password);
  await app.auth.login("visitor", password);
  const shop = await app.auth.operator.provision(
    "seller",
    password,
    "merchant",
  );
  app.market.operator.shop(shop, "Test Cafe", "jingan", "basic");
  db.close();
  const data = readFileSync(path);
  unlinkSync(path);
  rmdirSync(dir);
  await assert.rejects(importPilot(client, data), /freeze/);
  await importPilot(client, data, true);
  assert.equal(
    (await pg.query("SELECT count(*) AS n FROM jetgo.accounts")).rows[0].n,
    0,
  );
  const frozen = await freezeImage(data);
  const counts = await importPilot(client, frozen);
  assert.equal(counts.accounts, 3);
  await assert.rejects(importPilot(client, frozen), /initialized/);
  await pg.exec("SET ROLE anon");
  await assert.rejects(
    pg.query("SELECT * FROM jetgo.accounts"),
    /permission denied/,
  );
  const hash = "a".repeat(64);
  await assert.rejects(permitPostgres(client, hash), /permission denied/);
  await pg.exec("RESET ROLE; SET ROLE jetgo_server");
  await assert.rejects(
    permitPostgres(
      {
        query: async () => {
          throw Error("offline");
        },
      },
      hash,
    ),
    /offline/,
  );
  await pg.exec("BEGIN");
  try {
    const minute = (
      await pg.query(
        "SELECT floor(extract(epoch FROM statement_timestamp())/60)::bigint m",
      )
    ).rows[0].m;
    await pg.query(
      "INSERT INTO jetgo.request_limits VALUES ('aa',$1,jsonb_build_object($2::text,99),1)",
      [minute, hash],
    );
    assert.equal(await permitPostgres(client, hash), true);
    assert.equal(await permitPostgres(client, hash), false);
    assert.equal(await permitPostgres(client, "aa" + "b".repeat(62)), true);
    await pg.exec("UPDATE jetgo.request_limits SET minute=minute-1");
    assert.equal(await permitPostgres(client, hash), true);
  } finally {
    await pg.exec("ROLLBACK");
  }
  assert.equal((await pg.query("SELECT * FROM jetgo.sessions")).rows.length, 0);
  await assert.rejects(
    pg.query("DELETE FROM jetgo.audit_logs"),
    /permission denied/,
  );
  let token, refresh;
  const call = async (route, d = {}) => {
    const r = await executePostgres(
      route,
      d,
      token,
      { id: randomUUID(), ip: "test", agent: "test", refresh },
      source,
      false,
    );
    if (r.cookie)
      [token, refresh] = r.cookie.map((s) => s.split(";")[0].split("=")[1]);
    return r.result;
  };
  await call("login", { handle: "visitor", password });
  assert.equal((await call("me")).user.handle, "visitor");
  await call("refresh");
  await call("preferences", { enabled: false, languages: ["hi"] });
  await call("browse", { languages: ["hi"] });
  await call("profiles", { action: "public", city: "Shanghai" });
  await call("desk", { action: "start", support: true, body: "Hello" });
  await call("chat", { city: "Shanghai", room: "Shanghai" });
  await call("login", { handle: "seller", password });
  const id = await call("create", {
    category: "breakfast",
    service: "table",
    copy: { zh: "包子", en: "Buns" },
    price: 1000,
    discount: 10,
    capacity: 10,
    starts: Date.now() - 100,
    ends: Date.now() + 3600000,
  });
  assert.ok((await call("me")).shop);
  await call("login", { handle: "jetgo-admin", password });
  await call("review", { id, approve: true });
  await call("travel", { action: "report" });
  await call("login", { handle: "seller", password });
  await call("estimate", { id });
  await call("login", { handle: "visitor", password });
  assert.ok(await call("reserve", { id, quantity: 1 }));
  await call("maintenance");
  await call("logout");
  assert.equal(await call("me"), null);
  const backup = await exportPilot(source);
  assert.ok(inspectCopy(backup, true).events.length);
});
