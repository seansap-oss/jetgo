import test from "node:test";
import assert from "node:assert/strict";
import { translator } from "../modules/translation/draft.mjs";

test("local breakfast glossary works with no provider or network", async () => {
  const draft = translator();
  assert.equal((await draft("豆浆")).copy.de, "Sojamilch");
  await assert.rejects(draft("其他"), /manually/);
});
test("provider gets only the title and languages, extra fields cannot change commercial terms", async () => {
  const draft = translator({
    endpoint: "https://example.invalid",
    secret: "fixture",
    request: async (url, opts) => {
      assert.deepEqual(JSON.parse(opts.body), {
        source: "zh",
        targets: ["en", "ru", "de"],
        text: "咖啡",
      });
      return {
        ok: true,
        json: async () => ({
          en: "Coffee",
          ru: "Кофе",
          de: "Kaffee",
          discount: 99,
        }),
      };
    },
  });
  assert.deepEqual((await draft("咖啡")).copy, {
    en: "Coffee",
    ru: "Кофе",
    de: "Kaffee",
  });
});
test("provider failure and incomplete translations never auto-publish", async () => {
  const draft = translator({
    endpoint: "https://example.invalid",
    secret: "fixture",
    request: async () => ({ ok: true, json: async () => ({ en: "test" }) }),
  });
  await assert.rejects(draft("咖啡"), /unavailable/);
});
