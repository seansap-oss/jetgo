import { info } from "./china.mjs";
export const businessTypes = {
  hotel: "Hotel",
  hostel: "Hostel",
  bnb: "Homestay",
  cafe: "Café",
  food: "Restaurant",
  street: "Street food",
  bar: "Bar",
  sight: "Attraction",
  park: "Amusement park",
  zoo: "Zoo",
  shop: "Shopping",
  fashion: "Clothing",
  spa: "Wellness",
  guide: "Tour guide",
  transport: "Transport",
  cinema: "Cinema",
  game: "Gaming",
  sim: "SIM & eSIM",
  agency: "Travel agency",
  driver: "Private driver",
  other: "Other",
};
export const networks = {
  Website: [],
  Instagram: ["instagram.com"],
  TikTok: ["tiktok.com"],
  Facebook: ["facebook.com"],
  Snapchat: ["snapchat.com"],
  Douyin: ["douyin.com"],
  WeChat: ["weixin.qq.com", "wechat.com"],
  Xiaohongshu: ["xiaohongshu.com", "xhslink.com"],
  YouTube: ["youtube.com", "youtu.be"],
  Bilibili: ["bilibili.com"],
};
export const validPoint = (p) =>
  Array.isArray(p) &&
  p.length === 2 &&
  p.every(Number.isFinite) &&
  p[0] >= 5 &&
  p[0] <= 55 &&
  p[1] >= 72 &&
  p[1] <= 146;
// Approximate WGS84 planning pins, never used as provider-specific navigation coordinates.
export const places = {
  Shanghai: {
    "Shanghai Pudong International Airport": [31.1443, 121.8083],
    "The Bund": [31.2401, 121.49],
    "Yu Garden": [31.2272, 121.4921],
    Tianzifang: [31.2104, 121.4633],
    "Nanjing Road": [31.2353, 121.4755],
    "Jing’an Temple": [31.2246, 121.44],
    Xintiandi: [31.2187, 121.4707],
    "Shanghai Museum": [31.2309, 121.4704],
    "Fuxing Park": [31.218, 121.4631],
    "Century Park": [31.216, 121.547],
    "Jing’an Park": [31.222, 121.442],
    "Shanghai Zoo": [31.1935, 121.357],
    "Jinjiang Action Park": [31.141, 121.402],
    "People’s Square": [31.232, 121.471],
  },
  "Xi’an": {
    "Xi’an City Wall": [34.253, 108.943],
    "Giant Wild Goose Pagoda": [34.22, 108.959],
    "Terracotta Warriors": [34.385, 109.274],
    "Bell Tower": [34.2625, 108.943],
  },
  Beijing: {
    "Temple of Heaven": [39.883, 116.407],
    "Summer Palace": [39.999, 116.275],
    "Beihai Park": [39.927, 116.383],
    "Jingshan Park": [39.926, 116.39],
    Wangfujing: [39.916, 116.405],
    "Mutianyu Great Wall": [40.432, 116.56],
  },
};
export function known(city, name) {
  const base = name?.replace(/^restaurant near /, "");
  return (
    Object.entries(places[city] || {}).find(
      ([key]) => key.toLowerCase() === base?.toLowerCase(),
    )?.[1] || null
  );
}
export function directions(city, name, mode = "metro", from = "") {
  const region = info[city]?.zh || city;
  const address = region + " " + name;
  const query = (url, o) => url + "?" + new URLSearchParams(o);
  return {
    AMap: query("https://uri.amap.com/search", {
      keyword: address,
      city: region,
      src: "jetgo",
      callnative: 1,
    }),
    Baidu: query("https://api.map.baidu.com/direction", {
      origin: from || "我的位置",
      destination: name,
      mode:
        mode === "walk" ? "walking" : mode === "car" ? "driving" : "transit",
      region,
      output: "html",
      src: "webapp.jetgo.travel",
    }),
    Google: query("https://www.google.com/maps/dir/", {
      api: "1",
      destination: address + ", China",
      ...(from ? { origin: from } : {}),
      travelmode:
        mode === "walk" ? "walking" : mode === "car" ? "driving" : "transit",
    }),
  };
}
export const modes = { metro: "Metro", bus: "Bus", walk: "Walk", car: "Taxi" };
export function distance(a, b) {
  if (!validPoint(a) || !validPoint(b)) return null;
  const rad = Math.PI / 180;
  return (
    12742 *
    Math.asin(
      Math.sqrt(
        Math.sin(((a[0] - b[0]) * rad) / 2) ** 2 +
          Math.cos(a[0] * rad) *
            Math.cos(b[0] * rad) *
            Math.sin(((a[1] - b[1]) * rad) / 2) ** 2,
      ),
    )
  );
}
export function legs(rows, mode) {
  const [speed, buffer] = {
    metro: [30, 12],
    bus: [17, 9],
    walk: [4.4, 0],
    car: [25, 5],
  }[mode];
  return rows.map((r, i) => {
    const km = distance(rows[i - 1]?.point, r.point);
    return km === null
      ? null
      : km < 0.01
        ? 0
        : Math.ceil((km * 1.28 * 60) / speed + buffer);
  });
}
export function orderStops(rows) {
  const queue = rows.slice(1, -1),
    out = [rows[0]];
  while (queue.length) {
    const p = out.at(-1).point;
    queue.sort(
      (a, b) =>
        (distance(p, a.point) ?? Infinity) - (distance(p, b.point) ?? Infinity),
    );
    out.push(queue.shift());
  }
  return [...out, rows.at(-1)];
}
export function customStops(t, day) {
  return (
    t.routes?.[day.date] ??
    day.items
      .filter(
        (r) =>
          !/:arrive$|:transfer$|:leave$|:back$|:depart$|:intercity$|:checkin$/.test(
            r.key,
          ),
      )
      .map((r) => ({ name: r.label, point: known(t.city, r.place) }))
  );
}
export function validRoutes(t) {
  return (
    (t.secondPoint == null || validPoint(t.secondPoint)) &&
    (t.hotelPoint == null || validPoint(t.hotelPoint)) &&
    (t.routes === undefined ||
      (t.routes?.constructor === Object &&
        Object.keys(t.routes).length <= 31 &&
        Object.entries(t.routes).every(
          ([date, rows]) =>
            /^\d{4}-\d\d-\d\d$/.test(date) &&
            Array.isArray(rows) &&
            rows.length <= 16 &&
            rows.every(
              (r) =>
                typeof r?.name === "string" &&
                r.name.trim() &&
                r.name.length <= 180 &&
                (r.point == null || validPoint(r.point)),
            ),
        )))
  );
}
