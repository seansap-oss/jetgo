import { inputLanguages } from "../../modules/translation/inputs.mjs";
import { areaLabels } from "../../modules/journey/china.mjs";
import { asiaCities } from "../../modules/journey/asia.mjs";
export const areas = {
  ...Object.fromEntries(
    Object.entries(asiaCities).map(([k, v]) => [k, k + " · " + v.zh]),
  ),
  ...areaLabels,
};
export const languages = {
  ...Object.fromEntries(inputLanguages.filter(([id]) => id !== "auto")),
  en: "English",
  ru: "Русский",
  de: "Deutsch",
  zh: "中文",
};
export const types = {
  breakfast: "Breakfast",
  restaurant: "Food",
  hotel: "Stays",
  shopping: "Shopping",
  wellness: "Wellness",
  cinema: "Cinema",
  gaming: "Gaming",
  attraction: "Attractions",
  walk: "Walking routes",
  bar: "Bars",
};
export const time = (ms) =>
  new Date(ms).toLocaleString("en-GB", {
    timeZone: "Asia/Shanghai",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
export { api } from "./session.js";
