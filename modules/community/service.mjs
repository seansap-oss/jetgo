import { cityNames } from "../journey/china.mjs";
import { check, write } from "../storage/sqlite.mjs";
import { validate } from "../journey/plan.mjs";
import { randomUUID } from "node:crypto";
const plans = { free: 10, plus: 50, premium: 200, custom: 500 };
const day = 86400000;
function line(s, n = 500) {
  check(
    typeof s === "string" && s.trim() && s.length <= n,
    "Enter a shorter, nonempty message",
  );
  return s.trim();
}
export function community(db, clock = Date.now) {
  db.exec(`
 CREATE TABLE IF NOT EXISTS journeys(id TEXT PRIMARY KEY, owner TEXT REFERENCES accounts(id), body TEXT NOT NULL,updated INTEGER);
 CREATE TABLE IF NOT EXISTS memberships(owner TEXT PRIMARY KEY REFERENCES accounts(id),tier TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS messages(id TEXT PRIMARY KEY,sender TEXT REFERENCES accounts(id),room TEXT,recipient TEXT REFERENCES accounts(id),body TEXT,stamp INTEGER);
 CREATE INDEX IF NOT EXISTS chat_time ON messages(sender,stamp);
 CREATE TABLE IF NOT EXISTS blocked(owner TEXT REFERENCES accounts(id),peer TEXT REFERENCES accounts(id),PRIMARY KEY(owner,peer));
 CREATE TABLE IF NOT EXISTS shares(id TEXT PRIMARY KEY,owner TEXT REFERENCES accounts(id),recipient TEXT REFERENCES accounts(id),note TEXT,lat REAL,lng REAL,stamp INTEGER,until INTEGER,UNIQUE(owner,recipient));
 CREATE TABLE IF NOT EXISTS listings(id TEXT PRIMARY KEY,owner TEXT REFERENCES accounts(id),name TEXT,price INTEGER,stamp INTEGER);
 CREATE TABLE IF NOT EXISTS reports(reporter TEXT,subject TEXT,stamp INTEGER,PRIMARY KEY(reporter,subject));`);
  const run = (q, ...args) => db.prepare(q).run(...args),
    get = (q, ...args) => db.prepare(q).get(...args),
    all = (q, ...args) => db.prepare(q).all(...args);
  const blocked = (a, b) =>
    get(
      "SELECT 1 FROM blocked WHERE (owner=? AND peer=?) OR (owner=? AND peer=?)",
      a,
      b,
      b,
      a,
    );
  if (
    !db
      .prepare("PRAGMA table_info(listings)")
      .all()
      .some((c) => c.name === "city")
  )
    db.exec(
      "ALTER TABLE listings ADD COLUMN city TEXT NOT NULL DEFAULT 'Shanghai'",
    );
  function cleanup() {
    run("DELETE FROM shares WHERE until<=?", clock());
    run("DELETE FROM messages WHERE stamp<?", clock() - 30 * day);
    run("DELETE FROM listings WHERE stamp<?", clock() - 7 * day);
  }
  function action(user, route, d) {
    const city = d.city || "Shanghai";
    check(cityNames.includes(city));
    const uid = user.id,
      now = clock();
    const tier =
      user.role === "merchant"
        ? "plus"
        : get("SELECT tier FROM memberships WHERE owner=?", uid)?.tier ||
          "free";
    const traveler = user.role === "traveler";
    const find = (name) => {
      const p = get(
        "SELECT id,role FROM accounts WHERE handle=? AND enabled AND role!='reviewer'",
        line(name, 40).toLowerCase(),
      );
      check(p && p.id !== uid, "Check the other account name");
      return p;
    };
    const start = Math.floor((now + 8 * 3600000) / day) * day - 8 * 3600000;
    const left = () =>
      plans[tier] -
      get(
        "SELECT count(*) n FROM messages WHERE sender=? AND stamp>=?",
        uid,
        start,
      ).n;
    if (route === "trips") {
      check(traveler);
      if (d.action === "save") {
        const err = validate(d.trip);
        check(!err, err);
        const body = JSON.stringify(d.trip);
        check(body.length <= 30000, "Trip too large");
        const id = d.id || randomUUID();
        if (d.id)
          check(
            run(
              "UPDATE journeys SET body=?,updated=? WHERE id=? AND owner=?",
              body,
              now,
              id,
              uid,
            ).changes,
            "Trip unavailable",
          );
        else {
          check(
            get("SELECT count(*) n FROM journeys WHERE owner=?", uid).n < 25,
            "Remove an older trip first",
          );
          run("INSERT INTO journeys VALUES(?,?,?,?)", id, uid, body, now);
        }
        return id;
      }
      if (d.action === "delete")
        run("DELETE FROM journeys WHERE owner=? AND id=?", uid, d.id);
      return all(
        "SELECT id,body FROM journeys WHERE owner=? ORDER BY updated DESC",
        uid,
      ).map((row) => ({ id: row.id, trip: JSON.parse(row.body) }));
    }
    check(
      traveler || user.role === "merchant",
      "Use a traveler or merchant account",
    );
    if (route === "buddy") {
      check(traveler, "Traveler accounts only");
      if (d.action === "update") {
        check(
          Number.isFinite(d.point?.lat) &&
            Math.abs(d.point.lat) <= 90 &&
            Number.isFinite(d.point.lng) &&
            Math.abs(d.point.lng) <= 180,
        );
        const changed = run(
          `UPDATE shares SET lat=?,lng=?, stamp=? WHERE id=? AND owner=? AND until>? AND lat IS NOT NULL
       AND recipient IN (SELECT id FROM accounts WHERE enabled=1)`,
          Number(d.point.lat.toFixed(3)),
          Number(d.point.lng.toFixed(3)),
          now,
          line(d.id, 60),
          uid,
          now,
        );
        check(changed.changes, "Location sharing has stopped");
      }
      if (d.action === "stop")
        run(
          "DELETE FROM shares WHERE id=? AND (owner=? OR recipient=?)",
          d.id,
          uid,
          uid,
        );
      if (d.action === "share") {
        const p = find(d.handle);
        check(
          p.role === "traveler" && !blocked(uid, p.id),
          "Recipient unavailable",
        );
        check(
          [1, 5, 60, 1440, 43200, 525600].includes(d.minutes),
          "Choose a sharing period",
        );
        let lat = null,
          lng = null;
        if (d.point) {
          check(
            Number.isFinite(d.point.lat) &&
              Math.abs(d.point.lat) <= 90 &&
              Number.isFinite(d.point.lng) &&
              Math.abs(d.point.lng) <= 180,
          );
          lat = Number(d.point.lat.toFixed(3));
          lng = Number(d.point.lng.toFixed(3));
        }
        run(
          "INSERT OR REPLACE INTO shares VALUES(?,?,?,?,?,?,?,?)",
          randomUUID(),
          uid,
          p.id,
          line(d.note, 140),
          lat,
          lng,
          now,
          now + d.minutes * 60000,
        );
      }
      return all(
        `SELECT s.id,a.handle AS sender,b.handle AS recipient,s.note,s.lat,s.lng,s.stamp,s.until FROM shares s JOIN accounts a ON s.owner=a.id JOIN accounts b ON s.recipient=b.id WHERE (s.owner=? OR s.recipient=?) AND until>? AND a.enabled AND b.enabled ORDER BY stamp DESC`,
        uid,
        uid,
        now,
      );
    }
    if (route === "board") {
      if (d.action === "post") {
        check(
          traveler &&
            Number.isSafeInteger(d.price) &&
            d.price >= 0 &&
            d.price <= 5000,
          "Enter a whole price up to ¥5,000",
        );
        check(
          get("SELECT count(*) n FROM listings WHERE owner=?", uid).n < 5,
          "Five active items maximum",
        );
        run(
          "INSERT INTO listings VALUES(?,?,?,?,?,?)",
          randomUUID(),
          uid,
          line(d.name, 100),
          d.price,
          now,
          city,
        );
      }
      if (d.action === "remove")
        run("DELETE FROM listings WHERE id=? AND owner=?", d.id, uid);
      return all(
        `SELECT l.id,a.handle,l.price,l.name,l.stamp FROM listings l JOIN accounts a ON a.id=l.owner WHERE a.enabled AND l.stamp>? AND l.city=? AND NOT EXISTS(SELECT 1 FROM blocked b WHERE (b.owner=? AND b.peer=l.owner) OR (b.peer=? AND b.owner=l.owner)) ORDER BY l.stamp DESC LIMIT 80`,
        now - 7 * day,
        city,
        uid,
        uid,
      );
    }
    check(route === "chat");
    if (d.action === "block" || d.action === "unblock") {
      const peer = find(d.handle).id;
      if (d.action === "block")
        write(db, () => {
          run("INSERT OR IGNORE INTO blocked VALUES(?,?)", uid, peer);
          run(
            "DELETE FROM shares WHERE (owner=? AND recipient=?) OR (owner=? AND recipient=?)",
            uid,
            peer,
            peer,
            uid,
          );
        });
      else run("DELETE FROM blocked WHERE owner=? AND peer=?", uid, peer);
      return;
    }
    const room = d.room || city;
    check([city, "Insiders", "Direct"].includes(room));
    const channel =
      room === "Insiders" && city !== "Shanghai" ? "Insiders:" + city : room;
    if (room === "Insiders")
      check(
        ["premium", "custom"].includes(tier),
        "Premium group access required",
      );
    let peer = null;
    if (room === "Direct") {
      check(tier !== "free", "Direct chat requires Plus or above");
      const target = find(d.handle);
      peer = target.id;
      check(!blocked(uid, peer), "Chat unavailable");
      const other =
        target.role === "merchant"
          ? "plus"
          : get("SELECT tier FROM memberships WHERE owner=?", peer)?.tier ||
            "free";
      check(other !== "free", "Both participants need direct chat access");
      if (d.action === "send" && user.role === "merchant")
        check(
          get(
            "SELECT 1 FROM messages WHERE sender=? AND recipient=?",
            peer,
            uid,
          ),
          "Merchants can reply after a traveler initiates contact",
        );
    }
    if (d.action === "send")
      write(db, () => {
        check(left() > 0, "Daily message limit reached");
        check(
          user.role !== "merchant" || peer,
          "Merchants can reply to direct inquiries only",
        );
        run(
          "INSERT INTO messages VALUES(?,?,?,?,?,?)",
          randomUUID(),
          uid,
          channel,
          peer,
          line(d.text),
          now,
        );
      });
    const list = all(
      `SELECT m.id,a.handle,m.body,m.stamp FROM messages m JOIN accounts a ON a.id=m.sender WHERE m.room=? AND a.enabled AND m.stamp>=?
   AND (m.recipient IS NULL OR (m.sender=? AND m.recipient=?) OR (m.sender=? AND m.recipient=?))
   AND NOT EXISTS (SELECT 1 FROM blocked b WHERE (b.owner=? AND b.peer=m.sender) OR (b.peer=? AND b.owner=m.sender)) ORDER BY m.rowid DESC LIMIT 80`,
      channel,
      now - 30 * day,
      uid,
      peer,
      peer,
      uid,
      uid,
      uid,
    ).reverse();
    if (d.action === "report") {
      check(
        list.some((m) => m.id === d.id),
        "Message unavailable",
      );
      run("INSERT OR IGNORE INTO reports VALUES(?,?,?)", uid, d.id, now);
    }
    const contacts =
      tier === "free"
        ? []
        : all(
            `SELECT DISTINCT a.handle FROM messages m JOIN accounts a ON m.sender=a.id WHERE m.recipient=? AND a.enabled AND NOT EXISTS (SELECT 1 FROM blocked b WHERE (b.owner=? AND b.peer=m.sender) OR (b.peer=? AND b.owner=m.sender))`,
            uid,
            uid,
            uid,
          );
    return {
      tier,
      left: left(),
      limit: plans[tier],
      list,
      contacts,
      blocked: all(
        "SELECT a.handle FROM blocked b JOIN accounts a ON b.peer=a.id WHERE b.owner=?",
        uid,
      ),
    };
  }
  return { action, cleanup };
}
