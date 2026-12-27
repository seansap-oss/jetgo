import { regionalNames } from "./regions.mjs";
import airports from "./airports.json" with { type: "json" };
import { places, guideFor, cityPoint } from "./markets.mjs";
import { asiaCities } from "./asia.mjs";
import { distance, validPoint } from "./atlas.mjs";

const ports = Object.entries(airports)
  .map(([code, [town, name, country, ...point]]) => ({
    code,
    town,
    name,
    country,
    point,
  }))
  .filter(
    (a) =>
      ["CN", "JP", "TH", "VN", "KH", "LA"].includes(a.country) &&
      validPoint(a.point) &&
      !["PNH", "REP"].includes(a.code),
  );
const byCode = Object.fromEntries(ports.map((a) => [a.code, a]));
const links = {
  PEK: "Beijing",
  PKX: "Beijing",
  PVG: "Shanghai",
  SHA: "Shanghai",
  XIY: "Xi’an",
  CAN: "Guangzhou",
  BKK: "Bangkok",
  DMK: "Bangkok",
  HND: "Tokyo",
  NRT: "Tokyo",
  KIX: "Osaka",
  ITM: "Osaka",
  CTS: "Sapporo",
  KTI: "Phnom Penh",
  SAI: "Siem Reap",
  HAN: "Hanoi",
  SGN: "Ho Chi Minh City",
  DAD: "Da Nang",
  HKT: "Phuket",
  CNX: "Chiang Mai",
  KBV: "Krabi",
  LPQ: "Luang Prabang",
  VTE: "Vientiane",
};
const iso = (city) => guideFor(city)?.code || "CN";
function closest(rows, point) {
  let km = Infinity,
    match;
  for (const row of rows) {
    const d = distance(point, row.point);
    if (d !== null && d < km) {
      km = d;
      match = row;
    }
  }
  return { km, match };
}
export function locate(point, accuracy = 0) {
  if (!validPoint(point) || !Number.isFinite(accuracy) || accuracy > 1500)
    return null;
  const airport = closest(ports, point);
  if (airport.km <= 5) {
    const a = airport.match;
    const cities = places.filter(
      (p) => iso(p.city) === a.country && p.id === p.city,
    );
    const place =
      cities.find((p) => p.id === links[a.code]) ||
      cities.find((p) => p.id === a.town && distance(p.point, point) < 90) ||
      closest(cities, point).match;
    if (place) return { id: place.id, code: a.code };
  }
  const district = closest(
    places.filter((p) => p.id !== p.city),
    point,
  );
  if (district.km <= 2) return { id: district.match.id };
  const city = closest(
    places.filter((p) => p.id === p.city),
    point,
  );
  return city.km <= 40 ? { id: city.match.id } : null;
}
export function gateways(city, selected, all = false) {
  const point = cityPoint(city),
    country = iso(city);
  const preferred = [
    selected,
    ...(asiaCities[city]?.airport.match(/\b[A-Z]{3}\b/g) || []),
    ...Object.keys(links).filter((k) => links[k] === city),
  ];
  const sorted = ports
    .filter((a) => a.country === country)
    .map((a) => ({ ...a, km: distance(a.point, point) }))
    .sort((a, b) => a.km - b.km);
  return [
    ...new Set([
      ...preferred.filter((k) => byCode[k]?.country === country),
      ...sorted.map((a) => a.code),
    ]),
  ]
    .slice(0, all ? sorted.length : 4)
    .map((k) => sorted.find((a) => a.code === k));
}
export function matchedAirport(query, id) {
  const port = byCode[query.trim().toUpperCase()];
  return port && locate(port.point)?.id === id ? port.code : "";
}
const representative = new Map();
for (const p of places) {
  const k = p.country + "/" + p.region;
  if (
    !representative.has(k) ||
    asiaCities[p.city]?.highlights?.length ||
    p.city === p.region
  )
    representative.set(k, p.id);
}
const sightsById = new Map(
  [...representative.values()].map((id) => [
    id,
    regionalNames(places.find((p) => p.id === id).city).join(" "),
  ]),
);
const norm = (s) =>
  s
    .normalize("NFD")
    .replace(/[đĐ]/g, "d")
    .replace(/[\u0300-\u036f’']/g, "")
    .toLowerCase()
    .trim();
export function matchingSight(city, term) {
  const q = norm(term);
  return q.length >= 2
    ? regionalNames(city).find((name) => norm(name).includes(q))
    : "";
}
export function searchPlaces(country, region, term) {
  const q = norm(term);
  const code = byCode[q.toUpperCase()];
  const airport = code && locate(code.point)?.id;
  return places
    .filter(
      (p) =>
        (!country || p.country === country) &&
        (!region || p.region === region) &&
        (!q ||
          airport === p.id ||
          norm(
            [
              p.label,
              p.region,
              p.country,
              asiaCities[p.city]?.airport,
              sightsById.get(p.id),
            ].join(" "),
          ).includes(q)),
    )
    .sort(
      (a, b) =>
        Number(b.id === airport) - Number(a.id === airport) ||
        Number(norm(b.label).startsWith(q)) -
          Number(norm(a.label).startsWith(q)) ||
        a.label.localeCompare(b.label),
    );
}
