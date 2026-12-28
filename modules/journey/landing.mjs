import { guideFor, cityNames } from "./markets.mjs";
import { matchedAirport, gateways } from "./arrival.mjs";
import { defaults, plus } from "./plan.mjs";
export const entry = {
  CN: [
    "China arrival card",
    "Check exemptions and submit your details before travel if applicable.",
    "https://s.nia.gov.cn/ArrivalCardFillingPC/",
    "https://en.nia.gov.cn/",
  ],
  TH: [
    "Thailand Digital Arrival Card",
    "Check the official submission window and exemptions before you travel.",
    "https://tdac.immigration.go.th/",
    "https://www.thaievisa.go.th/",
  ],
  JP: [
    "Visit Japan Web",
    "Prepare immigration and customs information online before arrival.",
    "https://services.digital.go.jp/en/visit-japan-web/",
    "https://www.mofa.go.jp/j_info/visit/visa/index.html",
  ],
  VN: [
    "Vietnam pre-arrival information",
    "Check the latest requirements for your entry point.",
    "https://prearrival.immigration.gov.vn/",
    "https://evisa.gov.vn/",
  ],
  KH: [
    "Cambodia e-Arrival",
    "Check the submission window and rules for your crossing.",
    "https://www.arrival.gov.kh/",
    "https://www.evisa.gov.kh/",
  ],
  LA: [
    "Lao arrival registration",
    "Check your checkpoint and submission window before entering your details.",
    "https://www.immigration.gov.la/en/registration/arrival/arrival-info",
    "https://laoevisa.gov.la/",
  ],
};
export const phrases = {
  CN: ["你好", "请问哪里可以连接无线网络？", "请带我去这个地址。", "谢谢"],
  TH: [
    "สวัสดีครับ / ค่ะ",
    "มีไวไฟที่ไหนบ้างครับ / คะ",
    "ช่วยพาไปที่อยู่นี้หน่อย",
    "ขอบคุณครับ / ค่ะ",
  ],
  JP: [
    "こんにちは",
    "Wi-Fiはどこで使えますか？",
    "この住所までお願いします。",
    "ありがとうございます",
  ],
  VN: [
    "Xin chào",
    "Tôi có thể dùng Wi-Fi ở đâu?",
    "Vui lòng đưa tôi đến địa chỉ này.",
    "Cảm ơn",
  ],
  KH: ["សួស្តី", "តើខ្ញុំអាចប្រើ Wi-Fi នៅឯណា?", "សូមជូនខ្ញុំទៅអាសយដ្ឋាននេះ។", "អរគុណ"],
  LA: ["ສະບາຍດີ", "ໃຊ້ Wi-Fi ໄດ້ຢູ່ໃສ?", "ກະລຸນາພາຂ້ອຍໄປທີ່ຢູ່ນີ້", "ຂອບໃຈ"],
};
export const rides = [
  "Train or metro",
  "Airport bus",
  "Taxi",
  "Shared shuttle",
  "Private pickup",
];
export const tastes = [
  "Local favorites",
  "Mild",
  "Spicy",
  "Vegetarian",
  "Halal",
];
export const budgets = ["Flexible", "Budget", "Mid-range", "Luxury"];
export const interests = [
  "Beaches",
  "Hills",
  "Culture",
  "Food",
  "Shopping",
  "Nature",
  "Nightlife",
];
export const iso = (city) => guideFor(city)?.code || "CN";
export function cleanPlan(city, data = {}) {
  const choice = (list, v) => (list.includes(v) ? v : list[0]);
  return {
    to:
      cityNames.includes(data.to) && iso(data.to) === iso(city)
        ? data.to
        : city,
    days:
      Number.isInteger(data.days) && data.days >= 1 && data.days <= 31
        ? data.days
        : 3,
    ride: choice(rides, data.ride),
    taste: choice(tastes, data.taste),
    budget: choice(budgets, data.budget),
    likes: interests.filter((x) => data.likes?.includes?.(x)),
  };
}
export function sharePath(city, port, data) {
  const p = cleanPlan(city, data);
  return (
    "#arrival?" +
    new URLSearchParams({
      city,
      port,
      to: p.to,
      days: String(p.days),
      ride: p.ride,
      taste: p.taste,
      budget: p.budget,
      likes: p.likes.join(","),
    })
  );
}
export function readShare(hash) {
  if (!hash.startsWith("#arrival?")) return null;
  const d = Object.fromEntries(new URLSearchParams(hash.slice(9)));
  if (
    !cityNames.includes(d.city) ||
    (!gateways(d.city, d.port).some((a) => a.code === d.port) &&
      !matchedAirport(d.port || "", d.city))
  )
    return null;
  return {
    city: d.city,
    port: d.port,
    ...cleanPlan(d.city, {
      ...d,
      days: Number(d.days),
      likes: d.likes?.split(","),
    }),
  };
}
export function localDate(city, now = Date.now()) {
  const hours = iso(city) === "JP" ? 9 : iso(city) === "CN" ? 8 : 7;
  return new Date(now + hours * 3600000).toISOString().slice(0, 10);
}
export function makeTrip(city, airport, data, start) {
  const p = cleanPlan(city, data),
    trip = defaults(start);
  const likes = p.likes.length ? p.likes : ["Culture", "Food"];
  const note = [
    p.budget + " stay",
    p.taste + " food",
    p.ride + " from " + airport.code,
    likes.join(", "),
    data.idea,
  ]
    .filter(Boolean)
    .join(" · ");
  return {
    ...trip,
    city,
    ...(city !== p.to
      ? { onward: p.to, readyAt: "17:00", secondHotel: "" }
      : {}),
    end: plus(start, p.days - 1),
    airport: airport.code + " · " + airport.name,
    hotel: (data.hotel || "").trim().slice(0, 120),
    transfer: p.ride,
    interests: [
      ...new Set(
        likes.map((i) => (["Hills", "Beaches"].includes(i) ? "Nature" : i)),
      ),
    ],
    notes: { [start]: note.slice(0, 400) },
    checklist: [1, 1, 2, 2, 0, 4].flatMap((step, i) =>
      data.done?.includes(step) ? [i] : [],
    ),
    edits: Object.fromEntries(
      Array.from({ length: p.days }, (_, i) => {
        const focus = likes[i % likes.length];
        return [
          plus(start, i) + ":visit",
          {
            Beaches: "Beach or waterfront",
            Hills: "Scenic viewpoint",
            Culture: "Historic center",
            Food: p.taste + " food market",
            Shopping: "Shopping district",
            Nature: "Park or garden",
            Nightlife: "Evening district",
          }[focus] +
            " · " +
            (i === 0 ? city : p.to),
        ];
      }),
    ),
  };
}
