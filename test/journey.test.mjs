import test from "node:test";
import assert from "node:assert/strict";
import {
  defaults,
  parseBooking,
  buildDays,
  calendar,
  validate,
} from "../modules/journey/plan.mjs";
import { providers } from "../modules/journey/providers.mjs";
import { match, label, sources } from "../modules/translation/cards.mjs";
import { identity } from "../modules/identity/accounts.mjs";
import { community } from "../modules/community/service.mjs";
import { openDatabase } from "../modules/storage/sqlite.mjs";
function fixture(t) {
  const db = openDatabase();
  identity(db);
  let now = Date.UTC(2026, 11, 20, 15, 59);
  const service = community(db, () => now);
  const handle = (name, role = "traveler") => {
    db.prepare("INSERT INTO accounts VALUES(?,?,x'00',x'00',?,1)").run(
      name,
      name,
      role,
    );
    return (route, data = {}) =>
      service.action({ id: name, role }, route, data);
  };
  const tier = (user, plan) =>
    db
      .prepare("INSERT OR REPLACE INTO memberships VALUES(?,?)")
      .run(user, plan);
  t.after(() => db.close());
  return {
    a: handle("alice"),
    b: handle("bob"),
    c: handle("carol"),
    m: handle("merchant", "merchant"),
    advance: (ms) => (now += ms),
    tier,
  };
}
test("extract only supported booking fields and require valid travel dates", () => {
  const d = parseBooking(
    "PVG 2027-03-12 09:15\nBooking: private-value\nHotel: River Inn\n2027-03-14 18:35",
  );
  assert.deepEqual(d, {
    start: "2027-03-12",
    arrival: "09:15",
    end: "2027-03-14",
    departure: "18:35",
    city: "Shanghai",
    airport: "Shanghai Pudong International Airport",
    hotel: "River Inn",
  });
  assert.ok(validate({ ...defaults(), start: "2027-02-31" }));
  assert.ok(validate({ ...defaults(), arrival: "25:00" }));
});
test("weekend nightlife, late coffee and return limits", () => {
  const trip = defaults("2027-03-12");
  trip.notes = {
    "2027-03-13": "Nightlife and dancing",
    "2027-03-14": "Sleep in, relax and coffee",
  };
  let days = buildDays(trip);
  assert.equal(days.length, 3);
  assert.ok(days[1].items.some((v) => v.key.endsWith(":night")));
  assert.equal(days[2].items[0].time, "11:30");
  assert.match(days[2].items[0].label, /Coffee/);
  trip.back = "18:00";
  assert.match(buildDays(trip)[1].warning, /nightlife/);
  trip.end = trip.start;
  trip.departure = "11:00";
  assert.deepEqual(
    buildDays(trip)[0].items.map((i) => i.time),
    ["09:00", "11:00"],
  );
});
test("calendar export respects Shanghai time and escapes embedded lines", () => {
  const trip = defaults("2027-05-05");
  trip.reminders = [
    {
      date: "2027-05-01",
      time: "06:00",
      label: "Visa\nBEGIN:VEVENT, check; now",
    },
  ];
  const result = calendar(trip);
  assert.match(result, /DTSTART:20270430T220000Z/);
  assert.ok(result.includes("Visa\\nBEGIN:VEVENT\\, check\\; now"));
  assert.ok(result.includes("TRIGGER:-PT15M"));
  assert.ok(result.split("\r\n").every((s) => Buffer.byteLength(s) <= 75));
});
test("journey ownership prevents cross-account read and overwrite", (t) => {
  const { a, b } = fixture(t);
  const trip = defaults();
  const id = a("trips", { action: "save", trip });
  assert.deepEqual(b("trips"), []);
  assert.throws(() => b("trips", { action: "save", trip, id }));
  b("trips", { action: "delete", id });
  assert.equal(a("trips")[0].id, id);
  a("trips", { action: "delete", id });
  assert.deepEqual(a("trips"), []);
});
test("free group quota resets at Shanghai midnight. Premium group and direct chat have separate permissions", (t) => {
  const { a, b, c, m, advance, tier } = fixture(t);
  for (let i = 0; i < 10; i++) a("chat", { action: "send", text: "Test" });
  assert.throws(() => a("chat", { action: "send", text: "More" }), /limit/);
  advance(61000);
  assert.equal(a("chat").left, 10);
  assert.throws(() => a("chat", { room: "Insiders" }));
  a("chat", { room: "Direct", handle: "bob", action: "send", text: "private" });
  assert.equal(
    b("chat", { room: "Direct", handle: "alice" }).list[0].body,
    "private",
  );
  tier("alice", "plus");
  tier("bob", "premium");
  tier("carol", "custom");
  b("chat", { room: "Insiders", action: "send", text: "Tip" });
  assert.throws(() => a("chat", { room: "Insiders" }));
  assert.equal(c("chat", { room: "Insiders" }).list.length, 1);
  a("chat", { room: "Direct", handle: "bob", action: "send", text: "private" });
  assert.equal(
    b("chat", { room: "Direct", handle: "alice" }).list[0].body,
    "private",
  );
  assert.deepEqual(c("chat", { room: "Direct", handle: "alice" }).list, []);
  assert.throws(() =>
    m("chat", { room: "Direct", handle: "alice", action: "send", text: "ad" }),
  );
  a("chat", {
    room: "Direct",
    handle: "merchant",
    action: "send",
    text: "Open?",
  });
  m("chat", { room: "Direct", handle: "alice", action: "send", text: "Yes" });
});
test("buddy snapshots have named access, rounding, expiry, revocation and block enforcement", (t) => {
  const { a, b, c, advance } = fixture(t);
  const d = {
    action: "share",
    handle: "bob",
    note: "Arrived",
    minutes: 1,
    point: { lat: 31.12345, lng: 121.5923 },
  };
  assert.throws(() => a("buddy", { ...d, minutes: 0 }));
  const [{ id }] = a("buddy", d);
  assert.equal(b("buddy")[0].lat, 31.123);
  const update = {
    action: "update",
    id,
    point: { lat: 30.12345, lng: 120.12345 },
  };
  assert.throws(() => b("buddy", update));
  assert.throws(() => c("buddy", update));
  a("buddy", update);
  assert.equal(b("buddy")[0].lat, 30.123);
  assert.deepEqual(c("buddy", { action: "stop", id }), []);
  assert.equal(b("buddy").length, 1);
  advance(60001);
  assert.deepEqual(b("buddy"), []);
  assert.throws(() => a("buddy", update));
  const [next] = a("buddy", d);
  a("buddy", { action: "stop", id: next.id });
  assert.deepEqual(b("buddy"), []);
  a("buddy", d);
  b("chat", { action: "block", handle: "alice" });
  assert.deepEqual(a("buddy"), []);
  assert.throws(() => a("buddy", d));
});
test("resale board ownership and expiry", (t) => {
  const { a, b, advance } = fixture(t);
  const [{ id }] = a("board", { action: "post", name: "Umbrella", price: 10 });
  assert.equal(b("board", { action: "remove", id }).length, 1);
  advance(7 * 86400000);
  assert.equal(b("board").length, 0);
});
test("all 38 prepared languages match four essential phrase prompts", () => {
  assert.equal(new Set(sources.map((x) => x[0])).size, 38);
  for (const [lang] of sources)
    for (let i = 0; i < 4; i++) assert.equal(match(lang, label(lang, i)), i);
  assert.equal(match("ru", "unrecognized"), -1);
});
test("AI requests require explicit review, omit unrelated fields and use configured endpoints only", async () => {
  const p = providers(
    {
      HOP_GOOGLE_TRANSLATE_KEY: "fixture",
      HOP_CLAUDE_KEY: "fixture",
      HOP_CLAUDE_MODEL: "test",
    },
    async (url, opts) => {
      assert.ok(!opts.body.includes("my-hotel"));
      return {
        ok: true,
        json: async () =>
          url.includes("anthropic")
            ? { content: [{ text: '{"suggestion":"Rest","style":"relax"}' }] }
            : { data: { translations: [{ translatedText: "你好" }] } },
      };
    },
  );
  const payload = {
    city: "Shanghai",
    lang: "ru",
    text: "Привет",
    hotel: "my-hotel",
  };
  await assert.rejects(p.run("a", "translate", payload));
  assert.equal(
    await p.run("a", "translate", { ...payload, consent: true }),
    "你好",
  );
  assert.match(
    await p.run("a", "suggest", { ...payload, consent: true }),
    /relax/,
  );
  await assert.rejects(
    providers({}).run("a", "suggest", { ...payload, consent: true }),
  );
});
