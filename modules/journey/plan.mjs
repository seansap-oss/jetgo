import { validRoutes } from "./atlas.mjs";
import { asiaCities } from "./asia.mjs";
import { directoryStops } from "./china.mjs";
// China dates are calendar keys, independent of the browser's time zone.
export const today = () =>
  new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
export const plus = (date, n) =>
  new Date(Date.parse(date + "T00:00Z") + n * 86400000)
    .toISOString()
    .slice(0, 10);
export const clock = (time) =>
  time.split(":").reduce((h, m) => 60 * h + Number(m), 0);
export const hhmm = (n) =>
  [Math.floor(n / 60), n % 60].map((v) => String(v).padStart(2, "0")).join(":");
export const fmt = (date) =>
  new Date(date + "T00:00Z").toLocaleDateString("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  });
export const cities = {
  ...directoryStops,
  ...Object.fromEntries(
    Object.entries(asiaCities).map(([id, c]) => [
      id,
      c.highlights.length
        ? c.highlights.map((h) => h.name)
        : ["City center", "Local market", "Local food", "Walk near your stay"],
    ]),
  ),
  Shanghai: [
    "The Bund",
    "Yu Garden",
    "Tianzifang",
    "Nanjing Road",
    "Jing’an Temple",
    "Xintiandi",
    "Shanghai Museum",
    "Fuxing Park",
  ],
  Beijing: [
    "Temple of Heaven",
    "Summer Palace",
    "Beihai Park",
    "Jingshan Park",
    "Wangfujing",
    "Mutianyu Great Wall",
  ],
  "Xi’an": [
    "Xi’an City Wall",
    "Giant Wild Goose Pagoda",
    "Terracotta Warriors",
    "Bell Tower",
  ],
  Chengdu: [
    "People’s Park",
    "Jinli Ancient Street",
    "Wenshu Monastery",
    "Kuanzhai Alley",
  ],
  Guangzhou: [
    "Shamian Island",
    "Canton Tower",
    "Yuexiu Park",
    "Chen Clan Ancestral Hall",
  ],
  Hangzhou: ["West Lake", "Lingyin Temple", "Hefang Street"],
  Shenzhen: [
    "Shenzhen Bay Park",
    "Dafen Oil Painting Village",
    "Lianhuashan Park",
  ],
  Chongqing: ["Hongya Cave", "Ciqikou", "Jiefangbei"],
  Guilin: ["Elephant Trunk Hill", "Reed Flute Cave", "Li River"],
  Suzhou: ["Humble Administrator’s Garden", "Pingjiang Road", "Tiger Hill"],
  Nanjing: ["Xuanwu Lake", "Confucius Temple", "Ming Xiaoling Mausoleum"],
  Kunming: ["Green Lake Park", "Yuantong Temple", "Western Hills"],
};
export const transfers = [
  "Metro / train",
  "Taxi or DiDi",
  "Airport bus",
  "Rental car",
  "Pre-booked pickup",
  "Train or metro",
  "Taxi",
  "Shared shuttle",
  "Private pickup",
];
export const defaults = (start = today()) => ({
  city: "Shanghai",
  start,
  end: plus(start, 2),
  arrival: "09:00",
  departure: "19:00",
  airport: "Shanghai Pudong International Airport",
  hotel: "",
  transfer: transfers[0],
  pace: "Balanced",
  back: "21:00",
  interests: ["Culture", "Food"],
  notes: {},
  edits: {},
  reminders: [],
  checklist: [],
});
export function validate(t) {
  const isDay = (d) =>
    typeof d === "string" &&
    /^20\d\d-\d\d-\d\d$/.test(d) &&
    Number.isFinite(Date.parse(d)) &&
    plus(d, 0) === d;
  const validTime = (v) =>
    typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
  if (
    !t ||
    !Object.hasOwn(cities, t.city) ||
    !isDay(t.start) ||
    !isDay(t.end) ||
    t.end < t.start ||
    t.end > plus(t.start, 30)
  )
    return "Choose 1 to 31 consecutive days.";
  if (
    ![t.arrival, t.departure, t.back].every(validTime) ||
    (t.start === t.end && t.arrival >= t.departure)
  )
    return "Check arrival and departure times.";
  const str = (x, n) => typeof x === "string" && x.length <= n;
  if (
    !str(t.airport, 100) ||
    !str(t.hotel, 120) ||
    !transfers.includes(t.transfer) ||
    !["Gentle", "Balanced", "Full"].includes(t.pace)
  )
    return "Check travel details.";
  if (
    !Array.isArray(t.interests) ||
    !t.interests.every((v) =>
      ["Culture", "Food", "Shopping", "Nature", "Nightlife"].includes(v),
    ) ||
    !Array.isArray(t.checklist) ||
    !t.checklist.every((n) => Number.isInteger(n) && n >= 0 && n < 6)
  )
    return "Check your preferences.";
  if (
    ![t.notes, t.edits].every(
      (obj) =>
        obj?.constructor === Object &&
        Object.entries(obj).every(
          ([key, v]) =>
            /^\d{4}-\d{2}-\d{2}(:[a-z]+)?$/.test(key) && str(v, 400),
        ),
    )
  )
    return "Check your daily notes.";
  if (
    !Array.isArray(t.reminders) ||
    t.reminders.length > 60 ||
    !t.reminders.every(
      (r) =>
        isDay(r.date) &&
        validTime(r.time) &&
        str(r.label, 120) &&
        r.label.trim(),
    )
  )
    return "Check reminder dates and descriptions.";
  if (
    t.onward &&
    (!Object.hasOwn(cities, t.onward) ||
      typeof t.onward !== "string" ||
      asiaCities[t.onward]?.country !== asiaCities[t.city]?.country ||
      t.city === t.onward ||
      !str(t.secondHotel ?? "", 120) ||
      !validTime(t.readyAt ?? "17:00"))
  )
    return "Check your onward city, hotel and arrival time.";
  if (
    t.alerts !== undefined &&
    (t.alerts?.constructor !== Object ||
      Object.entries(t.alerts).some(
        ([k, v]) =>
          !/^\d{4}-\d\d-\d\d:[a-z]+$/.test(k) ||
          !Number.isInteger(v) ||
          v < 0 ||
          v > 1440,
      ))
  )
    return "Check calendar alerts.";
  if (!validRoutes(t)) return "Check your saved map stops.";
  return "";
}
export function parseBooking(text) {
  const result = {},
    dates = [];
  for (const m of text.matchAll(
    /\b(20\d\d)[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T,]+(\d{1,2}):(\d\d))?/g,
  )) {
    const date = [m[1], m[2].padStart(2, "0"), m[3].padStart(2, "0")].join("-");
    if (Number.isFinite(Date.parse(date)) && plus(date, 0) === date)
      dates.push([date, m[4] && m[4].padStart(2, "0") + ":" + m[5]]);
  }
  if (dates.length) {
    result.start = dates[0][0];
    if (dates[0][1]) result.arrival = dates[0][1];
    result.end = dates.at(-1)[0];
    if (dates.length > 1 && dates.at(-1)[1]) result.departure = dates.at(-1)[1];
  }
  const city = Object.keys(cities)
    .sort((a, b) => b.length - a.length)
    .find((x) => text.toLowerCase().includes(x.toLowerCase()));
  if (city) result.city = city;
  for (const [code, name, city] of [
    ["PVG", "Shanghai Pudong", "Shanghai"],
    ["SHA", "Shanghai Hongqiao", "Shanghai"],
    ["PEK", "Beijing Capital", "Beijing"],
    ["CAN", "Guangzhou Baiyun", "Guangzhou"],
  ])
    if (new RegExp("\\b" + code + "\\b", "i").test(text)) {
      result.airport = name + " International Airport";
      result.city = city;
      break;
    }
  const hotel = text.match(/^(?:hotel|stay|酒店)\s*[:：]\s*(.{1,120})/im);
  if (hotel) result.hotel = hotel[1].trim();
  return result;
}
export function buildDays(t) {
  if (validate(t)) return [];
  const firstTrip = t,
    days = [];
  let cursor = 0;
  for (let date = t.start; date <= t.end; date = plus(date, 1)) {
    const onward = firstTrip.onward && date !== firstTrip.start;
    const crossing = onward && date === plus(firstTrip.start, 1);
    t = onward
      ? {
          ...firstTrip,
          city: firstTrip.onward,
          hotel: firstTrip.secondHotel || "",
          airport: "",
        }
      : firstTrip;
    const stops = cities[t.city];
    if (crossing) cursor = 0;
    const first = date === t.start,
      last = date === t.end,
      items = [],
      note = t.notes[date] || "";
    const late =
      /sleep in|sleep late|late start|lazy|поспать|выспаться|晚起|ausschlafen/i.test(
        note,
      );
    const rest = /relax|rest|slow|отдых|休息|entspann/i.test(note);
    const wantsNight =
      /club|nightlife|danc|вечерин|танц|夜店|跳舞|tanzen/i.test(note);
    const coffee = /coffee|café|кафе|кофе|咖啡|kaffee/i.test(note);
    const back = clock(t.back),
      cutoff = Math.min(back - 45, last ? clock(t.departure) - 240 : 1440);
    const ready = crossing ? clock(t.readyAt || "17:00") : 0;
    let begin = Math.max(
      ready + (crossing ? 60 : 0),
      late ? 690 : 540,
      first ? clock(t.arrival) + 150 : 0,
    );
    function add(id, n, label, place = "") {
      if (n < 0 || n >= 1440) return;
      const key = date + ":" + id,
        edit = t.edits[key];
      if (edit === "") return;
      items.push({
        key,
        time: hhmm(n),
        label: edit || label,
        place: edit || place,
      });
    }
    if (crossing) {
      if (ready >= 540 && (!last || ready + 60 <= cutoff)) {
        add(
          "intercity",
          480,
          "Transfer · " +
            firstTrip.city +
            " → " +
            t.city +
            " · confirm tickets and timing",
        );
        add(
          "checkin",
          ready,
          "Arrival · " + (t.hotel || "confirm your hotel"),
          t.hotel,
        );
      }
    }
    if (first)
      add(
        "arrive",
        clock(t.arrival),
        "Arrive · " + (t.airport || t.city),
        t.airport,
      );
    const tight = first && last && clock(t.departure) - clock(t.arrival) < 420;
    if (first && !tight && clock(t.arrival) + 75 < cutoff)
      add(
        "transfer",
        clock(t.arrival) + 75,
        t.transfer + " to " + (t.hotel || "your hotel"),
        t.hotel,
      );
    const slots = rest || t.pace === "Gentle" ? 1 : t.pace === "Full" ? 3 : 2;
    const place = () => stops[cursor++ % stops.length];
    if (coffee && begin + 45 <= cutoff) {
      add("coffee", begin, "Coffee near your stay", "coffee");
      begin += 60;
    }
    for (let i = 0; i < slots && begin + 90 <= cutoff; i++) {
      let spot = place();
      if (i === 0 && t.city === "Shanghai" && t.interests.includes("Nature"))
        spot = ["Fuxing Park", "Century Park", "Jing’an Park"][days.length % 3];
      if (i === 1 && t.interests.includes("Shopping"))
        spot = t.city === "Shanghai" ? "Nanjing Road" : "Local shopping street";
      add(["visit", "walk", "more"][i], begin, spot, spot);
      begin += 120;
      if (i === 0 && t.interests.includes("Food") && begin + 60 <= cutoff) {
        add(
          "food",
          begin,
          "Try a local meal near " + spot,
          "restaurant near " + spot,
        );
        begin += 90;
      }
    }
    const night = wantsNight || (!rest && t.interests.includes("Nightlife"));
    let warning = "";
    if (night && Math.max(1140, begin) + 60 <= cutoff)
      add(
        "night",
        Math.max(1140, begin),
        t.city === "Shanghai"
          ? "Nightlife around Xintiandi"
          : "Find a local music venue",
        t.city === "Shanghai" ? "Xintiandi" : "live music",
      );
    else if (wantsNight)
      warning =
        "No room for nightlife before your return or departure. Adjust the schedule first.";
    if (!last && (!first || clock(t.arrival) + 150 < back))
      add("back", back, "Back at " + (t.hotel || "your hotel"), t.hotel);
    if (last) {
      if (!tight)
        add(
          "leave",
          clock(t.departure) - 240,
          "Leave for " + (t.airport || "the airport"),
          t.airport,
        );
      if (clock(t.departure) < 240)
        warning =
          "Check the transfer the previous evening. Departure is too early for a same-day four-hour buffer.";
      add("depart", clock(t.departure), "Departure", t.airport);
    }
    if (tight)
      warning =
        "Short stop. Verify connection and transit rules before leaving the airport.";
    if (first && !tight && !items.some((i) => i.key.endsWith(":transfer")))
      warning =
        "Arrival is close to your return time. Check your transfer manually.";
    const custom = t.routes?.[date];
    if (custom) {
      const fixed = items.filter((r) =>
        /:(arrive|transfer|back|leave|depart|intercity|checkin)$/.test(r.key),
      );
      const start = Math.max(
        ready + (crossing ? 60 : 0),
        late ? 690 : 540,
        first ? clock(t.arrival) + 150 : 0,
      );
      const step = Math.min(
        120,
        Math.floor((cutoff - start) / Math.max(1, custom.length)),
      );
      if (step < 45 && custom.length)
        warning =
          "Not enough time for the selected stops. Review your return and departure before leaving.";
      custom.forEach((r, i) => {
        const n = start + i * Math.max(1, step);
        if (n < cutoff)
          fixed.push({
            key: date + ":pin" + String.fromCharCode(97 + i),
            time: hhmm(n),
            label: r.name,
            place: r.name,
          });
        else
          warning =
            "Some map stops don't fit before your return or departure. They are excluded from the timeline and calendar.";
      });
      items.splice(
        0,
        items.length,
        ...fixed.sort((a, b) => a.time.localeCompare(b.time)),
      );
    }
    if (t.onward && first && last)
      warning = "Add another day to plan the transfer to " + t.onward + ".";
    if (crossing) {
      const fits =
        ready >= 540 && ready + 60 <= back && (!last || ready + 60 <= cutoff);
      if (!fits)
        items.splice(
          0,
          items.length,
          ...items.filter((r) => /:(leave|depart)$/.test(r.key)),
        );
      warning =
        (fits
          ? "Draft transfer from 08:00. Verify the route and adjust arrival before booking. "
          : "Transfer does not fit. Adjust arrival or add a day. ") + warning;
    }
    days.push({ date, items, warning, city: t.city });
  }
  return days;
}
function stamp(date, time, city) {
  const zone =
    asiaCities[city]?.country === "Japan"
      ? "+09:00"
      : asiaCities[city]
        ? "+07:00"
        : "+08:00";
  return (
    new Date(date + "T" + time + ":00" + zone)
      .toISOString()
      .replace(/[-:]/g, "")
      .slice(0, 15) + "Z"
  );
}
function safe(s) {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/\r\n?|\n/g, "\\n")
    .replace(/[,;]/g, "\\$&");
}
function fold(line) {
  let out = "",
    size = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (size + n > 74) {
      out += "\r\n ";
      size = 1;
    }
    out += ch;
    size += n;
  }
  return out;
}
export function calendar(t) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//jetgo//Journey//EN",
  ];
  const now = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const entries = [
    ...buildDays(t).flatMap((day) =>
      day.items.map((item) => ({ ...item, date: day.date })),
    ),
    ...t.reminders,
  ];
  entries.forEach((e, i) => {
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + t.start + "-" + (e.key || "reminder" + i) + "@hop.local",
      "DTSTAMP:" + now,
      "DTSTART:" + stamp(e.date, e.time, t.city),
      "DURATION:PT15M",
      "SUMMARY:" + safe(e.label),
      ...(t.alerts?.[e.key] === 0
        ? []
        : [
            "BEGIN:VALARM",
            "TRIGGER:-PT" + (t.alerts?.[e.key] ?? 15) + "M",
            "ACTION:DISPLAY",
            "DESCRIPTION:" + safe(e.label),
            "END:VALARM",
          ]),
      "END:VEVENT",
    );
  });
  return [...lines, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
