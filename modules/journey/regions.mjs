import sights from "./sights.json" with { type: "json" };
import { places } from "./markets.mjs";
const areas = new Map(places.map((p) => [p.city, p]));
export const areaOf = (city) => areas.get(city);
export function regionalNames(city) {
  const p = areaOf(city);
  return sights[p?.country]?.[p?.region] || [];
}
