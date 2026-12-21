import { digest } from "../identity/sessions.mjs";
import { randomUUID } from "node:crypto";
import { check, write } from "../storage/sqlite.mjs";
const day = 86400000;
export const chinaDay = (stamp = Date.now()) =>
  new Date(stamp + 28800000).toISOString().slice(0, 10);
const validDate = (s) =>
  typeof s === "string" &&
  /^2\d{3}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().startsWith(s);
const int = (x, max) => Number.isInteger(x) && x >= 1 && x <= max;
function line(s, max, optional = false) {
  check(
    typeof s === "string" &&
      s.length <= max &&
      (optional || s.trim()) &&
      !/[\x00-\x08\x0b-\x1f]/.test(s),
    "Check the message or listing details.",
  );
  return s.trim();
}
export function facilities(d) {
  const languages = line(d.languages ?? "", 120, true);
  const amenities = line(d.amenities ?? "", 220, true);
  const rooms = d.rooms ?? [];
  check(
    Array.isArray(rooms) &&
      rooms.length <= 6 &&
      (!rooms.length || ["bnb", "hotel", "hostel"].includes(d.type)),
    "Room types are for accommodation businesses.",
  );
  return {
    languages,
    amenities,
    rooms: rooms.map((r) => {
      check(
        r &&
          int(r.rate, 100000) &&
          int(r.stock, 500) &&
          int(r.guests, 20) &&
          validDate(r.start) &&
          validDate(r.end) &&
          r.start < r.end,
        "Check room rates, stock, guests and dates.",
      );
      return {
        name: line(r.name, 60),
        rate: r.rate,
        stock: r.stock,
        guests: r.guests,
        start: r.start,
        end: r.end,
        terms: line(r.terms, 160),
      };
    }),
  };
}
export function desk(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS desk_conversations(id TEXT PRIMARY KEY,guest TEXT REFERENCES accounts(id),host TEXT REFERENCES accounts(id),listing TEXT,title TEXT,kind TEXT,stay TEXT,status TEXT,updated INTEGER);
 CREATE INDEX IF NOT EXISTS conversation_owner ON desk_conversations(guest,host);
 CREATE INDEX IF NOT EXISTS conversation_stock ON desk_conversations(listing,status);
 CREATE TABLE IF NOT EXISTS desk_messages(id INTEGER PRIMARY KEY,thread TEXT REFERENCES desk_conversations(id),author TEXT,side TEXT,body TEXT,stamp INTEGER);
 CREATE INDEX IF NOT EXISTS message_thread ON desk_messages(thread,id);`);
  const find = (id) =>
    db.prepare("SELECT * FROM desk_conversations WHERE id=?").get(line(id, 45));
  const listing = (id) =>
    db
      .prepare(
        "SELECT b.* FROM business_profiles b JOIN accounts a ON a.id=b.owner LEFT JOIN shops s ON s.owner=b.owner WHERE b.id=? AND b.published IS NOT NULL AND a.enabled=1 AND coalesce(s.active,1)=1",
      )
      .get(line(id, 45));
  function side(row, u) {
    check(row, "Conversation unavailable.");
    if (row.guest === u.id) return "Guest";
    if (!row.host && u.role === "reviewer") return "Support";
    check(row.host === u.id, "Private conversation.");
    return "Business";
  }
  function available(id, stay) {
    const venue = listing(id);
    check(venue, "This property is offline.");
    const p = JSON.parse(venue.published);
    const room = p.rooms?.[stay.slot];
    check(
      room &&
        room.name === stay.name &&
        room.rate === stay.rate &&
        room.terms === stay.terms &&
        p.address === stay.address &&
        p.city === stay.city &&
        room.start <= stay.start &&
        room.end >= stay.end &&
        room.guests >= stay.guests,
      "The room changed. Check the listing and request again.",
    );
    const reservations = db
      .prepare(
        "SELECT stay FROM desk_conversations WHERE listing=? AND status IN ('Confirmed','Cancellation requested')",
      )
      .all(id)
      .map((x) => JSON.parse(x.stay))
      .filter((r) => r.slot === stay.slot || r.name === stay.name);
    for (
      let night = Date.parse(stay.start);
      night < Date.parse(stay.end);
      night += day
    ) {
      check(
        reservations.filter(
          (r) => Date.parse(r.start) <= night && night < Date.parse(r.end),
        ).length < room.stock,
        "No units left for these dates.",
      );
    }
  }
  function view(row, u) {
    const as = side(row, u);
    return {
      id: row.id,
      title: row.title,
      kind: row.kind,
      as,
      stay: JSON.parse(row.stay),
      status: row.status,
      updated: row.updated,
    };
  }
  function post(row, u, body) {
    const now = Date.now();
    check(
      db
        .prepare(
          "SELECT count(*) n FROM desk_messages WHERE author=? AND stamp>?",
        )
        .get(u.id, now - day).n < 100,
      "Daily message limit reached.",
    );
    db.prepare(
      "INSERT INTO desk_messages(thread,author,side,body,stamp) VALUES (?,?,?,?,?)",
    ).run(row.id, u.id, side(row, u), line(body, 600), now);
    db.prepare("UPDATE desk_conversations SET updated=? WHERE id=?").run(
      now,
      row.id,
    );
  }
  db.exec(
    "CREATE TABLE IF NOT EXISTS desk_requests(owner TEXT,key TEXT, fingerprint TEXT,thread TEXT, stamp INTEGER,PRIMARY KEY(owner,key))",
  );
  return (u, d) =>
    write(db, () => {
      if (d.action === "list") {
        return db
          .prepare(
            "SELECT * FROM desk_conversations WHERE guest=? OR host=? OR (host IS NULL AND ?='reviewer') ORDER BY updated DESC LIMIT 150",
          )
          .all(u.id, u.id, u.role)
          .map((r) => view(r, u));
      }
      let id = d.id;
      const key = d.requestKey;
      if (key) {
        check(typeof key === "string" && /^[a-f0-9-]{36}$/i.test(key));
        db.prepare("DELETE FROM desk_requests WHERE stamp<?").run(
          Date.now() - 86400000,
        );
        const last = db
          .prepare("SELECT * FROM desk_requests WHERE owner=? AND key=?")
          .get(u.id, key);
        if (last) {
          check(
            last.fingerprint === digest(JSON.stringify(d)),
            "Request key already used.",
          );
          d = { action: "read", id: last.thread };
          id = last.thread;
        }
      }
      if (d.action === "start") {
        const support = d.support === true;
        check(!support || u.role !== "reviewer", "Use the support inbox.");
        const venue = support ? null : listing(d.listing);
        check(
          support || (venue && venue.owner !== u.id),
          "Choose a published business other than your own.",
        );
        const p = venue ? JSON.parse(venue.published) : null;
        const kind = support ? "Support" : d.stay ? "Stay" : "Enquiry";
        let stay = null;
        if (kind === "Stay") {
          const { slot, start, end, guests } = d.stay;
          const r = Number.isInteger(slot) && p.rooms?.[slot];
          check(
            r &&
              validDate(start) &&
              validDate(end) &&
              start >= chinaDay() &&
              start < end &&
              Date.parse(end) - Date.parse(start) <= 31 * day &&
              int(guests, r.guests),
            "Choose valid dates up to 31 nights and check guest count.",
          );
          check(
            d.stay.rate === r.rate &&
              d.stay.name === r.name &&
              d.stay.terms === r.terms,
            "Rate or terms changed. Refresh first.",
          );
          stay = {
            slot,
            start,
            end,
            guests,
            rate: r.rate,
            total: r.rate * ((Date.parse(end) - Date.parse(start)) / day),
            name: r.name,
            terms: r.terms,
            address: p.address,
            city: p.city,
          };
          available(venue.id, stay);
        }
        const prior = db
          .prepare(
            "SELECT id FROM desk_conversations WHERE guest=? AND listing IS ? AND kind=? AND stay IS ? AND status IN ('Pending','Confirmed','Open','Cancellation requested')",
          )
          .get(
            u.id,
            venue?.id ?? null,
            kind,
            stay ? JSON.stringify(stay) : null,
          );
        id = prior?.id || randomUUID();
        if (!prior)
          db.prepare(
            "INSERT INTO desk_conversations VALUES(?,?,?,?,?,?,?,?,?)",
          ).run(
            id,
            u.id,
            venue?.owner ?? null,
            venue?.id ?? null,
            p?.name || "Jetgo support",
            kind,
            stay ? JSON.stringify(stay) : null,
            stay ? "Pending" : "Open",
            Date.now(),
          );
        if (!prior || !stay)
          post(
            find(id),
            u,
            d.body || (stay ? "Room requested · 申请预订" : ""),
          );
      }
      const row = find(id),
        as = side(row, u);
      if (d.action === "post") {
        check(
          ["Open", "Pending", "Confirmed", "Cancellation requested"].includes(
            row.status,
          ),
          "This conversation is closed.",
        );
        post(row, u, d.body);
      } else if (d.action === "update") {
        const guest = as === "Guest";
        const allowed = guest
          ? {
              Pending: ["Withdrawn"],
              Confirmed: ["Cancellation requested"],
              Open: ["Closed"],
            }
          : {
              Pending: ["Confirmed", "Declined"],
              "Cancellation requested": ["Cancelled", "Confirmed"],
              Open: ["Closed"],
            };
        check(
          allowed[row.status]?.includes(d.status),
          "This change is unavailable. Refresh the thread.",
        );
        if (d.status === "Confirmed" && row.status === "Pending") {
          const stay = JSON.parse(row.stay);
          check(stay.start >= chinaDay(), "Arrival date has passed.");
          available(row.listing, stay);
        }
        db.prepare("UPDATE desk_conversations SET status=? WHERE id=?").run(
          d.status,
          id,
        );
        post(row, u, "Status · " + d.status);
      } else check(["read", "post", "start"].includes(d.action));
      if (key && d.action !== "read")
        db.prepare("INSERT INTO desk_requests VALUES(?,?,?,?,?)").run(
          u.id,
          key,
          digest(JSON.stringify(d)),
          id,
          Date.now(),
        );
      return {
        ...view(find(id), u),
        messages: db
          .prepare(
            "SELECT id,side,body,stamp FROM desk_messages WHERE thread=? ORDER BY id DESC LIMIT 100",
          )
          .all(id)
          .reverse(),
      };
    });
}
