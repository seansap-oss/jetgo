import { guideFor } from "../journey/markets.mjs";
import { info } from "../journey/china.mjs";
import { check } from "../storage/sqlite.mjs";
import {
  airports,
  stations,
  products,
  currencies,
  cabins,
  dayAfter,
} from "./catalog.mjs";
function place(s) {
  check(
    typeof s === "string" &&
      /^[\p{L}\p{M}\p{N} .’'(),–-]{2,72}$/u.test(s.trim()) &&
      /\p{L}/u.test(s),
    "Enter a city or station.",
  );
  return s.trim();
}
function airport(s) {
  check(
    typeof s === "string" && Object.hasOwn(airports, s),
    "Choose an airport from the list.",
  );
  return s;
}
export function validate(raw, now = Date.now()) {
  const earliest = new Date(now - 12 * 3600000).toISOString().slice(0, 10);
  function date(s, min = earliest) {
    check(
      typeof s === "string" &&
        /^\d{4}-\d\d-\d\d$/.test(s) &&
        Number.isFinite(Date.parse(s)) &&
        dayAfter(s, 0) === s &&
        s >= min &&
        s <= dayAfter(earliest, 730),
      "Check travel dates and their order.",
    );
    return s;
  }
  const { product, currency, adults } = raw || {};
  check(
    products.includes(product) &&
      currencies.includes(currency) &&
      Number.isInteger(adults) &&
      adults >= 1 &&
      adults <= 9,
    "Check travelers and currency.",
  );
  const q = { product, currency, adults };
  if (product === "Flights") {
    check(
      cabins.includes(raw.cabin) &&
        Array.isArray(raw.legs) &&
        raw.legs.length >= 1 &&
        raw.legs.length <= 4,
      "Choose a cabin and up to four flights.",
    );
    q.cabin = raw.cabin;
    let min = earliest;
    q.legs = raw.legs.map((l) => {
      const from = airport(l?.from),
        to = airport(l.to);
      check(from !== to, "Choose different airports.");
      min = date(l.date, min);
      return { from, to, date: min };
    });
    if (raw.end) {
      check(q.legs.length === 1, "Use the last leg for your return.");
      q.end = date(raw.end, min);
    }
  } else {
    q.date = date(raw.date);
    q.to = place(raw.to);
    if (["Buses", "Transfers", "Trains"].includes(product)) {
      q.from = place(raw.from);
      check(
        q.from.toLowerCase() !== q.to.toLowerCase(),
        "Choose different places.",
      );
    }
    if (product === "Hotels") {
      q.end = date(raw.end, dayAfter(q.date));
      check(
        Number.isInteger(raw.rooms) && raw.rooms >= 1 && raw.rooms <= adults,
        "Choose at least one adult per room.",
      );
      q.rooms = raw.rooms;
      if (raw.near) q.near = airport(raw.near);
    }
  }
  return q;
}
export const partners = {
  Flights: ["Trip.com", "TRIP_FLIGHTS_URL", "www.trip.com", "trip.com"],
  Hotels: [
    "Booking.com",
    "BOOKING_HOTELS_URL",
    "www.booking.com",
    "booking.com",
  ],
  Trains: ["12Go", "TWELVEGO_TRAINS_URL", "12go.asia", "12go.com"],
  Buses: ["12Go", "TWELVEGO_BUSES_URL", "12go.asia", "12go.com"],
  Transfers: ["12Go", "TWELVEGO_TRANSFERS_URL", "12go.asia", "12go.com"],
  Activities: ["GetYourGuide", "GYG_ACTIVITIES_URL", "www.getyourguide.com"],
  eSIM: ["Airalo", "AIRALO_ESIM_URL", "www.airalo.com"],
};
export function affiliate(product, env) {
  const [name, key, ...hosts] = partners[product];
  try {
    const url = new URL(env[key]);
    if (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      hosts.includes(url.hostname)
    )
      return {
        name,
        url: url.href,
        affiliate: true,
        note: "Referral link · Enter your details on the provider’s site.",
      };
  } catch {}
}
const cityAliases = {
  NDLS: "Delhi",
  DLI: "Delhi",
  NZM: "Delhi",
  AGC: "Agra",
  HWH: "Kolkata",
  SDAH: "Kolkata",
  SBC: "Bangalore",
  MAS: "Chennai",
  CSMT: "Mumbai",
  MMCT: "Mumbai",
  BDTS: "Mumbai",
  MAO: "Goa",
  ERS: "Kochi",
  VGLJ: "Jhansi",
};
function slug(s, rail) {
  const city =
    rail && Object.hasOwn(stations, s) ? cityAliases[s] || stations[s] : s;
  return city
    .toLowerCase()
    .replace(/^new delhi$/, "delhi")
    .replace(/^bengaluru$/, "bangalore")
    .replaceAll(" ", "-");
}
export function links(q, env = {}) {
  const out = [];
  function add(name, url, note) {
    out.push({ name, url, note, affiliate: false });
  }
  const p = q.product,
    aff = affiliate(p, env);
  if (aff) out.push(aff);
  switch (p) {
    case "Flights": {
      const legs = q.legs
        .map((l) => l.from + "-" + l.to + "/" + l.date)
        .join("/");
      add(
        "KAYAK",
        "https://www.kayak.com/flights/" +
          legs +
          (q.end ? "/" + q.end : "") +
          "/" +
          q.adults +
          "adults",
        "Check your route, dates, cabin and currency.",
      );
      add(
        "Trip.com",
        "https://www.trip.com/flights/",
        "Enter your itinerary to compare fares.",
      );
      break;
    }
    case "Hotels":
      add(
        "Booking.com",
        "https://www.booking.com/searchresults.html?" +
          new URLSearchParams({
            ss: q.to,
            checkin: q.date,
            checkout: q.end,
            group_adults: q.adults,
            no_rooms: q.rooms,
            group_children: 0,
            selected_currency: q.currency,
          }),
        "Check dates, room types and taxes.",
      );
      add(
        "Trip.com",
        "https://www.trip.com/hotels/",
        "Enter your city and dates.",
      );
      break;
    case "Trains":
    case "Buses":
    case "Transfers": {
      const rail = p === "Trains",
        mode = rail ? "train" : p === "Buses" ? "bus" : "taxi",
        a = slug(q.from, rail),
        b = slug(q.to, rail);
      const guide = guideFor(q.to) || guideFor(q.from);
      if (rail && guide)
        add(
          guide.railLabel,
          guide.railUrl,
          "Check local services and schedules.",
        );
      const chinese = [q.from, q.to].some(
        (v) =>
          Object.hasOwn(info, v) ||
          /[\u4e00-\u9fff]/.test(v) ||
          ["Hong Kong", "Macau", "Mohan"].includes(v),
      );
      if (chinese && !rail) {
        const point = Object.hasOwn(info, q.from) ? info[q.from].zh : q.from;
        add(
          "AMap",
          "https://uri.amap.com/search?" +
            new URLSearchParams({
              keyword:
                point + (p === "Buses" ? " 汽车客运站" : " 出租车候车点"),
              src: "jetgo",
            }),
          "Find departure points in China. Confirm pickup, routes and price with the operator.",
        );
      }
      if (rail && (!guide || chinese) && !Object.hasOwn(stations, q.from))
        add(
          "China Railway 12306",
          "https://www.12306.cn/en/index.html",
          "Mainland China · Enter your stations and dates on the official site.",
        );
      if (rail && (!guide || chinese) && !Object.hasOwn(stations, q.from))
        add(
          "Trip.com trains",
          "https://www.trip.com/trains/china/",
          "Check China routes and station names.",
        );
      if (rail && !chinese && !guide)
        add(
          "IRCTC",
          "https://www.irctc.co.in/nget/train-search",
          "India · Enter station codes and date on IRCTC.",
        );
      if (p === "Transfers")
        add(
          "Trip.com transfers",
          "https://www.trip.com/airport-transfers/",
          "Select an airport and pickup point.",
        );
      if (p === "Buses" && !chinese && !guide)
        add(
          "redBus",
          "https://www.redbus.in/",
          "India · Enter route, date and pickup point.",
        );
      const route =
        a !== b &&
        [a, b].every(
          (x) =>
            /^[a-z]+(-[a-z]+)*$/.test(x) &&
            (!rail ||
              x.length > 4 ||
              x === "goa" ||
              x === "agra" ||
              x === "pune"),
        );
      add(
        "12Go",
        "https://12go.asia/en/" +
          (route ? mode + "/" + a + "/" + b + "?date=" + q.date : ""),
        route
          ? "City search · Verify exact stops, passengers and date."
          : "Enter your route and date where supported.",
      );
      break;
    }
    case "Activities":
      add(
        "Klook",
        "https://www.klook.com/en-US/search/result/?" +
          new URLSearchParams({ query: q.to }),
        "Verify date, admission rules and tickets.",
      );
      add(
        "GetYourGuide",
        "https://www.getyourguide.com/s/?" + new URLSearchParams({ q: q.to }),
        "Choose a date and check entry conditions.",
      );
      break;
    case "eSIM":
      add(
        "Airalo",
        "https://www.airalo.com/" +
          ([
            "india",
            "china",
            "thailand",
            "vietnam",
            "japan",
            "cambodia",
            "laos",
          ].includes(q.to.toLowerCase())
            ? q.to.toLowerCase() + "-esim"
            : ""),
        "Confirm country, device compatibility and validity.",
      );
      break;
  }
  return out;
}
