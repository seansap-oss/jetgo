import { core, greetings } from "./core.mjs";
import { normalize, sources } from "./cards.mjs";
export function everyday(source, target, reference, text) {
  const greeting = (code) =>
    greetings[code] && normalize(greetings[code]) === normalize(text);
  if (
    (source === "auto"
      ? Object.keys(greetings).some(greeting)
      : greeting(source)) &&
    greetings[target] &&
    (!reference || greetings[reference])
  )
    return {
      translation: greetings[target],
      reference: greetings[reference] || "",
      offline: true,
      pinyin: target === "zh" ? "Nǐ hǎo" : "",
    };
  const matches = (code) =>
    [
      core[code]?.["Thank you"],
      sources.find((row) => row[0] === code)?.[5],
    ].some((v) => v && normalize(v) === normalize(text));
  if (!(source === "auto" ? Object.keys(core).some(matches) : matches(source)))
    return null;
  const get = (code) => core[code]?.["Thank you"];
  if (!get(target) || (reference && !get(reference))) return null;
  return {
    translation: get(target),
    reference: get(reference) || "",
    offline: true,
    pinyin: target === "zh" ? "Xièxie" : "",
  };
}
export const baseLanguage = (code) =>
  code.toLowerCase().replaceAll("_", "-").split("-")[0];
export function pickVoice(voices, language) {
  const key = (v) => v.toLowerCase().replaceAll("_", "-");
  const norm = (v) =>
    ({ tl: "fil", cmn: "zh", iw: "he", in: "id", nb: "no" })[baseLanguage(v)] ||
    baseLanguage(v);
  return (
    voices.find((v) => key(v.lang) === key(language)) ||
    voices.find(
      (v) => norm(v.lang) === norm(language) && !/^zh[-_]HK/i.test(v.lang),
    ) ||
    null
  );
}
