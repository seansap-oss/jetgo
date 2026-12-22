import test from "node:test";
import assert from "node:assert/strict";
import { inputLanguages } from "../modules/translation/inputs.mjs";
import { core, greetings } from "../modules/translation/core.mjs";
import { everyday, pickVoice } from "../modules/translation/travel.mjs";
import { readTranslation, taskFor } from "../modules/translation/review.mjs";
import { asiaGuides } from "../modules/journey/asia.mjs";
import { lesson } from "../modules/translation/lesson.mjs";
import files from "../web/src/voices.json" with { type: "json" };
import { statSync } from "node:fs";
test("All travel languages · offline lookup, voice selection and online request/response contract", () => {
  const list = inputLanguages.filter(([k]) => k !== "auto");
  assert.equal(list.length, 114);
  for (const [code] of list) {
    for (const label of [
      "Explore",
      "Book",
      "Trip",
      "Translate",
      "Community",
      "Thank you",
    ])
      assert.ok(core[code]?.[label], code + label);
    const voice = { lang: code };
    assert.equal(pickVoice([{ lang: "xx" }, voice], code), voice);
    for (const local of ["zh", "ja", "th", "vi", "km", "lo"]) {
      for (const [lang, target] of [
        [code, local],
        [local, code],
      ]) {
        assert.equal(
          everyday(lang, target, "en", greetings[lang]).translation,
          greetings[target],
        );
        const text = core[lang]["Thank you"],
          data = { lang, target, text, reference: "en" };
        const result = everyday(lang, target, "en", text);
        assert.equal(result.translation, core[target]["Thank you"]);
        assert.equal(result.reference, "Thank you");
        assert.ok(taskFor("translate", data));
        assert.equal(
          readTranslation(JSON.stringify(result), data).translation,
          result.translation,
        );
      }
    }
  }
  assert.equal(pickVoice([{ lang: "en-US" }], "it"), null);
  assert.equal(everyday("it", "zh", "en", "Buongiorno"), null);
});
test("Every destination quiz has five distinct challenges and usable prompts", () => {
  for (const g of Object.values(asiaGuides)) {
    const ids = lesson(
      g.phrases.map((p, i) => i),
      {},
    );
    assert.equal(new Set(ids).size, 5);
    assert.equal(new Set(g.phrases.map((p) => p.local)).size, g.phrases.length);
    for (const p of g.phrases) assert.ok(p.en && p.local && p.roman);
  }
  for (const path of Object.values(files))
    assert.ok(statSync("web/public" + path).size > 1000);
});

import { createReadQueue } from "../web/src/readQueue.js";
test("Feed reads yield to account startup, release slots on failure and never queue translation", async () => {
  const run = createReadQueue(),
    order = [];
  let release;
  const gate = new Promise((resolve) => (release = resolve));
  const one = (name) =>
    run(name, { action: "public" }, async () => {
      order.push(name);
      await gate;
      if (name === "me") throw Error("temporary");
    });
  const all = Promise.allSettled(
    ["ticker", "profiles", "browse", "me", "capabilities"].map(one),
  );
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(order, ["capabilities", "me"]);
  assert.equal(await run("interpret", {}, async () => "ok"), "ok");
  release();
  const results = await all;
  assert.equal(results.filter((r) => r.status === "rejected").length, 1);
  assert.equal(order.length, 5);
});
