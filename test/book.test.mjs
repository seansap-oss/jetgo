import test from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../modules/storage/sqlite.mjs";
import { application } from "../modules/jetgo/app.mjs";
import { bookings, search } from "../modules/booking/service.mjs";
import { airports, dayAfter } from "../modules/booking/catalog.mjs";
import { aiAgent } from "../modules/jetgo/agent.mjs";
const a = { id: "alice", role: "traveler" },
  b = { id: "bob", role: "traveler" },
  admin = { id: "admin", role: "reviewer" };
const date = dayAfter(new Date().toISOString().slice(0, 10), 10),
  end = dayAfter(date, 4);
const query = {
  product: "Flights",
  adults: 2,
  cabin: "economy",
  currency: "INR",
  legs: [{ from: "IMF", to: "DEL", date }],
  end,
};
const stay = {
  product: "Hotels",
  adults: 2,
  currency: "INR",
  rooms: 1,
  to: "Mumbai",
  date,
  end,
};
function setup(t, env = {}, request, checkpoint) {
  const db = openDatabase(),
    app = application(db, env);
  for (const u of [a, b, admin])
    db.prepare("INSERT INTO accounts VALUES(?,?,?,?,?,1)").run(
      u.id,
      u.id,
      "",
      "",
      u.role,
    );
  t.after(() => db.close());
  const agent = aiAgent(db, env);
  return { db, app, call: bookings(db, env, checkpoint, agent, request) };
}
test("domestic, multi-city and international flight links validate every leg", () => {
  assert.ok(Object.keys(airports).length > 3900);
  assert.match(search(query, {}).providers[0].url, /IMF-DEL/);
  const next = { from: "DEL", to: "DXB", date: end };
  const multi = { ...query, end: "", legs: [...query.legs, next] };
  assert.ok(search(multi, {}).providers[0].url.includes("DEL-DXB/" + end));
  for (const bad of [
    { legs: [{ ...next, to: "DEL" }] },
    { legs: [{ ...next, to: "___" }] },
    { legs: [null] },
    { end: dayAfter(date, -1) },
    { end: "2099-02-30" },
    { currency: "USD&x=1" },
    { adults: -4 },
    { cabin: "anything" },
    { legs: multi.legs },
  ])
    assert.throws(() => search({ ...query, ...bad }, {}));
});
test("hotel dates and party, India rail, bus, transfer, eSIM and activity handoff", () => {
  const url = new URL(search(stay, {}).providers[0].url);
  assert.equal(url.searchParams.get("checkout"), end);
  assert.equal(url.searchParams.get("group_adults"), "2");
  assert.throws(() => search({ ...stay, end: date }, {}));
  assert.throws(() => search({ ...stay, rooms: 3 }, {}));
  const rail = search(
    { ...stay, product: "Trains", from: "NDLS", to: "JP" },
    {},
  ).providers;
  assert.equal(rail[0].name, "IRCTC");
  assert.match(rail[1].url, /train\/delhi\/jaipur/);
  for (const product of ["Buses", "Transfers", "eSIM", "Activities"]) {
    const result = search({ ...stay, product, from: "Delhi" }, {});
    assert.ok(
      result.providers.every(
        (x) => !x.affiliate && x.url.startsWith("https://"),
      ),
    );
  }
});
test("only a configured public HTTPS link on the partner domain can earn a referral click", async (t) => {
  for (const url of [
    "http://www.trip.com",
    "https://www.trip.com.bad.example",
    "https://user@www.trip.com",
    "javascript:alert(1)",
  ]) {
    assert.equal(search(query, { TRIP_FLIGHTS_URL: url }).providers.length, 2);
  }
  const { call } = setup(t, {
    TRIP_FLIGHTS_URL: "https://www.trip.com/flights/?ref=test",
  });
  const data = { action: "click", query, name: "Trip.com", affiliate: true };
  await call(data);
  await call({ ...data, affiliate: false });
  await assert.rejects(call({ ...data, name: "unknown" }));
  const r = await call({ action: "report" }, admin);
  assert.equal(r.outbound.length, 2);
  assert.equal(r.entries.length, 0);
  assert.deepEqual(
    r.outbound.map((x) => x.clicks),
    [1, 1],
  );
});
test("guest search, owner-only history and self-reported bookings never touch revenue", async (t) => {
  const { app, call } = setup(t);
  assert.ok(
    (await app.dispatch("travel", { action: "search", query })).providers
      .length,
  );
  await assert.rejects(app.dispatch("travel", { action: "save", query }));
  const [{ id }] = await call({ action: "save", query }, a);
  assert.deepEqual(await call({ action: "history" }, b), []);
  for (const action of ["status", "remove"])
    await assert.rejects(call({ action, id, status: "Booked elsewhere" }, b));
  await call({ action: "status", id, status: "Booked elsewhere" }, a);
  const saved = await call({ action: "save", query }, a);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].status, "Booked elsewhere");
  assert.equal((await call({ action: "report" }, admin)).entries.length, 0);
  assert.deepEqual(await call({ action: "remove", id }, a), []);
});
test("reviewers alone may reconcile statements, with deduplication and terminal reversals", async (t) => {
  const { call } = setup(t),
    row = {
      action: "record",
      source: "Hotels",
      currency: "INR",
      reference: "stmt-1",
      cents: 10000,
    };
  await assert.rejects(call({ action: "report" }, a));
  await assert.rejects(call(row, b));
  await assert.rejects(call({ ...row, cents: 0.5 }, admin));
  const {
    entries: [{ id }],
  } = await call(row, admin);
  await assert.rejects(call({ ...row, reference: "STMT-1" }, admin));
  const settle = (status) => call({ id, action: "settle", status }, admin);
  await assert.rejects(settle("Paid"));
  for (const status of ["Confirmed", "Paid", "Reversed"])
    assert.equal((await settle(status)).entries[0].status, status);
  await assert.rejects(settle("Paid"));
});
test("Duffel air and stays use consent, reserve limits first and return only display data", async (t) => {
  let checkpoint = 0;
  const requests = [];
  const { call } = setup(
    t,
    { DUFFEL_ACCESS_TOKEN: "duffel_test_sample", DUFFEL_STAYS: "1" },
    async (url, init) => {
      requests.push([url, JSON.parse(init.body).data]);
      assert.equal(checkpoint, requests.length);
      return Response.json({
        data: {
          offers: [
            {
              id: "secret",
              owner: { name: "Example" },
              total_amount: "100",
              total_currency: "INR",
            },
          ],
          results: [
            {
              accommodation: { name: "Hotel" },
              cheapest_rate_total_amount: "200",
              cheapest_rate_total_currency: "USD",
            },
          ],
        },
      });
    },
    async () => {
      checkpoint++;
    },
  );
  const ask = { action: "quote", query, consent: true };
  await assert.rejects(call({ ...ask, consent: false }, a));
  await assert.rejects(call(ask, null));
  const result = await call(ask, a);
  assert.equal(result.test, true);
  assert.equal(result.prices[0].id, undefined);
  assert.equal(requests[0][1].slices[1].destination, "IMF");
  assert.equal(requests[0][1].passengers.length, 2);
  assert.equal(
    (await call({ ...ask, query: { ...stay, near: "BOM" } }, a)).prices[0].name,
    "Hotel",
  );
  assert.equal(
    requests[1][1].location.geographic_coordinates.latitude,
    airports.BOM[3],
  );
  for (let i = 0; i < 3; i++) await call(ask, b);
  await assert.rejects(call(ask, a), /limit/);
  assert.equal(requests.length, 5);
});
test("no supplier fallback, retries or cost on missing key", async (t) => {
  const { call } = setup(t);
  assert.equal((await call({ action: "search", query })).quotes, false);
  await assert.rejects(
    call({ action: "quote", consent: true, query }, a),
    /unavailable/,
  );
});
