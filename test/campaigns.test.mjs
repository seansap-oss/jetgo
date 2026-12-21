import { test } from "node:test";
import assert from "node:assert/strict";
import {
  distribute,
  examples,
  reviewWindow,
} from "../modules/nearby/campaigns.mjs";
test("One city campaign links from all eligible placements and samples require opt-in", () => {
  const context = { city: "Beijing" };
  assert.equal(distribute(examples, context).near.length, 0);
  const { near, ticker, hero } = distribute(examples, {
    ...context,
    includeSamples: true,
  });
  assert.equal(near.length, 5);
  assert.equal(near[0].href, hero[0].href);
  assert.equal(ticker[0].href, hero[0].href);
  assert.ok(hero.every((p) => p.plan === "premium"));
  assert.equal(
    distribute(examples, {
      ...context,
      includeSamples: true,
      ticker: false,
      category: "Markets",
    }).near.length,
    2,
  );
  assert.deepEqual(
    distribute(examples, { ...context, includeSamples: true, ticker: false })
      .ticker,
    [],
  );
});
test("Pending, expired, hidden and wrong city offers stay out of all slots", () => {
  const c = { ...examples[0], sample: false };
  for (const patch of [
    { city: "Dali" },
    { status: "pending" },
    { archived: true },
    { ends: 300 },
    { publishAt: 301 },
  ]) {
    assert.deepEqual(
      distribute([{ ...c, ...patch }], { city: "Beijing", now: 300 }),
      { near: [], ticker: [], hero: [] },
    );
  }
  assert.equal(reviewWindow("manual", 10).publishAt, null);
  assert.equal(reviewWindow("automatic", 10, () => 0).publishAt, 5010);
  assert.equal(reviewWindow("automatic", 10, () => 0.999).publishAt, 60010);
});
