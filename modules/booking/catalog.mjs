import airports from "../journey/airports.json" with { type: "json" };
export { airports };
export const currencies = [
  "INR",
  "USD",
  "CNY",
  "GBP",
  "EUR",
  "AUD",
  "AED",
  "SGD",
  "THB",
  "JPY",
  "VND",
  "KHR",
  "LAK",
  "CAD",
];
export const cabins = ["economy", "premium_economy", "business", "first"];
export const products = [
  "Flights",
  "Hotels",
  "Trains",
  "Buses",
  "Transfers",
  "Activities",
  "eSIM",
];
export const stations = {
  NDLS: "New Delhi",
  DLI: "Old Delhi",
  NZM: "Hazrat Nizamuddin",
  ANVT: "Anand Vihar Terminal",
  JP: "Jaipur",
  AGC: "Agra Cantt",
  MTJ: "Mathura",
  BSB: "Varanasi",
  PRYJ: "Prayagraj",
  LKO: "Lucknow",
  CNB: "Kanpur Central",
  GKP: "Gorakhpur",
  BPL: "Bhopal",
  INDB: "Indore",
  VGLJ: "Jhansi",
  JU: "Jodhpur",
  UDZ: "Udaipur",
  AII: "Ajmer",
  KOTA: "Kota",
  PNBE: "Patna",
  GAYA: "Gaya",
  RNC: "Ranchi",
  HWH: "Howrah",
  SDAH: "Sealdah",
  KOAA: "Kolkata",
  NJP: "New Jalpaiguri",
  GHY: "Guwahati",
  KYQ: "Kamakhya",
  SCL: "Silchar",
  JRBM: "Jiribam",
  DBRG: "Dibrugarh",
  DMR: "Dharmanagar",
  AGTL: "Agartala",
  DIM: "Dimapur",
  BBS: "Bhubaneswar",
  PURI: "Puri",
  VSKP: "Visakhapatnam",
  BZA: "Vijayawada",
  SC: "Secunderabad",
  HYB: "Hyderabad",
  MAS: "Chennai Central",
  MS: "Chennai Egmore",
  SBC: "KSR Bengaluru",
  YPR: "Yesvantpur",
  MYS: "Mysuru",
  CBE: "Coimbatore",
  MDU: "Madurai",
  ERS: "Ernakulam",
  TVC: "Thiruvananthapuram",
  CLT: "Kozhikode",
  MAQ: "Mangaluru",
  MAO: "Madgaon",
  VSG: "Vasco da Gama",
  CSMT: "Mumbai CSMT",
  MMCT: "Mumbai Central",
  LTT: "Lokmanya Tilak",
  BDTS: "Bandra Terminus",
  PUNE: "Pune",
  NGP: "Nagpur",
  ST: "Surat",
  ADI: "Ahmedabad",
  BRC: "Vadodara",
  CDG: "Chandigarh",
  ASR: "Amritsar",
  JAT: "Jammu Tawi",
  SVDK: "Katra",
  DDN: "Dehradun",
  HW: "Haridwar",
};
export const dayAfter = (date, n = 1) =>
  new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);
export const summary = (q) => {
  const route =
    q.product === "Flights"
      ? q.legs.map((l) => l.from + " → " + l.to + " · " + l.date).join(" / ")
      : [q.from, q.to].filter(Boolean).join(" → ") + " · " + q.date;
  return (
    route +
    (q.end ? " – " + q.end : "") +
    " · " +
    q.adults +
    " adult" +
    (q.adults === 1 ? "" : "s") +
    (q.rooms ? " · " + q.rooms + " room(s)" : "") +
    (q.cabin ? " · " + q.cabin.replace("_", " ") : "") +
    " · " +
    q.currency
  );
};
