import { inputLanguages } from "../translation/inputs.mjs";
import { areaLabels, places } from "../journey/markets.mjs";
import { check } from "../storage/sqlite.mjs";

export const plans = Object.freeze({
  free: 0,
  basic: 10,
  plus: 500,
  premium: 5000,
  custom: 10000,
});
export const languages = inputLanguages
  .map((x) => x[0])
  .filter((x) => x !== "auto");
export const categories = [
  "breakfast",
  "restaurant",
  "hotel",
  "shopping",
  "wellness",
  "cinema",
  "gaming",
  "attraction",
  "walk",
  "bar",
];
export const areas = Object.keys(areaLabels);
export const hour = 3600_000;
const offsets = new Map(
  places.map((p) => [
    p.id,
    p.country === "Japan" ? 9 : p.country === "China" ? 8 : 7,
  ]),
);
export const localDay = (timestamp, area) =>
  Math.floor((timestamp + (offsets.get(area) ?? 8) * hour) / (24 * hour));
export const localHour = (timestamp, area) =>
  Math.floor(timestamp / hour + (offsets.get(area) ?? 8)) % 24;
export function subset(list, allowed, max = allowed.length) {
  check(
    Array.isArray(list) &&
      list.length > 0 &&
      list.length <= max &&
      new Set(list).size === list.length &&
      list.every((x) => allowed.includes(x)),
    "Invalid selection",
  );
  return list;
}

export function audienceBand(count) {
  if (count < 20) return null;
  const min = 10 ** (Math.floor(Math.log10(count)) - 1) * 10;
  const step = Math.max(20, min);
  const low = Math.floor(count / step) * step;
  return [low, low + step - 1];
}

// Offer terms stay numeric. Translations are reusable, reviewed templates.
// Arbitrary merchant copy is shown only as the original unless a reviewer supplies translations.
export function localize(offer, preferences) {
  const copy = JSON.parse(offer.copy);
  const variants = [...new Set([...preferences, "zh"])].filter((lang) =>
    Object.hasOwn(copy, lang),
  );
  const cost = offer.price * (100 - offer.discount) + 50;
  const amount = Math.floor(cost / 100) / 100;
  const versions = variants.map((lang) => ({
    lang,
    title: copy[lang],
    price: new Intl.NumberFormat(lang, {
      style: "currency",
      currency: "CNY",
    }).format(amount),
    benefit:
      ({ zh: "优惠", en: "Save", de: "Rabatt", ru: "Скидка" }[lang] || "−") +
      " " +
      offer.discount +
      "%",
  }));
  return {
    id: offer.id,
    venue: offer.venue,
    area: offer.area,
    category: offer.category,
    priceFen: offer.price,
    payableFen: Math.floor(cost / 100),
    discount: offer.discount,
    starts: offer.starts,
    ends: offer.ends,
    available: offer.remaining,
    video: offer.video,
    service: offer.service,
    versions,
    fallback: versions[0].lang !== preferences[0],
  };
}
