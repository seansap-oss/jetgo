import { randomUUID, randomBytes } from "node:crypto";
import { check, write } from "../storage/sqlite.mjs";
import { schema } from "./schema.mjs";
import {
  plans,
  areas,
  languages,
  categories,
  subset,
  hour,
  localDay,
  localHour,
  audienceBand,
  localize,
} from "./policy.mjs";

function label(value, length = 80) {
  check(
    typeof value === "string" &&
      value.trim().length &&
      value.length <= length &&
      !/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/u.test(value),
    "Invalid text",
  );
  return value.trim();
}
function number(n, min, max) {
  check(Number.isSafeInteger(n) && n >= min && n <= max, "Number out of range");
  return n;
}
function videoLink(value) {
  if (!value) return null;
  const raw = label(value, 500);
  check(
    /^https:\/\/(www\.)?(instagram\.com|tiktok\.com|douyin\.com|bilibili\.com)\/[\w./-]+$/.test(
      raw,
    ),
    "Use a direct video URL without tracking parameters",
  );
  return raw;
}

export function marketplace(db, requireRole, clock = Date.now) {
  schema(db);
  const get = (sql, ...values) => db.prepare(sql).get(...values);
  const run = (sql, ...values) => db.prepare(sql).run(...values);
  const all = (sql, ...values) => db.prepare(sql).all(...values);
  const log = (actor, action, subject) =>
    run("INSERT INTO events VALUES (?,?,?,?)", actor, action, subject, clock());
  const base = `SELECT o.*,s.venue,s.area FROM offers o JOIN shops s ON s.owner=o.owner
    JOIN accounts a ON a.id=s.owner WHERE s.active AND a.enabled`;
  const active = " AND o.state='live' AND o.starts<=? AND o.ends>?";
  function merchant(token) {
    const { id } = requireRole(token, "merchant");
    const shop = get("SELECT * FROM shops WHERE owner=? AND active", id);
    check(shop, "Shop unavailable");
    return shop;
  }
  function settings(id) {
    const pref = get("SELECT * FROM preferences WHERE traveler=?", id);
    const enabled = !!pref?.consent && pref.until > clock();
    return {
      languages: pref ? JSON.parse(pref.languages) : ["en"],
      area: enabled ? pref.area : null,
      categories: enabled ? JSON.parse(pref.categories) : [],
      until: enabled ? pref.until : 0,
      enabled,
    };
  }
  function preferences(token, input) {
    const { id } = requireRole(token, "traveler");
    if (!input) return settings(id);
    const langs = subset(input.languages, languages, 3);
    if (input.languageOnly === true) {
      run(
        `INSERT INTO preferences VALUES(?,?,NULL,'[]',0,0)
        ON CONFLICT(traveler) DO UPDATE SET languages=excluded.languages`,
        id,
        JSON.stringify(langs),
      );
      return settings(id);
    }
    const enabled = input.enabled === true;
    if (enabled)
      check(
        areas.includes(input.area) || input.area === "shanghai",
        "Select a pilot neighborhood",
      );
    const interests = enabled ? subset(input.categories, categories) : [];
    write(db, () => {
      run(
        "INSERT OR REPLACE INTO preferences VALUES(?,?,?,?,?,?)",
        id,
        JSON.stringify(langs),
        enabled ? input.area : null,
        JSON.stringify(interests),
        enabled ? clock() + 4 * hour : 0,
        Number(enabled),
      );
      log(id, enabled ? "alerts-on" : "alerts-off", "nearby");
    });
    return settings(id);
  }
  function create(token, input) {
    const shop = merchant(token);
    check(
      categories.includes(input.category) &&
        ["pickup", "table", "visit"].includes(input.service),
    );
    const starts = number(
      input.starts,
      clock() - 24 * hour,
      clock() + 30 * 24 * hour,
    );
    const ends = number(
      input.ends,
      Math.max(clock(), starts) + 1,
      starts + 7 * 24 * hour,
    );
    const id = randomUUID();
    const copy = { zh: label(input.copy?.zh) };
    for (const lang of languages)
      if (input.copy[lang]) copy[lang] = label(input.copy[lang]);
    run(
      "INSERT INTO offers VALUES(?,?,?,?,?,?,?,?,?,?,?,'pending',NULL)",
      id,
      shop.owner,
      input.category,
      input.service,
      JSON.stringify(copy),
      number(input.price, 1, 10000000),
      number(input.discount, 1, 99),
      starts,
      ends,
      number(input.capacity, 1, 5000),
      videoLink(input.video),
    );
    return id;
  }
  function review(token, id, approve, translations = {}) {
    const actor = requireRole(token, "reviewer");
    write(db, () => {
      const row = get(
        "SELECT * FROM offers WHERE id=? AND state='pending'",
        id,
      );
      check(row && row.owner !== actor.id, "No pending offer");
      const copy = JSON.parse(row.copy);
      for (const lang of languages.filter((v) => v !== "zh"))
        if (translations[lang]) copy[lang] = label(translations[lang]);
      const state = approve === true ? "live" : "rejected";
      if (state === "live")
        check(
          copy.en && row.ends > clock(),
          "Check English wording and expiry",
        );
      run(
        "UPDATE offers SET state=?,copy=?,reviewer=? WHERE id=?",
        state,
        JSON.stringify(copy),
        actor.id,
        id,
      );
      log(actor.id, state, id);
    });
  }
  function browse(area, langs = ["en"]) {
    check(!area || areas.includes(area));
    subset(langs, languages, 3);
    return all(
      base + active + " AND (? IS NULL OR s.area=?) ORDER BY o.rowid DESC",
      clock(),
      clock(),
      area || null,
      area || null,
    ).map((o) => localize(o, langs));
  }
  function inbox(token) {
    const { id } = requireRole(token, "traveler");
    const pref = settings(id);
    if (!pref.enabled) return [];
    return all(
      base +
        active +
        ` AND (s.area=? OR (?='shanghai' AND s.area IN ('jingan','huangpu','pudong','Shanghai'))) AND EXISTS (SELECT 1 FROM deliveries d
      WHERE d.offer=o.id AND d.traveler=? AND d.delivered>=?) ORDER BY o.rowid DESC`,
      clock(),
      clock(),
      pref.area,
      pref.area,
      id,
      pref.until - 4 * hour,
    )
      .filter((o) => pref.categories.includes(o.category))
      .map((o) => localize(o, pref.languages));
  }
  function campaign(token, id, send = false) {
    const shop = merchant(token);
    return write(db, () => {
      const now = clock(),
        day = localDay(now, shop.area);
      const offer = get(
        base + active + " AND o.id=? AND o.owner=? AND remaining>0",
        now,
        now,
        id,
        shop.owner,
      );
      check(offer, "Offer not available");
      const used = get(
        `SELECT count(*) AS n FROM deliveries d JOIN offers o ON o.id=d.offer
        WHERE o.owner=? AND d.day=?`,
        shop.owner,
        day,
      ).n;
      const limit = Math.max(0, plans[shop.plan] - used);
      const eligible = ` FROM preferences p JOIN accounts t ON t.id=p.traveler WHERE p.consent AND t.enabled
        AND p.until>? AND (p.area=? OR (p.area='shanghai' AND ? IN ('jingan','huangpu','pudong','Shanghai') AND ? IN ('premium','custom')))
        AND EXISTS (SELECT 1 FROM json_each(p.categories) WHERE value=?)
        AND NOT EXISTS (SELECT 1 FROM deliveries d JOIN offers o ON d.offer=o.id
          WHERE d.traveler=p.traveler AND (d.offer=? OR (o.owner=? AND d.day=?)))
        AND (SELECT count(*) FROM deliveries d WHERE d.traveler=p.traveler AND d.day=?)<2`;
      const args = [
        now,
        shop.area,
        shop.area,
        shop.plan,
        offer.category,
        id,
        shop.owner,
        day,
        day,
      ];
      const band = audienceBand(get("SELECT count(*) n" + eligible, ...args).n);
      if (send) {
        check(
          localHour(now, shop.area) >= 7 && localHour(now, shop.area) < 21,
          "Quiet hours at destination (21:00 to 07:00)",
        );
        check(limit > 0, "Daily limit reached");
        check(
          !get("SELECT 1 FROM events WHERE action='send' AND subject=?", id),
          "Already sent",
        );
        run(
          "INSERT INTO deliveries SELECT ?,p.traveler,?,?" +
            eligible +
            " ORDER BY random() LIMIT ?",
          id,
          now,
          day,
          ...args,
          limit,
        );
        log(shop.owner, "send", id);
      }
      return { band, plan: shop.plan, cap: plans[shop.plan], submitted: send };
    });
  }

  function reserve(token, id, quantity) {
    const { id: traveler } = requireRole(token, "traveler");
    number(quantity, 1, 8);
    return write(db, () => {
      const offer = get(base + active + " AND o.id=?", clock(), clock(), id);
      check(offer, "Offer expired or unavailable");
      const existing = get(
        "SELECT * FROM reservations WHERE offer=? AND traveler=? AND state!='cancelled'",
        id,
        traveler,
      );
      if (existing) {
        check(
          existing.quantity === quantity,
          "Already reserved a different quantity",
        );
        return existing.code;
      }
      check(
        run(
          "UPDATE offers SET remaining=remaining-? WHERE id=? AND remaining>=?",
          quantity,
          id,
          quantity,
        ).changes,
        "Not enough places",
      );
      const code = randomBytes(10).toString("hex").toUpperCase();
      run(
        "INSERT INTO reservations VALUES(?,?,?,?,'reserved')",
        code,
        id,
        traveler,
        quantity,
      );
      return code;
    });
  }
  function transition(token, code, cancel) {
    const actor = requireRole(token, cancel ? "traveler" : "merchant");
    write(db, () => {
      const row = get(
        `SELECT r.*,o.owner,o.ends,o.state AS status FROM reservations r JOIN offers o ON o.id=r.offer
        WHERE r.code=? AND r.state='reserved'`,
        code,
      );
      check(
        row && (cancel ? row.traveler : row.owner) === actor.id,
        "Reservation unavailable",
      );
      if (cancel)
        run(
          "UPDATE offers SET remaining=remaining+? WHERE id=?",
          row.quantity,
          row.offer,
        );
      else {
        merchant(token);
        check(row.ends > clock() && row.status === "live", "Offer expired");
      }
      run(
        "UPDATE reservations SET state=? WHERE code=?",
        cancel ? "cancelled" : "redeemed",
        code,
      );
      log(actor.id, cancel ? "cancel" : "redeem", row.offer);
    });
  }
  function dashboard(token) {
    const actor = requireRole(token);
    if (actor.role === "reviewer")
      return {
        pending: all(base + " AND state='pending'").map((o) => ({
          ...o,
          copy: JSON.parse(o.copy),
        })),
      };
    if (actor.role === "merchant") {
      const shop = merchant(token);
      return {
        shop,
        offers: all(
          `SELECT o.*,EXISTS(SELECT 1 FROM events WHERE action='send' AND subject=o.id) sent,
          coalesce((SELECT sum(quantity) FROM reservations WHERE offer=o.id AND state='reserved'),0) reserved
          FROM offers o WHERE owner=? ORDER BY rowid DESC`,
          actor.id,
        ).map((o) => ({ ...o, copy: JSON.parse(o.copy) })),
      };
    }
    const pref = settings(actor.id);
    const bookings = all(
      `SELECT r.code,r.quantity,r.state AS status,o.*,s.area,s.venue FROM reservations r
      JOIN offers o ON r.offer=o.id JOIN shops s ON o.owner=s.owner
      WHERE r.traveler=? AND r.state!='cancelled' ORDER BY r.rowid DESC`,
      actor.id,
    ).map((o) => ({
      ...localize(o, pref.languages),
      code: o.code,
      quantity: o.quantity,
      status: o.status,
    }));
    return { preferences: pref, inbox: inbox(token), bookings };
  }
  function cleanup() {
    run(
      "UPDATE preferences SET consent=0,area=NULL,categories='[]',until=0 WHERE consent AND until<=?",
      clock(),
    );
    run("DELETE FROM deliveries WHERE delivered<?", clock() - 8 * 24 * hour);
  }
  return {
    browse,
    preferences,
    create,
    review,
    campaign,
    inbox,
    reserve,
    dashboard,
    cleanup,
    cancel: (token, code) => transition(token, code, true),
    redeem: (token, code) => transition(token, code, false),
    operator: {
      shop(owner, venue, area, plan = "basic") {
        check(areas.includes(area) && Object.hasOwn(plans, plan));
        check(
          get("SELECT id FROM accounts WHERE id=? AND role='merchant'", owner),
        );
        run(
          "INSERT INTO shops(owner,venue,area,plan) VALUES (?,?,?,?)",
          owner,
          label(venue),
          area,
          plan,
        );
      },
    },
  };
}
