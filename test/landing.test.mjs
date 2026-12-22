import assert from "node:assert/strict";
import test from "node:test";
import { gateways } from "../modules/journey/arrival.mjs";
import { validate, buildDays } from "../modules/journey/plan.mjs";
import {
  entry,
  phrases,
  localDate,
  makeTrip,
  sharePath,
  readShare,
  iso,
  rides,
} from "../modules/journey/landing.mjs";
test("Arrival guides, language cards and planning work in every market", () => {
  for (const city of [
    "Beijing",
    "Tokyo",
    "Bangkok",
    "Hanoi",
    "Phnom Penh",
    "Vientiane",
  ]) {
    const airport = gateways(city)[0],
      country = iso(city);
    assert.equal(phrases[country].length, 4);
    assert.ok(entry[country][2].startsWith("https://"));
    for (const ride of rides) {
      const trip = makeTrip(
        city,
        airport,
        { ride, days: 5, likes: ["Hills", "Food"], done: [0, 1, 2, 4] },
        "2027-02-28",
      );
      assert.equal(validate(trip), "");
      assert.equal(trip.end, "2027-03-04");
      assert.equal(buildDays(trip).length, 5);
      assert.equal(trip.checklist.length, 6);
    }
  }
});
test("Bangkok to Pattaya shares preferences only, rejects unsupported airports and cross-country injection", () => {
  const d = {
    to: "Pattaya",
    days: 4,
    likes: ["Beaches", "Food"],
    hotel: "secret address",
    idea: "secret notes",
    start: "2027-01-09",
    passport: "secret",
    taste: "Spicy",
    budget: "Budget",
    done: [0],
  };
  const path = sharePath("Bangkok", "BKK", d);
  assert.ok(!/secret|2027|hotel|passport|done/.test(path));
  const shared = readShare(path);
  assert.equal(shared.to, "Pattaya");
  assert.equal(shared.taste, "Spicy");
  assert.equal(readShare(path.replace("BKK", "NRT")), null);
  assert.equal(readShare(path.replace("Pattaya", "Tokyo")).to, "Bangkok");
  assert.equal(readShare(path.replace("days=4", "days=900")).days, 3);
  assert.equal(readShare("#arrival?city=constructor&port=BKK"), null);
  const t = makeTrip("Bangkok", gateways("Bangkok")[0], shared, "2027-01-09");
  assert.equal(t.hotel, "");
  assert.match(t.airport, /BKK/);
  assert.ok(buildDays(t)[0].items.some((x) => x.label.includes("Beach")));
});
test("Defaults follow arrival time zone", () => {
  const now = Date.parse("2027-01-01T15:10Z");
  assert.equal(localDate("Tokyo", now), "2027-01-02");
  assert.equal(localDate("Bangkok", now), "2027-01-01");
});
