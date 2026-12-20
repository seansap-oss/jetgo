import { check } from "../storage/sqlite.mjs";

// Only merchant-approved public wording crosses the provider boundary.
// A private gateway can implement this contract with any approved translation engine.
const glossary = new Map([
  ["生煎包", ["Pan-fried buns", "Жареные булочки", "Gebratene Teigtaschen"]],
  ["豆浆", ["Soy milk", "Соевое молоко", "Sojamilch"]],
  ["小笼包", ["Soup dumplings", "Суповые пельмени", "Suppenklößchen"]],
  ["早餐套餐", ["Breakfast set", "Комплексный завтрак", "Frühstücksmenü"]],
  ["牛肉面", ["Beef noodles", "Лапша с говядиной", "Nudeln mit Rindfleisch"]],
  ["双人早餐", ["Breakfast for two", "Завтрак на двоих", "Frühstück für zwei"]],
]);
const targets = ["en", "ru", "de"];
export function translator({ endpoint, secret, request = fetch } = {}) {
  return async (source) => {
    check(
      typeof source === "string" && source.trim() && source.length <= 80,
      "Enter a Chinese offer title",
    );
    const title = source.trim();
    if (glossary.has(title))
      return {
        provider: "glossary",
        copy: Object.fromEntries(
          targets.map((lang, i) => [lang, glossary.get(title)[i]]),
        ),
      };
    check(
      endpoint && secret,
      "No matching local phrase. Add translations manually or ask the reviewer.",
    );
    const url = new URL(endpoint);
    check(
      url.protocol === "https:" && !url.username && !url.password,
      "Invalid translation provider",
    );
    let result;
    try {
      const response = await request(url, {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(7000),
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + secret,
        },
        body: JSON.stringify({ source: "zh", targets, text: title }),
      });
      if (response.ok) result = await response.json();
    } catch {
      /* Provider errors may contain credentials. Return only a fixed message. */
    }
    check(
      targets.every(
        (lang) =>
          typeof result?.[lang] === "string" &&
          result[lang].trim() &&
          result[lang].length <= 80,
      ),
      "Translation unavailable. Enter wording manually.",
    );
    return {
      provider: "gateway",
      copy: Object.fromEntries(
        targets.map((lang) => [lang, result[lang].trim()]),
      ),
    };
  };
}
