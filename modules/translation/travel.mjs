import { core, greetings } from "./core.mjs";
import { normalize, sources } from "./cards.mjs";
export function everyday(source, target, reference, text) {
  const from = sources.find((row) => row[0] === source);
  const card = from
    ?.slice(2, 5)
    .findIndex((s) => normalize(s) === normalize(text));
  if (card >= 0 && source !== "zh" && target !== "zh") {
    const word = (code) => sources.find((row) => row[0] === code)?.[card + 2];
    if (word(target) && (!reference || word(reference)))
      return {
        translation: word(target),
        reference: word(reference) || "",
        pinyin: "",
        offline: true,
      };
  }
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
export function speechLocale(code) {
  const id = code.replaceAll("_", "-");
  const override = {
    tl: "fil-PH",
    zh: "zh-CN",
    yue: "yue-HK",
    vi: "vi-VN",
    it: "it-IT",
    th: "th-TH",
    ja: "ja-JP",
    no: "nb-NO",
    pt: "pt-BR",
    en: "en-US",
    es: "es-ES",
  };
  if (override[id]) return override[id];
  try {
    const locale = new Intl.Locale(id).maximize();
    return locale.language + (locale.region ? "-" + locale.region : "");
  } catch {
    return id;
  }
}
export function matchingVoices(voices, language) {
  const key = language.toLowerCase().replaceAll("_", "-");
  const locale = speechLocale(language).toLowerCase();
  const norm = (v) =>
    ({ tl: "fil", cmn: "zh", iw: "he", in: "id", nb: "no" })[baseLanguage(v)] ||
    baseLanguage(v);
  function score(v) {
    const id = v.lang.toLowerCase().replaceAll("_", "-"),
      name = v.name || "";
    return (
      (/natural|neural|premium|enhanced|wavenet|studio/i.test(name) ? 100 : 0) +
      (/google/i.test(name) ? 30 : 0) +
      (id === locale ? 25 : id === key ? 15 : 0) +
      (v.default ? 2 : 0) -
      (/espeak|compact|sapi5|legacy|diphone/i.test(name) ? 100 : 0)
    );
  }
  return voices
    .filter(
      (v) =>
        v.lang &&
        norm(v.lang) === norm(language) &&
        !(
          norm(language) === "zh" &&
          /zh[-_](hk|yue)|cantonese/i.test(v.lang + " " + v.name)
        ),
    )
    .sort((a, b) => score(b) - score(a));
}
export function pickVoice(voices, language, preferred) {
  const all = matchingVoices(voices, language);
  return (
    (preferred && all.find((v) => v.voiceURI === preferred)) || all[0] || null
  );
}
export function spokenText(text, code) {
  return baseLanguage(code) === "th"
    ? text.replace(/ครับ\s*\/\s*ค่ะ?/g, "ครับ").replace(/ครับ\s*\/\s*คะ/g, "ครับ")
    : text;
}
