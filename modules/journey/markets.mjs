import {
  asiaCities,
  asiaCityNames,
  asiaGuides,
  getCountryForCity,
} from "./asia.mjs";
import {
  cityNames as mainland,
  areaLabels as original,
  info,
  cityOf,
} from "./china.mjs";
import { centers } from "./centers.mjs";
export const countries = [
  "China",
  "Thailand",
  "Japan",
  "Vietnam",
  "Laos",
  "Cambodia",
];
export const cityNames = [...mainland, ...asiaCityNames];
export const areaLabels = {
  ...original,
  ...Object.fromEntries(
    asiaCityNames.map((k) => [
      k,
      k === asiaCities[k].zh ? k : k + " · " + asiaCities[k].zh,
    ]),
  ),
};
export const guideFor = (city) => asiaGuides[getCountryForCity(city)];
export const cityPoint = (id) =>
  ({
    jingan: [31.224, 121.446],
    huangpu: [31.23, 121.475],
    pudong: [31.239, 121.5],
  })[id] ||
  centers[id] ||
  asiaCities[id]?.point;
function regionName(value) {
  return (
    {
      "Thừa Thiên Huế Province": "Huế",
      Xiagnabouli: "Xayaboury",
      Loungnamtha: "Luang Namtha",
      "Ranong province": "Ranong",
      "Ŏtâr Méanchey": "Oddar Meanchey",
    }[value] || value
  );
}
export const places = Object.entries(areaLabels).map(([id, label]) => {
  const city = cityOf(id),
    country = getCountryForCity(city);
  return {
    id,
    label,
    city,
    country,
    region: regionName((info[city] || asiaCities[city]).region),
    point: cityPoint(id),
  };
});
