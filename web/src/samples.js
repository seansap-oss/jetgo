import { highlights, market } from "../../modules/journey/local.mjs";
import { regionalNames, areaOf } from "../../modules/journey/regions.mjs";
import { asiaCities } from "../../modules/journey/asia.mjs";
import { places } from "../../modules/journey/atlas.mjs";
import { cities } from "../../modules/journey/plan.mjs";
import { hasHighlights } from "../../modules/journey/china.mjs";
const samples = [
  [
    "Xi’an",
    "hotel",
    "Beilin Courtyard Hotel",
    "碑林庭院酒店",
    "Beilin District",
    "A quiet courtyard stay near the City Wall.",
    "beilin",
    34.251,
    108.936,
    360,
  ],
  [
    "Xi’an",
    "hotel",
    "Yongning Yard Hotel",
    "永宁庭院酒店",
    "Lianhu District",
    "Elegant courtyard hotel with modern comfort.",
    "yard",
    34.265,
    108.932,
    480,
  ],
  [
    "Xi’an",
    "hotel",
    "Datang Garden Hotel",
    "大唐花园酒店",
    "Yanta District",
    "A peaceful retreat surrounded by gardens.",
    "datang",
    34.223,
    108.962,
    620,
  ],
  [
    "Shanghai",
    "cafe",
    "Lane Eight Coffee",
    "八巷咖啡",
    "268 Wuding Road · Jing’an",
    "A cozy neighborhood coffee bar on a tree-lined street. Stop by for seasonal brews and espresso.",
    "lane",
    31.2364,
    121.452,
  ],
  [
    "Shanghai",
    "hotel",
    "Garden Lane Stay",
    "花园里",
    "Jing’an District",
    "A quiet garden stay near central Shanghai.",
    "datang",
    31.223,
    121.446,
    520,
  ],
  [
    "Shanghai",
    "food",
    "Lane 28 Kitchen",
    "巷子厨房",
    "Jing’an District",
    "Shanghai-style pan-fried buns for breakfast.",
    "",
    31.224,
    121.449,
  ],
  [
    "Xi’an",
    "cafe",
    "South Gate Coffee",
    "南门咖啡",
    "Beilin District",
    "A small coffee bar near the south gate.",
    "lane",
    34.248,
    108.946,
  ],
].map(
  ([city, type, name, zh, address, description, img, lat, lng, price], i) => ({
    city,
    type,
    name,
    zh,
    address,
    description,
    price,
    photo: img ? "/" + img + ".webp" : null,
    point: [lat, lng],
    id: "demo-" + i,
    sample: true,
    hours: type === "hotel" ? "24-hour desk" : "08:00 – 18:00",
  }),
);
export function demo(city) {
  return samples.filter((x) => x.city === city);
}
export function guides(city) {
  const area = areaOf(city);
  const regional = new Map(highlights(city).map((v) => [v.name, v]));
  const local = new Set(
    hasHighlights(city)
      ? [...cities[city], ...Object.keys(places[city] || {})]
      : (asiaCities[city]?.highlights || []).map((h) => h.name),
  );
  return [...new Set([...local, ...regionalNames(city), ...regional.keys()])]
    .filter((name) => !name.endsWith("Airport"))
    .map((name) => ({
      city,
      name,
      id: "guide-" + city + "-" + name,
      type:
        name === "Shanghai Zoo"
          ? "zoo"
          : name === "Jinjiang Action Park"
            ? "park"
            : "sight",
      regional: !local.has(name),
      address: local.has(name) ? city : area.region + ", " + area.country,
      description: !local.has(name)
        ? "Regional sight · Check distance, opening hours and access before travel."
        : "Travel guide · Check access, hours and admission with the venue.",
      point: places[city]?.[name] || regional.get(name)?.point,
      photo: regional.get(name)?.photo,
      credit: regional.get(name)?.credit,
      author: regional.get(name)?.author,
      license: regional.get(name)?.license,
      terms: regional.get(name)?.terms,
      source: regional.get(name)?.source,
      ...(name === market
        ? {
            hours: "Saturday and Sunday · 09:00–18:00 Bangkok time",
            specialty: "Street food, vintage clothing, homewares and crafts",
            description:
              "For the full weekend market, try the morning. Individual stalls and specialist sections have different schedules. Check before leaving.",
            zh: "ตลาดนัดจตุจักร",
          }
        : {}),
      guide: true,
    }));
}
