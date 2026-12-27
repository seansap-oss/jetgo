import gallery from "./gallery.json" with { type: "json" };
import { areaOf, regionalNames } from "./regions.mjs";
import { asiaCities } from "./asia.mjs";
import { distance, directions } from "./atlas.mjs";
const menus = {
  Thailand: ["Pad thai", "Mango sticky rice", "Tom yum"],
  Japan: ["Ramen", "Sushi"],
  Vietnam: ["Pho", "Bánh mì"],
  China: ["Jiaozi", "Dim sum"],
  Cambodia: ["Fish amok"],
  Laos: ["Larb"],
};
const times = {
  Thailand: "Asia/Bangkok",
  Laos: "Asia/Vientiane",
  Cambodia: "Asia/Phnom_Penh",
  Japan: "Asia/Tokyo",
  China: "Asia/Shanghai",
  Vietnam: "Asia/Ho_Chi_Minh",
};
export const localHour = (city) =>
  Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: times[areaOf(city)?.country],
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date()),
  );
export function bucket(name) {
  if (/market|bazaar|chinatown|shopping|ladprao|walking street/i.test(name))
    return "Markets";
  if (
    /park|lake|waterfall|falls|beach|botanic|garden|forest|mountain|canal|bay|island/i.test(
      name,
    )
  )
    return "Parks";
  return "Sights";
}
export function searchUrl(city, name) {
  const p = areaOf(city);
  return p?.country === "China"
    ? directions(city, name).AMap
    : "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent([name, city, p?.country].join(", "));
}
export const market = "Chatuchak Weekend Market";
export function highlights(city) {
  const area = areaOf(city);
  if (!area) return [];
  const inBangkok = area.region === "Bangkok",
    district = /^Chatuchak/.test(city);
  const extra = inBangkok
    ? [
        "Wat Arun",
        market,
        "Wat Pho",
        "Chinatown Bangkok",
        "Queen Sirikit Park",
        "Rot Fai Park",
        "Central Ladprao",
        "Jim Thompson House",
        "Khao San Road",
      ]
    : [];
  const names = [...new Set([...extra, ...regionalNames(city)])];
  if (!inBangkok || city !== "Bangkok")
    names.sort(
      (a, b) =>
        (distance(area.point, gallery[a]?.point) ?? Infinity) -
        (distance(area.point, gallery[b]?.point) ?? Infinity),
    );
  if (district) names.unshift(...names.splice(names.indexOf(market), 1));
  return names.map((name) => ({
    ...gallery[name],
    name,
    category: bucket(name),
    externalUrl: searchUrl(area.region, name),
    text:
      name === market
        ? "Sat–Sun · 09:00–18:00 · Bangkok time"
        : area.region + " · " + bucket(name),
    source:
      name === market
        ? "https://www.am2026thailand.go.th/explore-bangkok/chatuchak-weekend-market"
        : gallery[name]?.article,
  }));
}
export function food(city) {
  const p = areaOf(city);
  const menu =
    city === "Chiang Mai" ? ["Khao soi", ...menus.Thailand] : menus[p.country];
  return menu.map((name) => ({
    ...gallery[name],
    name,
    point: null,
    category: "Food",
    text: "Find nearby · " + city,
    externalUrl: searchUrl(city, name),
  }));
}
export function collection(city) {
  const p = areaOf(city);
  const known = highlights(city);
  const supply = food(city);
  const items = known.filter((v) => v.photo);
  const banner = gallery["region/" + p.region];
  if (!items.length && banner)
    items.push({
      ...banner,
      name: banner.caption || p.region,
      text: p.region + " · " + p.country,
      category: banner.caption === "Samraong Market" ? "Markets" : "Sights",
      externalUrl: searchUrl(p.region, banner.caption || p.country),
      source: banner.article,
    });
  const missing = known.filter((v) => !v.photo);
  const leads = [
    ...items.slice(0, 1),
    ...supply.slice(0, 1),
    ...items.slice(1, 3),
    ...supply.slice(1),
    ...items.slice(3),
  ];
  return [
    ...leads,
    ...(asiaCities[city]?.highlights || [])
      .filter(
        (h) =>
          !known.some((v) =>
            h.name.toLowerCase().includes(v.name.toLowerCase()),
          ),
      )
      .map((h) => ({ ...h, externalUrl: searchUrl(city, h.name) })),
    ...missing,
  ].map((v) => ({
    ...v,
    place: p.region,
    ...(known.some((s) => s.name === v.name)
      ? { listing: true, id: "guide-" + city + "-" + v.name }
      : {}),
  }));
}
export function topicFor(text) {
  if (
    /hungry|breakfast|dinner|food|eat|lunch|coffee|pizza|голод|поесть|еда|อาหาร|หิว|吃|饿|ご飯|đói|manger|hambre|भूख/i.test(
      text,
    )
  )
    return "Food";
  if (/market|shop|рынок|ตลาด|购物/i.test(text)) return "Markets";
  if (/hotel|stay|hostel|отел|โรงแรม|酒店/i.test(text)) return "Stays";
  if (/park|garden|beach|парк|สวน|公园/i.test(text)) return "Parks";
  if (/tour|sight|temple|в храм|วัด|景点/i.test(text)) return "Sights";
  return "All";
}
export function embedFor(link) {
  try {
    const u = new URL(link);
    if (u.protocol !== "https:") return "";
    const host = u.hostname.replace(/^(www|m)\./, ""),
      parts = u.pathname.split("/").filter(Boolean);
    if (host === "youtube.com" || host === "youtu.be") {
      const id =
        host === "youtu.be"
          ? parts[0]
          : parts[0] === "watch"
            ? u.searchParams.get("v")
            : ["shorts", "embed"].includes(parts[0])
              ? parts[1]
              : "";
      if (/^[\w-]{11}$/.test(id || ""))
        return "https://www.youtube-nocookie.com/embed/" + id;
    }
    if (
      host === "instagram.com" &&
      ["p", "reel", "tv"].includes(parts[0]) &&
      /^[\w-]{4,50}$/.test(parts[1] || "")
    )
      return (
        "https://www.instagram.com/" + parts[0] + "/" + parts[1] + "/embed/"
      );
    if (
      host === "facebook.com" &&
      /^\/(?:reel|[^/]+\/videos)\/\d+\/?$/.test(u.pathname)
    )
      return (
        "https://www.facebook.com/plugins/video.php?show_text=false&href=" +
        encodeURIComponent("https://www.facebook.com" + u.pathname)
      );
  } catch {}
  return "";
}

export function breakfast(city) {
  const menu = {
    Thailand: [
      "Jok · Rice porridge",
      "Pa thong ko · Fried dough",
      "Khai kratha · Pan eggs",
    ],
    China: [
      "豆浆油条 · Soy milk and youtiao",
      "包子 · Steamed buns",
      "粥 · Congee",
    ],
    Japan: [
      "Morning set · モーニング",
      "Onigiri · おにぎり",
      "Grilled fish breakfast · 焼き魚定食",
    ],
    Vietnam: ["Bánh mì", "Phở", "Xôi · Sticky rice"],
    Laos: ["Khao piak sen", "Khao jee pâté", "Khao piak khao"],
    Cambodia: ["Bai sach chrouk", "Kuy teav", "Borbor"],
  };
  return menu[areaOf(city).country].map((name) => ({
    name,
    url: searchUrl(city, name.split(" · ")[0] + " breakfast"),
  }));
}
