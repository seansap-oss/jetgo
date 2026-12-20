import { inputLanguages } from "../../modules/translation/inputs.mjs";
export { areaLabels as areas } from "../../modules/journey/china.mjs";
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
export async function api(name, body = {}) {
  const response = await fetch("/api/" + name, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Lantern": "1" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}
