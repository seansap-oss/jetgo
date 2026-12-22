import { facilities } from "../jetgo/desk.mjs";
import { randomUUID } from "node:crypto";
import { check, write } from "../storage/sqlite.mjs";
import { cityNames } from "../journey/markets.mjs";
import { businessTypes, networks, validPoint } from "../journey/atlas.mjs";

function validateProfile(d) {
  const clean = (key, n = 90, required = false) => {
    const v = d[key] ?? "";
    check(
      typeof v === "string" && v.length <= n && (!required || v.trim()),
      "Check " + key,
    );
    return v.trim();
  };
  const record = {
    ...facilities(d),
    name: clean("name", 80, true),
    zh: clean("zh", 80),
    address: clean("address", 140, true),
    hours: clean("hours", 100, true),
    description: clean("description", 500, true),
    specialty: clean("specialty", 180),
    range: clean("range", 90),
    city: clean("city"),
    type: clean("type"),
    point: d.point || null,
  };
  check(
    cityNames.includes(record.city) &&
      Object.hasOwn(businessTypes, record.type),
    "Choose a city and business type",
  );
  if (d.price != null && d.price !== "") {
    const price = Number(d.price);
    check(
      Number.isFinite(price) && price > 0 && price <= 100000,
      "Check the price in yuan",
    );
    record.price = price;
  }
  check(!record.point || validPoint(record.point), "Select a pin in China");
  for (const key of [...Object.keys(networks), "photo", "video"]) {
    const value = clean(key, 260);
    if (!value) continue;
    let url;
    try {
      url = new URL(value);
    } catch {}
    check(
      url?.protocol === "https:" && !url.username && !url.password && !url.port,
      "Use a public HTTPS link for " + key,
    );
    if (
      ["photo", "video"].includes(key) &&
      /^https:\/\/jetgo\.vercel\.app\/api\/asset\?id=[0-9a-f-]{36}$/.test(value)
    ) {
      record[key] = value;
      continue;
    }
    const hosts =
      key === "photo"
        ? ["images.unsplash.com", "res.cloudinary.com"]
        : key === "video"
          ? ["res.cloudinary.com"]
          : networks[key];
    check(
      !hosts.length ||
        hosts.some((h) => url.hostname === h || url.hostname.endsWith("." + h)),
      "Unsupported " + key + " host",
    );
    record[key] = url.href;
  }
  if (d.gallery) {
    check(
      Array.isArray(d.gallery) && d.gallery.length <= 8,
      "Use at most eight extra photos",
    );
    record.gallery = [
      ...new Set(
        d.gallery.filter(Boolean).map((value) => {
          let u;
          try {
            u = new URL(value);
          } catch {}
          check(
            u?.protocol === "https:" &&
              !u.username &&
              !u.password &&
              !u.port &&
              ["res.cloudinary.com", "images.unsplash.com"].includes(
                u.hostname,
              ) &&
              value.length <= 260,
            "Use public Cloudinary or Unsplash HTTPS photo links",
          );
          return u.href;
        }),
      ),
    ];
  }
  if (d.names) {
    const pairs = Object.entries(d.names);
    check(
      pairs.length <= 10 &&
        pairs.every(
          ([lang, value]) =>
            /^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(lang) &&
            typeof value === "string" &&
            value.length <= 80,
        ),
      "Check translated names",
    );
    record.names = Object.fromEntries(pairs);
  }
  return record;
}
export function profiles(db, agent) {
  db.exec(`CREATE TABLE IF NOT EXISTS ticker_settings(id INTEGER PRIMARY KEY,body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS business_profiles(
 id TEXT PRIMARY KEY, owner TEXT UNIQUE REFERENCES accounts(id), version TEXT, draft TEXT,
 published TEXT, city TEXT, status TEXT, updated INTEGER);
 CREATE INDEX IF NOT EXISTS listing_city ON business_profiles(city);
 CREATE TABLE IF NOT EXISTS listing_views(id TEXT,day INTEGER,views INTEGER,PRIMARY KEY(id,day));`);
  const read = (owner) =>
    db
      .prepare(
        "SELECT id,draft,status,published FROM business_profiles WHERE owner=?",
      )
      .get(owner);
  return async function action(user, d) {
    if (d.action === "public") {
      check(cityNames.includes(d.city));
      return db
        .prepare(
          "SELECT b.id,b.published,(SELECT o.id FROM offers o WHERE o.owner=b.owner AND o.state='live' AND o.starts<=? AND o.ends>? ORDER BY o.starts DESC LIMIT 1) AS offer FROM business_profiles b JOIN accounts a ON a.id=b.owner LEFT JOIN shops s ON s.owner=b.owner WHERE b.city=? AND b.published IS NOT NULL AND a.enabled AND COALESCE(s.active,1)=1 ORDER BY b.updated DESC LIMIT 250",
        )
        .all(Date.now(), Date.now(), d.city)
        .map((r) => ({
          id: r.id,
          offerId: r.offer,
          ...JSON.parse(r.published),
        }));
    }
    check(user, "Sign in required");
    if (d.action === "queue" || d.action === "review") {
      check(user.role === "reviewer", "Reviewer access required");
      if (d.action === "review")
        write(db, () => {
          check(
            typeof d.version === "string" && typeof d.approve === "boolean",
          );
          const row = db
            .prepare(
              "SELECT * FROM business_profiles WHERE version=? AND status='pending'",
            )
            .get(d.version);
          check(
            row && row.owner !== user.id,
            "Refresh before reviewing this revision",
          );
          const p = JSON.parse(row.draft);
          if (d.approve) {
            db.prepare(
              "UPDATE business_profiles SET published=?,city=?,status='approved' WHERE id=?",
            ).run(
              JSON.stringify({ ...p, sponsored: d.sponsored === true }),
              p.city,
              row.id,
            );
          } else
            db.prepare(
              "UPDATE business_profiles SET status='changes requested' WHERE id=?",
            ).run(row.id);
          db.prepare("INSERT INTO events VALUES(?,?,?,?)").run(
            user.id,
            d.approve ? "profile approved" : "profile returned",
            row.id,
            Date.now(),
          );
        });
      return db
        .prepare(
          "SELECT version,draft FROM business_profiles WHERE status='pending' ORDER BY updated LIMIT 50",
        )
        .all()
        .map((r) => ({ version: r.version, ...JSON.parse(r.draft) }));
    }
    if (d.action === "describe")
      return agent.run(user, "describe", { text: d.text, consent: d.consent });
    if (d.action === "submit") {
      const p = validateProfile(d);
      db.prepare(
        `INSERT INTO business_profiles(id,owner,version,draft,status,updated) VALUES(?,?,?,?,'pending',?)
    ON CONFLICT(owner) DO UPDATE SET version=excluded.version,draft=excluded.draft,status='pending',updated=excluded.updated`,
      ).run(randomUUID(), user.id, randomUUID(), JSON.stringify(p), Date.now());
    } else if (d.action === "unpublish")
      db.prepare(
        "UPDATE business_profiles SET published=NULL,status='private',version=NULL WHERE owner=?",
      ).run(user.id);
    else if (d.action === "view") {
      check(typeof d.id === "string");
      const row = db
        .prepare(
          "SELECT owner FROM business_profiles WHERE id=? AND published IS NOT NULL",
        )
        .get(d.id);
      if (row && row.owner !== user.id) {
        db.prepare(
          "INSERT INTO listing_views VALUES(?,?,1) ON CONFLICT(id,day) DO UPDATE SET views=views+1",
        ).run(d.id, Math.floor(Date.now() / 86400000));
      }
      return {};
    } else check(d.action === "mine");
    const row = read(user.id);
    if (!row) return null;
    const visits =
      db
        .prepare("SELECT SUM(views) n FROM listing_views WHERE id=? AND day>=?")
        .get(row.id, Math.floor(Date.now() / 86400000) - 29).n || 0;
    return {
      status: row.status,
      live: !!row.published,
      draft: JSON.parse(row.draft),
      visits,
    };
  };
}
