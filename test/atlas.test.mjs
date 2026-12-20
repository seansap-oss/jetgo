import { centers } from "../modules/journey/centers.mjs";
import { cityNames } from "../modules/journey/china.mjs";
import { validPoint } from "../modules/journey/atlas.mjs";
import { amap } from "../modules/journey/amap.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../modules/storage/sqlite.mjs";
import { application } from "../modules/jetgo/app.mjs";
import { profiles } from "../modules/nearby/profiles.mjs";
import {
  customStops,
  directions,
  legs,
  orderStops,
} from "../modules/journey/atlas.mjs";
import {
  validate,
  buildDays,
  calendar,
  defaults,
} from "../modules/journey/plan.mjs";
import { languages, localize } from "../modules/nearby/policy.mjs";
import { sources } from "../modules/translation/cards.mjs";
test("map edits update the calendar, preserve transfer buffers and reject invalid pins", () => {
  const t = defaults("2027-01-02"),
    rows = [
      { name: "Morning café", point: [31.2, 121.44] },
      { name: "Shanghai Zoo", point: [31.19, 121.35] },
    ];
  t.routes = { [t.start]: rows };
  const day = buildDays(t)[0];
  assert.deepEqual(customStops(t, day), rows);
  assert.ok(day.items.some((x) => x.key.endsWith(":transfer")));
  assert.ok(day.items.some((x) => x.key.endsWith(":back")));
  assert.match(calendar(t), /Morning café/);
  rows[0].point = [0, 0];
  assert.match(validate(t), /stops/);
});
test("planning estimates include the final leg, and never charge missing pins as zero minutes", () => {
  const h = { point: [31.25, 121.45] },
    a = { point: [31.32, 121.4] },
    b = { point: [31.251, 121.44] };
  const route = orderStops([h, a, b, h]);
  assert.deepEqual(route, [h, b, a, h]);
  assert.ok(legs(route, "walk").at(-1) > 0);
  assert.equal(legs([h, {}], "bus")[1], null);
  const links = directions("Xi’an", "Corner & Shop #1");
  assert.equal(new URL(links.AMap).host, "uri.amap.com");
  assert.equal(
    new URL(links.Baidu).searchParams.get("destination"),
    "Corner & Shop #1",
  );
  assert.ok(links.Google.startsWith("https://www.google.com/"));
});
test("free profiles need independent review and cannot replace live copy without reapproval", async (t) => {
  const db = openDatabase();
  t.after(() => db.close());
  application(db, {});
  for (const id of ["owner", "other", "staff"])
    db.prepare("INSERT INTO accounts VALUES(?,?,?,?,?,1)").run(
      id,
      id,
      "",
      "",
      id === "staff" ? "reviewer" : "traveler",
    );
  const handle = profiles(db, {}),
    u = { id: "owner", role: "traveler" },
    admin = { id: "staff", role: "reviewer" };
  const data = {
    action: "submit",
    type: "cafe",
    name: "cafe",
    hours: "9-6",
    city: "Shanghai",
    description: "test",
    address: "Lane",
    point: [31, 121],
  };
  await assert.rejects(
    handle(u, { ...data, Instagram: "javascript:alert(1)" }),
  );
  await assert.rejects(
    handle(u, { ...data, photo: "https://res.cloudinary.com.fake.com/x" }),
  );
  await handle(u, data);
  const pub = () => handle(null, { action: "public", city: "Shanghai" });
  assert.deepEqual(await pub(), []);
  await assert.rejects(handle(u, { action: "queue" }));
  const approve = async () => ({
    action: "review",
    approve: true,
    version: (await handle(admin, { action: "queue" }))[0].version,
  });
  const stale = await approve();
  await handle(u, data);
  await assert.rejects(handle(admin, stale));
  await handle(admin, await approve());
  assert.equal((await pub())[0].name, "cafe");
  assert.equal((await pub())[0].owner, undefined);
  await handle(u, { ...data, name: "new" });
  assert.equal((await pub())[0].name, "cafe");
  await handle({ id: "other", role: "traveler" }, { action: "unpublish" });
  assert.equal((await pub()).length, 1);
  await handle(u, { action: "unpublish" });
  assert.equal((await pub()).length, 0);
  assert.equal(
    db.prepare("SELECT role FROM accounts WHERE id='owner'").get().role,
    "traveler",
  );
});
test("all priority languages have offline cards and can receive reviewed offer translations", () => {
  assert.equal(new Set(languages).size, 114);
  for (const code of "en hi ar es pt fr de nl it sv no da fi ga ru bn ta te ur pa gu ja ko th vi id tr sw af am".split(
    " ",
  )) {
    assert.ok(
      sources.some((row) => row[0] === code),
      code,
    );
    assert.equal(
      localize(
        {
          price: 2000,
          discount: 0,
          copy: JSON.stringify({ zh: "原文", [code]: "Test" }),
        },
        [code],
      ).versions[0].lang,
      code,
    );
  }
});

test("AMap routing requires explicit consent, converts only the requested pins, and limits spend", async (t) => {
  const db = openDatabase();
  t.after(() => db.close());
  const hits = [],
    u = { id: "test" },
    req = {
      city: "Shanghai",
      mode: "bus",
      start: [31.2, 121.4],
      end: [31.3, 121.5],
      consent: true,
    };
  const route = amap(
    db,
    "fixture",
    async () => hits.push("reserve"),
    async (url) => {
      hits.push(url);
      return {
        ok: true,
        json: async () =>
          url.pathname.includes("convert")
            ? { status: "1", locations: "121.40,31.2;121.5,31.3" }
            : {
                status: "1",
                route: { transits: [{ duration: "660", distance: "4200" }] },
              },
      };
    },
  );
  await assert.rejects(route(u, { ...req, consent: false }));
  assert.equal(hits.length, 0);
  const output = await route(u, req);
  assert.equal(hits[0], "reserve");
  assert.equal(hits[1].searchParams.get("coordsys"), "gps");
  assert.equal(hits[2].searchParams.get("strategy"), "5");
  assert.equal(output.minutes, 11);
  assert.ok(!output.href.includes("fixture"));
  for (let i = 1; i < 5; i++) await route(u, req);
  await assert.rejects(route(u, req), /limit/);
});

test("all destinations have a planning center, with no invented stop coordinates", () => {
  assert.equal(cityNames.length, 369);
  for (const name of cityNames) assert.ok(validPoint(centers[name]), name);
  const t = defaults();
  t.city = "Chengdu";
  assert.ok(customStops(t, buildDays(t)[0]).some((x) => x.point === null));
});
