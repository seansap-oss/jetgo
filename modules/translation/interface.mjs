import labels from "./interface.json" with { type: "json" };
import { inputLanguages } from "./inputs.mjs";
import { check } from "../storage/sqlite.mjs";
// No client-supplied prompts, model selection, user text, or per-user billing.
export function interfaceTranslator(agent) {
  const cache = new Map();
  const languages = new Map(inputLanguages);
  return async ({ lang, ids }) => {
    check(
      languages.has(lang) &&
        !["auto", "en"].includes(lang) &&
        Array.isArray(ids) &&
        ids.length > 0 &&
        ids.length <= 32,
    );
    check(
      ids.every((id) => Number.isInteger(id) && id >= 0 && id < labels.length),
    );
    const keys = ids.map((i) => lang + ":" + i);
    const missing = ids.filter((_, i) => !cache.has(keys[i]));
    if (missing.length) {
      const text = JSON.stringify(missing.map((id) => labels[id]));
      check(text.length <= 1600);
      const raw = await agent.run({ id: "jetgo-interface" }, "interface", {
        text,
        lang,
        consent: true,
      });
      let values;
      try {
        values = JSON.parse(raw).labels;
      } catch {}
      check(
        Array.isArray(values) &&
          values.length === missing.length &&
          values.every(
            (s) =>
              typeof s === "string" &&
              s.trim() &&
              s.length <= 800 &&
              !/[<>]/.test(s),
          ),
      );
      missing.forEach((id, i) => cache.set(lang + ":" + id, values[i]));
    }
    return keys.map((k) => cache.get(k));
  };
}
