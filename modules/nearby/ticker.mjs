import { z } from "zod";
import { check } from "../storage/sqlite.mjs";
import { examples } from "./campaigns.mjs";
import { businessTypes } from "../journey/atlas.mjs";

const groups = {
  Food: ["cafe", "food", "restaurant", "street", "bar"],
  Stays: ["hotel", "hostel", "bnb"],
  Entertainment: ["park", "zoo", "sight", "cinema", "game"],
  Shopping: ["shop", "fashion"],
  Travel: ["transport", "driver", "guide", "agency"],
};
const sub = {
  lantern: "Café",
  courtyard: "Hotel",
  hutong: "Night market",
  morning: "Morning market",
  park: "Amusement park",
  dance: "Dance",
  dumplings: "Restaurant",
  shstay: "Hotel",
  cook: "Cooking",
  lijiang: "Walking tour",
  dali: "Walking tour",
  xian: "Restaurant",
  gz: "Dim sum",
};
const fold = (s) =>
  String(s || "")
    .normalize("NFKD")
    .replace(/\p{M}|['’]/gu, "")
    .toLowerCase()
    .trim();
export function describe(p) {
  return {
    id: p.id,
    city: p.city,
    name: p.name,
    zh: p.zh || "",
    sample: !!p.sample,
    category:
      p.category ||
      Object.keys(groups).find((k) => groups[k].includes(p.type)) ||
      "Other",
    sub: p.sample
      ? sub[p.id.slice(8)] || p.category
      : businessTypes[p.type] || "Other",
  };
}
export function searchListings(items, { text, category, type, city }) {
  const q = fold(text);
  const rows = items.map(describe).filter((p) => !city || city === p.city);
  const byCategory = rows.filter((p) => !category || p.category === category);
  const rank = (p) =>
    fold(p.name).startsWith(q) || fold(p.zh).startsWith(q) ? 0 : 1;
  const found = byCategory.filter(
    (p) =>
      (!type || p.sub === type) &&
      fold([p.name, p.zh, p.city, p.sub, p.category].join(" ")).includes(q),
  );
  const unique = (a) => [...new Set(a)].sort();
  return {
    categories: unique(rows.map((p) => p.category)),
    types: unique(byCategory.map((p) => p.sub)),
    count: found.length,
    rows: found
      .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))
      .slice(0, 20),
  };
}
const colour = z.string().regex(/^#[0-9a-f]{6}$/i);
const settings = z.object({
  videos: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(70),
        url: z
          .string()
          .max(350)
          .refine((s) => {
            try {
              const u = new URL(s);
              return (
                u.protocol === "https:" &&
                !u.username &&
                !u.password &&
                !u.port &&
                [
                  "youtube.com",
                  "youtu.be",
                  "bilibili.com",
                  "vimeo.com",
                  "res.cloudinary.com",
                  "b23.tv",
                ].some((h) => u.hostname === h || u.hostname.endsWith("." + h))
              );
            } catch {
              return false;
            }
          }),
      }),
    )
    .max(12)
    .default([]),
  ticker: z.boolean(),
  speed: z.coerce.number().int().min(3).max(20),
  color: colour,
  background: colour,
  style: z.enum(["Square", "Rounded"]),
  hidden: z.array(z.string().max(64)).max(100),
  emoji: z.string().max(12),
  target: z.string().max(90).default(""),
  headline: z.string().trim().max(110).default(""),
});
export function ticker(db, user, d) {
  const read = () =>
    JSON.parse(
      db.prepare("SELECT body FROM ticker_settings WHERE id=1").get()?.body ||
        "{}",
    );
  const base =
    "SELECT b.id,b.published FROM business_profiles b JOIN accounts a ON b.owner=a.id LEFT JOIN shops s ON s.owner=b.owner WHERE b.published IS NOT NULL AND a.enabled=1 AND coalesce(s.active,1)=1";
  const parse = (r) => ({ ...JSON.parse(r.published), id: r.id });
  function lookup(id) {
    if (!id) return null;
    const sample = examples.find((p) => p.id === id);
    if (sample) return sample;
    const r = db.prepare(base + " AND b.id=?").get(id);
    return r ? parse(r) : null;
  }
  if (d.action === "public") {
    const options = read(),
      target = lookup(options.target);
    return {
      options,
      target: target && !options.hidden.includes(target.id) ? target : null,
    };
  }
  check(user?.role === "reviewer", "Staff access required");
  if (d.action === "search")
    return searchListings(
      [...examples, ...db.prepare(base).all().map(parse)],
      d,
    );
  if (d.action === "save") {
    const validated = settings.safeParse(d.copy);
    check(
      validated.success,
      "Check ticker fields and complete all video titles and supported HTTPS links",
    );
    const o = validated.data;
    check(
      !o.target || (lookup(o.target) && !o.hidden.includes(o.target)),
      "Choose an active listing",
    );
    check(o.target || !o.headline, "Choose the listing for this headline");
    db.prepare(
      "INSERT INTO ticker_settings(id,body) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body",
    ).run(JSON.stringify(o));
    return o;
  }
  check(false);
}
