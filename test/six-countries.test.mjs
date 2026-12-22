import test from "node:test";
import assert from "node:assert/strict";
import {
  countries,
  places,
  guideFor,
  cityNames,
} from "../modules/journey/markets.mjs";
import { locate, gateways, searchPlaces } from "../modules/journey/arrival.mjs";
import { validPoint } from "../modules/journey/atlas.mjs";
import { defaults, buildDays, calendar } from "../modules/journey/plan.mjs";
import airports from "../modules/journey/airports.json" with { type: "json" };
import { links } from "../modules/booking/search.mjs";
import { body } from "../modules/security/schema.mjs";
import labels from "../modules/translation/interface.json" with { type: "json" };
import { interfaceTranslator } from "../modules/translation/interface.mjs";
import { taskFor } from "../modules/translation/review.mjs";
import { inputLanguages } from "../modules/translation/inputs.mjs";

test("Each supported region has destinations with usable pins and trip templates", () => {
  assert.deepEqual(
    countries.map(
      (c) =>
        new Set(places.filter((p) => p.country === c).map((p) => p.region))
          .size,
    ),
    [31, 77, 47, 34, 18, 25],
  );
  assert.equal(new Set(cityNames).size, cityNames.length);
  for (const p of places) {
    assert.ok(validPoint(p.point), p.id);
    assert.ok(
      buildDays({ ...defaults(), city: p.city, airport: "" }).length,
      p.id,
    );
  }
  assert.equal(searchPlaces("Vietnam", "", "ha noi")[0].id, "Hanoi");
  assert.equal(searchPlaces("Japan", "Tokyo", "東京")[0].city, "Tokyo");
  assert.equal(searchPlaces("Japan", "Tokyo", "Bangkok").length, 0);
});
test("Airport GPS and search use the same destination and country, with manual fallback", () => {
  for (const [code, id] of Object.entries({
    PEK: "Beijing",
    XIY: "Xi’an",
    HND: "Tokyo",
    NRT: "Tokyo",
    BKK: "Bangkok",
    HKT: "Phuket",
    KTI: "Phnom Penh",
    VTE: "Vientiane",
    HAN: "Hanoi",
    SGN: "Ho Chi Minh City",
    SAI: "Siem Reap",
  })) {
    const point = airports[code].slice(3);
    assert.deepEqual(locate(point, 30), { id, code });
    assert.equal(searchPlaces("", "", code)[0].id, id);
    assert.equal(gateways(id, code)[0].code, code);
    assert.equal(locate(point, 1700), null);
  }
  assert.equal(locate([0, 0]), null);
  assert.equal(locate([31.224, 121.446]).id, "jingan");
});
test("Calendar respects local arrival time and rail links follow the market", () => {
  for (const [city, hour] of [
    ["Shanghai", "01"],
    ["Tokyo", "00"],
    ["Vientiane", "02"],
  ]) {
    const trip = { ...defaults("2027-02-08"), city, arrival: "09:00" };
    assert.ok(
      calendar(trip).includes("DTSTART:20270208T" + hour + "0000Z"),
      city,
    );
  }
  const train = links({
    product: "Trains",
    from: "Bangkok",
    to: "Chiang Mai",
    date: "2027-02-08",
  });
  assert.ok(train.some((t) => t.url === guideFor("Bangkok").railUrl));
  assert.ok(!train.some((t) => /IRCTC|12306/.test(t.name)));
});
test("All traveler languages support each destination direction", () => {
  for (const city of [
    "Shanghai",
    "Hanoi",
    "Bangkok",
    "Tokyo",
    "Phnom Penh",
    "Vientiane",
  ]) {
    const local = guideFor(city)?.langCode.split("-")[0] || "zh";
    for (const [lang] of inputLanguages) {
      assert.ok(taskFor("interpret", { lang, target: local, reference: "en" }));
      if (lang !== "auto")
        assert.ok(
          taskFor("interpret", { lang: local, target: lang, reference: "en" }),
        );
    }
  }
});
test("UI translation accepts only known IDs, caches validated output and never uses premium", async () => {
  let calls = 0;
  const lookup = interfaceTranslator({
    run: async (user, route, data) => {
      calls++;
      assert.equal(route, "interface");
      assert.equal(data.premium, undefined);
      assert.deepEqual(JSON.parse(data.text), ["Explore"]);
      return JSON.stringify({ labels: ["Explorer"] });
    },
  });
  const d = body("interface", { lang: "fr", ids: [labels.indexOf("Explore")] });
  assert.deepEqual(await lookup(d), ["Explorer"]);
  await lookup(d);
  assert.equal(calls, 1);
  assert.throws(() => body("interface", { ...d, text: "private" }));
  await assert.rejects(lookup({ ...d, ids: [labels.length] }));
  await assert.rejects(lookup({ ...d, lang: "invalid" }));
});
