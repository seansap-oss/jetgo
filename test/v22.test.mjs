import test from "node:test";
import assert from "node:assert/strict";
import { inputLanguages } from "../modules/translation/inputs.mjs";
import {
  pickVoice,
  speechLocale,
  everyday,
  spokenText,
} from "../modules/translation/travel.mjs";
import { taskFor } from "../modules/translation/review.mjs";
import { greetings } from "../modules/translation/core.mjs";
import { aiAgent } from "../modules/jetgo/agent.mjs";
import { openDatabase } from "../modules/storage/sqlite.mjs";
import { body } from "../modules/security/schema.mjs";
test("Every ordered language pair has an offline greeting and online translation prompt", () => {
  let count = 0;
  for (const [lang] of inputLanguages) {
    if (lang === "auto") continue;
    const locale = speechLocale(lang);
    const voices = [
      { lang: locale, name: "eSpeak", voiceURI: "basic" },
      { lang: locale, name: "Natural", voiceURI: "natural" },
    ];
    assert.equal(pickVoice(voices, lang)?.voiceURI, "natural", lang);
    assert.equal(pickVoice(voices, lang, "basic")?.voiceURI, "basic", lang);
    for (const [target] of inputLanguages) {
      if (target === "auto" || target === lang) continue;
      assert.ok(
        taskFor("interpret", { lang, target, reference: "en" }).includes(
          "into",
        ),
      );
      assert.equal(
        everyday(lang, target, "en", greetings[lang])?.translation,
        greetings[target],
      );
      count++;
    }
  }
  assert.equal(count, 12882);
  assert.equal(spokenText("สวัสดีครับ / ค่ะ", "th"), "สวัสดีครับ");
  assert.equal(spokenText("ไม่เผ็ดนะครับ / คะ", "th"), "ไม่เผ็ดนะครับ");
  assert.equal(pickVoice([{ lang: "zh-HK" }], "zh"), null);
  assert.throws(() =>
    taskFor("interpret", { lang: "fr", target: "auto", reference: "en" }),
  );
});
test("AI voice requires permission, an eligible membership and bounded audio", async () => {
  const db = openDatabase();
  let calls = 0;
  const agent = aiAgent(
    db,
    { GEMINI_API_KEY: "example" },
    undefined,
    async (url, init) => {
      calls++;
      assert.match(url, /tts-preview:generateContent/);
      assert.deepEqual(
        JSON.parse(init.body).generationConfig.responseModalities,
        ["AUDIO"],
      );
      return Response.json({
        candidates: [
          {
            content: {
              parts: [
                {
                  inlineData: {
                    data: "AAABAA==",
                    mimeType: "audio/L16;codec=pcm;rate=24000",
                  },
                },
              ],
            },
          },
        ],
        usageMetadata: { promptTokenCount: 10, totalTokenCount: 30 },
      });
    },
  );
  const staff = { id: "staff", role: "reviewer" };
  const d = body("speech", {
    lang: "th",
    text: "ขอบคุณ",
    premium: true,
    consent: true,
  });
  for (const bad of [
    { lang: "bad" },
    { premium: false },
    { consent: false },
    { text: "a".repeat(241) },
  ])
    await assert.rejects(agent.run(staff, "speech", { ...d, ...bad }));
  await assert.rejects(
    agent.run({ id: "anon", role: "traveler" }, "speech", d),
  );
  assert.equal(calls, 0);
  assert.equal((await agent.run(staff, "speech", d)).pcm, "AAABAA==");
  assert.equal(calls, 1);
  db.close();
});

import clips from "../web/src/neural.json" with { type: "json" };
import files from "../web/src/voices.json" with { type: "json" };
import { asiaGuides } from "../modules/journey/asia.mjs";
test("Neural clips map to actual phrases, including every Thai and Vietnamese quiz card", () => {
  const entries = Object.values(files);
  for (const clip of clips) assert.ok(entries.includes(clip));
  for (const name of ["Thailand", "Vietnam"])
    for (const p of asiaGuides[name].phrases)
      assert.ok(
        clips.includes(
          files[asiaGuides[name].langCode.slice(0, 2) + ":" + p.local],
        ),
        p.local,
      );
  assert.ok(clips.includes(files["it:Grazie"]));
});
