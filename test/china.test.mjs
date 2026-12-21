import test from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../modules/storage/sqlite.mjs";
import { application } from "../modules/jetgo/app.mjs";
import { profiles } from "../modules/nearby/profiles.mjs";
import { desk, chinaDay } from "../modules/jetgo/desk.mjs";
import { mailbox } from "../modules/jetgo/mail.mjs";
import { partners } from "../modules/jetgo/partners.mjs";
import { search } from "../modules/booking/service.mjs";
const host = { id: "host", role: "traveler" },
  guest = { id: "guest", role: "traveler" },
  second = { id: "second", role: "traveler" },
  reviewer = { id: "reviewer", role: "reviewer" };
const date = (n) => chinaDay(Date.now() + n * 86400000);
const room = {
  name: "Double",
  rate: 200,
  stock: 1,
  start: date(1),
  end: date(20),
  guests: 2,
  terms: "Ask before cancellation",
};
const profile = {
  action: "submit",
  name: "Example",
  address: "Fictional",
  type: "hotel",
  city: "Shenzhen",
  hours: "24h",
  description: "Example",
  languages: "English",
  rooms: [room],
};
async function setup(t) {
  const db = openDatabase();
  application(db, {});
  t.after(() => db.close());
  for (const u of [host, guest, second, reviewer])
    db.prepare("INSERT INTO accounts VALUES(?,?,?,?,?,1)").run(
      u.id,
      u.id,
      "",
      "",
      u.role,
    );
  const p = profiles(db, {}),
    inbox = desk(db);
  await p(host, profile);
  const [draft] = await p(reviewer, { action: "queue" });
  const list = () => p(null, { action: "public", city: "Shenzhen" });
  assert.equal((await list()).length, 0);
  await p(reviewer, {
    action: "review",
    approve: true,
    version: draft.version,
  });
  const [hotel] = await list();
  const stay = { ...room, start: date(2), end: date(5), slot: 0 };
  return {
    db,
    p,
    inbox,
    hotel,
    ask: { action: "start", listing: hotel.id, stay },
  };
}
test("Only approved rooms accept valid requests and server computes the price", async (t) => {
  const { p, inbox, hotel, ask } = await setup(t);
  assert.equal(hotel.rooms[0].stock, 1);
  for (const patch of [
    { guests: 4 },
    { rate: 1 },
    { start: date(-2) },
    { end: date(26) },
    { slot: -1 },
    { end: date(2) },
  ])
    assert.throws(() =>
      inbox(guest, { ...ask, stay: { ...ask.stay, ...patch } }),
    );
  assert.throws(() => inbox(host, ask));
  const r = inbox(guest, ask);
  assert.equal(r.stay.total, 600);
  assert.equal(inbox(guest, ask).id, r.id);
  await p(host, { action: "unpublish" });
  assert.throws(() =>
    inbox(host, { action: "update", id: r.id, status: "Confirmed" }),
  );
  await assert.rejects(p(host, { ...profile, rooms: [{ ...room, stock: 0 }] }));
});
test("Last unit is held during cancellation and released only on approval", async (t) => {
  const { inbox, ask } = await setup(t);
  const a = inbox(guest, ask),
    b = inbox(second, ask);
  const status = (u, r, status) =>
    inbox(u, { action: "update", id: r.id, status });
  assert.throws(() => status(guest, a, "Confirmed"));
  status(host, a, "Confirmed");
  assert.throws(() => status(host, b, "Confirmed"));
  status(guest, a, "Cancellation requested");
  assert.throws(() => status(host, b, "Confirmed"));
  status(host, a, "Cancelled");
  assert.equal(status(host, b, "Confirmed").status, "Confirmed");
  assert.throws(() => inbox(guest, ask));
  assert.equal(
    inbox(guest, {
      ...ask,
      stay: { ...ask.stay, start: date(5), end: date(6) },
    }).status,
    "Pending",
  );
});
test("Private messages stay between guest and owner, support routed only to staff", async (t) => {
  const { inbox, hotel } = await setup(t);
  const r = inbox(guest, { action: "start", listing: hotel.id, body: "Hello" });
  for (const u of [second, reviewer])
    for (const action of ["post", "read"])
      assert.throws(() => inbox(u, { action, id: r.id, body: "no" }));
  assert.equal(
    inbox(host, { action: "post", id: r.id, body: "你好" }).messages.length,
    2,
  );
  const h = inbox(host, {
    action: "start",
    support: true,
    body: "Support please",
  });
  assert.equal(inbox(reviewer, { action: "list" }).length, 1);
  assert.throws(() => inbox(guest, { action: "read", id: h.id }));
  assert.equal(
    inbox(reviewer, { action: "post", id: h.id, body: "Received" }).as,
    "Support",
  );
});
test("Partner delivery checks opt-outs, approval, weekly deduplication and checkpoint before mocked dispatch", async (t) => {
  const { db } = await setup(t);
  let reserved = false,
    calls = 0;
  const admin = partners(db, { report: () => [] });
  const send = mailbox(
    db,
    {
      RESEND_API_KEY: "test",
      JETGO_MAIL_FROM: "test@example.org",
      JETGO_MAIL_REPLY: "reply@example.org",
    },
    async () => {
      reserved = true;
    },
    async (url, d) => {
      assert.ok(reserved);
      calls++;
      assert.deepEqual(JSON.parse(d.body).to, ["hotel@example.org"]);
      return Response.json({});
    },
  );
  const {
    contacts: [row],
  } = await admin(reviewer, {
    action: "save",
    area: "Shenzhen",
    name: "Test",
    contact: "hotel@example.org",
    consent: "Opted in",
    stage: "Lead",
    notes: "",
    category: "Hotel",
  });
  const mail = {
    action: "send",
    confirm: true,
    id: row.id,
    updated: row.updated,
    contact: row.contact,
    body: "Sample",
  };
  await assert.rejects(send(host, mail));
  await assert.rejects(send(reviewer, { ...mail, confirm: false }));
  await assert.rejects(
    send(reviewer, { ...mail, contact: "other@example.org" }),
  );
  assert.equal((await send(reviewer, mail)).state, "Accepted");
  const {
    contacts: [latest],
  } = await admin(reviewer, { action: "list" });
  await assert.rejects(
    send(reviewer, { ...mail, updated: latest.updated }),
    /week/,
  );
  await admin(reviewer, { ...latest, action: "save", consent: "Opted out" });
  await assert.rejects(send(reviewer, mail));
  assert.equal(calls, 1);
});
test("China train links include the official site and preserve Indian search", () => {
  const rail = {
    product: "Trains",
    currency: "CNY",
    adults: 1,
    from: "Shanghai",
    to: "Beijing",
    date: date(5),
  };
  assert.equal(
    new URL(search(rail, {}).providers[0].url).hostname,
    "www.12306.cn",
  );
  assert.equal(
    search({ ...rail, from: "NDLS", to: "JP" }, {}).providers[0].name,
    "IRCTC",
  );
});
