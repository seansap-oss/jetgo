import test from "node:test";
import assert from "node:assert/strict";
import { countries, places, guideFor } from "../modules/journey/markets.mjs";
import { regionalNames } from "../modules/journey/regions.mjs";
import { gateways, searchPlaces } from "../modules/journey/arrival.mjs";
import { airportUrl, borders, sources } from "../modules/journey/gateways.mjs";
import { entry } from "../modules/journey/landing.mjs";
import { topics, travelCourse } from "../modules/translation/field.mjs";
import { lesson } from "../modules/translation/lesson.mjs";
import labels from "../modules/translation/interface.json" with { type: "json" };
test("Every destination has named regional sights and the right airport and entry directory", () => {
  let total = 0;
  for (const [i, country] of countries.entries()) {
    const rows = places.filter((p) => p.country === country);
    assert.equal(
      new Set(rows.map((p) => p.region)).size,
      [31, 77, 47, 34, 18, 25][i],
    );
    for (const p of rows) {
      const names = regionalNames(p.city);
      assert.ok(names.length >= 2, p.city);
      assert.equal(new Set(names).size, names.length);
    }
    const code = guideFor(rows[0].city)?.code || "CN";
    const ports = gateways(rows[0].city, null, true);
    total += ports.length;
    for (const p of ports) {
      assert.equal(p.country, code);
      assert.equal(new URL(airportUrl(p)).protocol, "https:");
    }
    assert.equal(
      gateways(rows[0].city, ports.at(-1).code)[0].code,
      ports.at(-1).code,
    );
    for (const url of [...entry[code].slice(2), ...sources[code]])
      assert.equal(new URL(url).protocol, "https:");
  }
  assert.equal(total, 412);
  for (const [q, r] of [
    ["Angkor Wat", "Siem Reap"],
    ["Terracotta Army", "Shaanxi"],
    ["Hoi An Ancient Town", "Da Nang City"],
    ["Wat Arun", "Bangkok"],
    ["Kuang Si Falls", "Luang Prabang Province"],
    ["Senso-ji", "Tokyo"],
  ])
    assert.ok(
      searchPlaces("", "", q).some((p) => p.region === r),
      q,
    );
});
test("Border references cover both sides of the mainland routes", () => {
  for (const [a, b, , urls] of borders) {
    assert.ok(entry[a] && (entry[b] || b === "HK"));
    assert.ok(
      urls.length && urls.every((x) => new URL(x).protocol === "https:"),
    );
  }
  assert.ok(!borders.some(([a, b]) => [a, b].sort().join("") === "THVN"));
});
test("Five travel courses preserve original progress and have playable localized rounds", () => {
  const scripts = {
    JP: /[ぁ-んァ-ン]/,
    TH: /[ก-๛]/,
    VN: /[a-z]/i,
    LA: /[ກ-ໟ]/,
    KH: /[ក-៹]/,
  };
  for (const country of countries.slice(1)) {
    const g = guideFor(places.find((p) => p.country === country).city),
      course = travelCourse(g);
    assert.equal(course.length, 28);
    assert.deepEqual(
      course.slice(0, 8).map((v) => v[2]),
      g.phrases.map((p) => p.local),
    );
    for (const t of topics) {
      const rows = course.filter((r) => r[0] === t);
      assert.equal(
        lesson(
          rows.map((_, i) => i),
          {},
        ).length,
        5,
      );
      for (const [, en, local] of rows.slice(t === "Essentials" ? 8 : 0)) {
        assert.match(local, scripts[g.code]);
        assert.ok(labels.includes(en), en);
      }
    }
  }
});
