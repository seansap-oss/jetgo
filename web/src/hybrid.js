const ru = [
  "Кафе «Фонарь»",
  "Отель с двориком",
  "Ночная еда в хутунах",
  "Утренний рынок",
  "Парк воздушных змеев",
  "Танцы на набережной",
  "Бамбуковые пароварки",
  "Отель «Огни реки»",
  "Сычуаньская кухня",
  "Прогулка с фонарями",
  "Дворики Дали",
  "Лапша на рынке",
  "Утренняя чайная",
];
const names = [
  "lantern",
  "courtyard",
  "hutong",
  "morning",
  "park",
  "dance",
  "dumplings",
  "shstay",
  "cook",
  "lijiang",
  "dali",
  "xian",
  "gz",
];
export function hybrid(langs = ["en"]) {
  return langs.length > 1
    ? langs.slice(0, 3)
    : langs[0] === "en"
      ? ["en", "zh"]
      : [langs[0], "en"];
}
export function labelFor(p, langs) {
  const translations = { ...p.names, en: p.name, zh: p.zh };
  if (p.sample)
    translations.ru = ru[names.indexOf(p.id?.replace("example-", ""))];
  return (
    [
      ...new Set(
        hybrid(langs)
          .map((l) => translations[l])
          .filter(Boolean),
      ),
    ].join(" · ") || p.name
  );
}
