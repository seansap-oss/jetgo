import { lookup } from "../modules/journey/companion.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {
  phrases,
  codes,
  ingredients,
  chefLines,
  foodWords,
} from "../modules/journey/companion.mjs";
import { makeTrip } from "../modules/journey/landing.mjs";
import { calendar, buildDays, validate } from "../modules/journey/plan.mjs";
const t = makeTrip(
  "Shanghai",
  { code: "PVG", name: "Pudong" },
  { to: "Beijing", days: 4, hotel: "First hotel", likes: ["Shopping"] },
  "2027-02-05",
);
test("eight reference languages cover every travel prompt and food field", () => {
  for (const row of [...phrases.flat(), ...ingredients, ...foodWords])
    for (const c of codes) assert.ok(row[c]?.trim(), JSON.stringify(row));
  for (const group of phrases)
    for (const c of codes)
      assert.equal(new Set(group.map((r) => r[c])).size, group.length);
});
test("allergies stay separate from preferences across borders", () => {
  const p = { Fish: "allergy", "Milk / dairy": "avoid", mild: true };
  assert.match(chefLines(p, "zh")[0], /过敏.*鱼/);
  assert.match(chefLines(p, "ja")[0], /アレルギー.*魚/);
  assert.match(chefLines(p, "ja")[1], /乳製品/);
  assert.deepEqual(chefLines({}, "zh"), []);
});
test("intercity plan reserves first night and transfer even with map pins", () => {
  const days = buildDays({
    ...t,
    routes: { "2027-02-06": [{ name: "Dinner" }] },
  });
  assert.equal(days[0].city, "Shanghai");
  assert.ok(days[0].items.every((v) => !v.label.includes("Beijing")));
  assert.equal(days[1].city, "Beijing");
  assert.ok(days[1].items.some((v) => v.key.endsWith(":intercity")));
  assert.ok(
    days[1].items.some((v) => v.time === "18:00" && v.label === "Dinner"),
  );
  assert.ok(
    days
      .slice(1)
      .every((d) =>
        d.items.every(
          (v) => !v.label.includes("First hotel") && !v.label.includes("PVG"),
        ),
      ),
  );
  assert.match(
    buildDays({ ...t, end: "2027-02-06", departure: "06:00" })[1].warning,
    /does not fit/,
  );
});
test("alerts are bounded and optional in calendar", () => {
  const alerts = { "2027-02-05:arrive": 30, "2027-02-05:transfer": 0 };
  const cal = calendar({ ...t, alerts });
  assert.match(cal, /TRIGGER:-PT30M/);
  assert.doesNotMatch(cal.split("BEGIN:VEVENT")[2], /VALARM/);
  assert.ok(validate({ ...t, alerts: { "2027-02-05:arrive": "30\nINJECT" } }));
});
test("offline replies preserve negation and ignore missing final punctuation", () => {
  assert.equal(lookup("不能刷卡", "zh", "ru"), "Нельзя оплатить картой.");
  assert.equal(lookup("可以刷卡。", "zh", "ru"), "Можно оплатить картой.");
  assert.equal(lookup("不能刷卡吗？", "zh", "ru"), undefined);
  assert.equal(chefLines({ mild: true }, "en").length, 1);
});
