import test from "node:test";
import assert from "node:assert/strict";
import { inputLanguages } from "../modules/translation/inputs.mjs";
import { taskFor, readTranslation } from "../modules/translation/review.mjs";
import { reviewWarnings } from "../modules/translation/warnings.mjs";
import { openDatabase } from "../modules/storage/sqlite.mjs";
import { aiAgent } from "../modules/jetgo/agent.mjs";
test("Each listed language supports translation, reference and applicable reverse paths", () => {
  assert.equal(
    new Set(inputLanguages.map((x) => x[0])).size,
    inputLanguages.length,
  );
  for (const [lang] of inputLanguages) {
    assert.ok(taskFor("interpret", { lang, target: "zh", reference: "en" }));
    if (lang !== "auto") {
      assert.ok(
        taskFor("interpret", { lang: "zh", target: lang, reference: lang }),
      );
      assert.ok(taskFor("meaning", { source: "zh", reference: lang }));
    }
  }
  assert.throws(() =>
    taskFor("interpret", { lang: "bogus", target: "zh", reference: "" }),
  );
  assert.throws(() => taskFor("meaning", { source: "zh", reference: "auto" }));
});
test("Number review covers multiple numeral scripts, negatives and currencies", () => {
  assert.ok(reviewWarnings("USD ५", "50美元", "USD 5")[0].includes("Numbers"));
  assert.equal(reviewWarnings("٥", "5", "५").length, 0);
  assert.ok(reviewWarnings("no milk", "不要牛奶", "").length);
  assert.throws(() =>
    readTranslation('{"translation":"好"}', { reference: "en" }),
  );
});
test("Check meaning omits the original, image consent is required, and both model adapters parse structured output", async () => {
  const db = openDatabase(),
    packets = [];
  const text = JSON.stringify({ translation: "你好", reference: "Hello" });
  const agent = aiAgent(
    db,
    { GROQ_API_KEY: "demo", GEMINI_API_KEY: "example" },
    undefined,
    async (url, init) => {
      const body = JSON.parse(init.body);
      packets.push(body);
      return Response.json({
        choices: [{ message: { content: text } }],
        candidates: [{ content: { parts: [{ text }] } }],
      });
    },
  );
  const u = { id: "staff", role: "reviewer" };
  for (const premium of [false, true]) {
    const result = await agent.run(u, "interpret", {
      premium,
      consent: true,
      text: "नमस्ते",
      lang: "hi",
      target: "zh",
      reference: "en",
    });
    assert.equal(result.translation, "你好");
    assert.match(result.pinyin, /nǐ hǎo/);
  }
  const scan = {
    premium: true,
    text: "Read",
    image: Buffer.from(
      "ffd8ffc0000b080001000101011100ffda0008010100003f0000ffd9",
      "hex",
    ).toString("base64"),
  };
  await assert.rejects(agent.run(u, "scan", scan));
  await agent.run(u, "scan", { ...scan, consent: true });
  assert.equal(packets.at(-1).contents[0].parts[1].inlineData.data, scan.image);
  await agent.run(u, "meaning", {
    consent: true,
    text: "你好",
    source: "zh",
    reference: "en",
    original: "secret",
    image: "secret",
  });
  assert.ok(!JSON.stringify(packets.at(-1)).includes("secret"));
  db.close();
});
