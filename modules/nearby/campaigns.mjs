// Pass server-owned records and entitlements only. City is a selected destination,
// never a promise of precise distance. Ticker placement does not authorize push.
export function reviewWindow(mode, submittedAt, random = Math.random) {
  if (!Number.isSafeInteger(submittedAt)) throw new Error("Invalid clock");
  if (mode === "manual") return { status: "pending", publishAt: null };
  if (mode !== "automatic") throw new Error("Unknown review mode");
  return {
    status: "scheduled",
    publishAt: submittedAt + 1000 * (5 + Math.floor(random() * 56)),
  };
}
export function distribute(
  records,
  {
    city,
    now = Date.now(),
    category = "All",
    ticker = true,
    includeSamples = false,
  },
) {
  const result = { near: [], hero: [], ticker: [] };
  const seen = new Set();
  for (const item of [...records].sort(
    (a, b) =>
      Number(!!a.sample) - Number(!!b.sample) || b.publishAt - a.publishAt,
  )) {
    if (
      !item.id ||
      item.city !== city ||
      item.archived ||
      seen.has(item.id) ||
      !Number.isSafeInteger(item.publishAt) ||
      item.publishAt > now ||
      !["approved", "scheduled"].includes(item.status)
    )
      continue;
    if (
      item.ends != null &&
      (!Number.isSafeInteger(item.ends) || now >= item.ends)
    )
      continue;
    if (item.sample && !includeSamples) continue;
    seen.add(item.id);
    const entry = { ...item, href: "#listing/" + encodeURIComponent(item.id) };
    if (
      item.near !== false &&
      (category === "All" || category === item.category)
    )
      result.near.push(entry);
    if (ticker && item.ticker && item.kind === "business")
      result.ticker.push(entry);
    if (
      item.hero &&
      (item.kind === "community" ||
        (item.kind === "business" && ["premium", "custom"].includes(item.plan)))
    )
      result.hero.push(entry);
  }
  return result;
}
export const examples = [
  [
    "lantern",
    "Beijing",
    "Food",
    "Lantern Café",
    "灯笼咖啡馆",
    "Breakfast set",
    18,
    "Steamed dumplings with fresh scallions and warm soy milk. Breakfast from 7–10 am.",
    "¥15–35 per person",
    39.936,
    116.395,
    10,
  ],
  [
    "courtyard",
    "Beijing",
    "Stays",
    "Courtyard Stay",
    "四合院客栈",
    "Garden room",
    288,
    "One night in a courtyard room with breakfast for two.",
    "¥288–480 per night",
    39.942,
    116.408,
    11,
  ],
  [
    "hutong",
    "Beijing",
    "Markets",
    "Hutong Night Bites",
    "胡同夜市",
    "Evening tasting",
    25,
    "Try sesame cakes, grilled tofu and candied hawthorn after sunset.",
    "¥10–45 per person",
    39.931,
    116.409,
    9,
  ],
  [
    "morning",
    "Beijing",
    "Markets",
    "Morning Basket",
    "早市",
    "Morning market walk",
    30,
    "Explore fresh produce, steamed buns and tea stalls with a local host.",
    "¥30 per person",
    39.921,
    116.389,
    10,
  ],
  [
    "park",
    "Beijing",
    "Parks",
    "Kite Garden",
    "风筝乐园",
    "20% off day passes",
    96,
    "A family day pass with garden rides and a kite workshop.",
    "¥96–120 per person",
    39.969,
    116.374,
    2,
  ],
  [
    "dance",
    "Shanghai",
    "Classes",
    "Bund Dance Studio",
    "外滩舞蹈室",
    "Beginner dance",
    68,
    "A one-hour riverside group class. No partner needed.",
    "¥68 per class",
    31.24,
    121.49,
    3,
  ],
  [
    "dumplings",
    "Shanghai",
    "Food",
    "Bamboo Steamers",
    "竹笼小馆",
    "Lunch special",
    32,
    "Soup dumplings and fresh ginger tea for lunch.",
    "¥25–55 per person",
    31.229,
    121.49,
    10,
  ],
  [
    "shstay",
    "Shanghai",
    "Stays",
    "River Lights Inn",
    "江景客栈",
    "Room and breakfast",
    368,
    "A double room and late checkout near the river.",
    "¥368–580 per night",
    31.244,
    121.493,
    3,
  ],
  [
    "cook",
    "Chengdu",
    "Classes",
    "Sichuan Kitchen",
    "川味厨房",
    "Cooking class",
    128,
    "Learn to fold wontons and blend a dipping sauce.",
    "¥128 including ingredients",
    30.66,
    104.066,
    10,
  ],
  [
    "lijiang",
    "Lijiang",
    "Tours",
    "Lantern Walk",
    "丽江古城漫步",
    "Old town walking tour",
    88,
    "A two-hour walk along the canals and lanes of Lijiang Old Town.",
    "¥88 per person",
    26.872,
    100.235,
    9,
  ],
  [
    "dali",
    "Dali",
    "Tours",
    "Dali Courtyards",
    "大理古城之旅",
    "Bai courtyard tour",
    99,
    "Explore old-town courtyards with a local guide and stop for tea.",
    "¥99 including tea",
    25.695,
    100.165,
    11,
  ],
  [
    "xian",
    "Xi’an",
    "Food",
    "Market Noodles",
    "集市面馆",
    "Hand-pulled noodles",
    20,
    "Wide noodles with chilli oil and cucumber salad.",
    "¥18–38 per person",
    34.26,
    108.94,
    10,
  ],
  [
    "gz",
    "Guangzhou",
    "Food",
    "Morning Tea House",
    "早茶馆",
    "Dim sum for two",
    58,
    "Steam baskets of dumplings with jasmine tea.",
    "¥25–60 per person",
    23.13,
    113.26,
    10,
  ],
].map(
  (
    [
      id,
      city,
      category,
      name,
      zh,
      text,
      price,
      description,
      range,
      lat,
      lng,
      index,
    ],
    i,
  ) => ({
    id: "example-" + id,
    city,
    category,
    name,
    zh,
    text,
    price,
    description,
    range,
    point: [lat, lng],
    index,
    sample: true,
    status: "approved",
    publishAt: 100 - i,
    kind: "business",
    plan: i % 2 ? "basic" : "premium",
    ticker: true,
    hero: true,
  }),
);
