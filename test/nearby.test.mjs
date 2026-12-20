import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { identity } from "../modules/identity/accounts.mjs";
import { openDatabase } from "../modules/storage/sqlite.mjs";
import { marketplace } from "../modules/nearby/marketplace.mjs";
import { hour, audienceBand } from "../modules/nearby/policy.mjs";

const db = openDatabase(),
  start = Date.UTC(2026, 11, 21, 0);
let now = start;
const auth = identity(db, () => now);
const market = marketplace(db, auth.requireRole, () => now);
const keys = {};
const pass = randomBytes(20).toString("hex");
const pref = {
  languages: ["ru", "de", "en"],
  categories: ["breakfast"],
  enabled: true,
  area: "jingan",
};
const deal = {
  category: "breakfast",
  copy: { zh: "生煎包", en: "Buns", ru: "Булочки", de: "Teigtaschen" },
  price: 2000,
  discount: 10,
  capacity: 2,
  service: "table",
  starts: start,
  ends: start + 3 * hour,
};
function offer(owner = keys.shop) {
  const id = market.create(owner, deal);
  market.review(keys.editor, id, true);
  return id;
}
before(async () => {
  for (const [name, role] of Object.entries({
    anna: "traveler",
    ben: "traveler",
    shop: "merchant",
    shop2: "merchant",
    editor: "reviewer",
  })) {
    const id =
      role === "traveler"
        ? await auth.register(name, pass, "merchant")
        : await auth.operator.provision(name, pass, role);
    if (role === "merchant") market.operator.shop(id, name, "jingan");
    keys[name] = await auth.login(name, pass);
  }
});
after(() => db.close());
test("registration cannot elevate role and the database stores no raw token", () => {
  assert.equal(auth.requireRole(keys.anna).role, "traveler");
  assert.throws(() => market.create(keys.anna, deal));
  assert.throws(() => market.dashboard("x".repeat(43)));
  assert.equal(
    db.prepare("SELECT 1 FROM sessions WHERE hash=?").get(keys.anna),
    undefined,
  );
});
test("moderation, safety and preferred language ordering", () => {
  assert.throws(() =>
    market.create(keys.shop, {
      ...deal,
      video: "https://instagram.com.bad.example/clip",
    }),
  );
  assert.throws(() => market.create(keys.shop, { ...deal, discount: 110 }));
  const id = market.create(keys.shop, deal);
  assert.equal(market.browse().length, 0);
  assert.throws(() => market.review(keys.shop, id, true));
  market.review(keys.editor, id, true);
  const [view] = market.browse("jingan", pref.languages);
  assert.deepEqual(
    view.versions.map((v) => v.lang),
    ["ru", "de", "en", "zh"],
  );
  assert.equal(view.payableFen, 1800);
  assert.equal(market.browse("pudong").length, 0);
  assert.throws(() => market.campaign(keys.shop2, id, true));
});
test("inventory is atomic, retry safe and redeemable once by the correct store", () => {
  const id = offer();
  const code = market.reserve(keys.anna, id, 2);
  assert.equal(market.reserve(keys.anna, id, 2), code);
  assert.throws(() => market.reserve(keys.ben, id, 1));
  assert.throws(() => market.cancel(keys.ben, code));
  market.cancel(keys.anna, code);
  const other = market.reserve(keys.ben, id, 2);
  assert.throws(() => market.redeem(keys.shop2, other));
  market.redeem(keys.shop, other);
  assert.throws(() => market.redeem(keys.shop, other));
  assert.throws(() => market.cancel(keys.ben, other));
});
test("private audience, matching eligibility, no duplicate deliveries, instant opt out", () => {
  const id = offer();
  market.preferences(keys.anna, pref);
  market.preferences(keys.ben, { ...pref, area: "pudong" });
  assert.equal(market.campaign(keys.shop, id).band, null);
  assert.deepEqual(audienceBand(21), [20, 39]);
  market.campaign(keys.shop, id, true);
  assert.throws(() => market.campaign(keys.shop, id, true));
  market.campaign(keys.shop, offer(), true);
  assert.equal(market.inbox(keys.anna).length, 1);
  assert.equal(market.inbox(keys.ben).length, 0);
  market.preferences(keys.anna, { ...pref, enabled: false });
  assert.equal(market.inbox(keys.anna).length, 0);
  assert.equal(market.preferences(keys.anna).area, null);
});
test("basic plan limits deliveries across all campaigns", () => {
  for (let i = 0; i < 35; i++) {
    const id = "fixture" + i;
    db.prepare(
      "INSERT INTO accounts VALUES (?,?,x'00',x'00','traveler',1)",
    ).run(id, id);
    db.prepare("INSERT INTO preferences VALUES (?,?,?,?,?,1)").run(
      id,
      '["en"]',
      "jingan",
      i === 0 ? '["shopping"]' : '["breakfast"]',
      now + hour,
    );
  }
  const id = offer(keys.shop2);
  assert.deepEqual(market.campaign(keys.shop2, id, true).band, [20, 39]);
  assert.equal(
    db.prepare("SELECT count(*) n FROM deliveries WHERE offer=?").get(id).n,
    10,
  );
  assert.equal(
    db
      .prepare("SELECT count(*) n FROM deliveries WHERE traveler='fixture0'")
      .get().n,
    0,
  );
  assert.throws(
    () => market.campaign(keys.shop2, offer(keys.shop2), true),
    /limit/,
  );
});
test("citywide campaigns require separate traveler choice and a premium merchant", () => {
  market.preferences(keys.ben, { ...pref, area: "shanghai" });
  market.preferences(keys.anna, { ...pref, area: "pudong" });
  market.campaign(keys.shop, offer(), true);
  assert.equal(market.inbox(keys.ben).length, 0);
  db.prepare("UPDATE shops SET plan='premium' WHERE venue='shop'").run();
  market.campaign(keys.shop, offer(), true);
  assert.equal(market.inbox(keys.ben).length, 1);
  assert.equal(market.inbox(keys.anna).length, 0);
  const before = market.preferences(keys.ben).until;
  now += 3000;
  market.preferences(keys.ben, { languageOnly: true, languages: ["de"] });
  assert.equal(market.preferences(keys.ben).until, before);
  assert.equal(market.inbox(keys.ben)[0].versions[0].lang, "de");
  now = start;
});
test("quiet hours, expiry, cleanup and revocation", () => {
  const id = market.create(keys.shop, { ...deal, starts: now - 3 * hour });
  market.review(keys.editor, id, true);
  now -= 2 * hour;
  assert.throws(() => market.campaign(keys.shop, id, true), /Quiet/);
  now = start + 5 * hour;
  assert.throws(() => market.dashboard(keys.shop));
  assert.equal(market.browse().length, 0);
  market.cleanup();
  assert.equal(
    db
      .prepare("SELECT count(*) n FROM preferences WHERE area IS NOT NULL")
      .get().n,
    0,
  );
  auth.logout(keys.anna);
  assert.throws(() => market.dashboard(keys.anna));
});
