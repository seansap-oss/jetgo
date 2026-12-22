import { cityNames } from "../journey/markets.mjs";
import { networks } from "../journey/atlas.mjs";
import { check, write } from "../storage/sqlite.mjs";
import { randomUUID } from "node:crypto";
const hosts = [
  ...Object.values(networks).flat(),
  "fb.watch",
  "threads.net",
  "threads.com",
  "x.com",
  "twitter.com",
  "weibo.com",
  "pinterest.com",
  "pin.it",
  "reddit.com",
  "vimeo.com",
  "res.cloudinary.com",
  "images.unsplash.com",
];
function link(raw, cover = false) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    check(false, "Enter a complete HTTPS link");
  }
  check(
    u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      (cover
        ? ["res.cloudinary.com", "images.unsplash.com"].includes(u.hostname)
        : hosts.some((h) => u.hostname === h || u.hostname.endsWith("." + h))),
    "Use a supported social link or a Cloudinary media URL",
  );
  return u.href;
}
// Separate reserved rooms reuse the message retention and reporting infrastructure.
// Only city publications and their public replies can enter this projection.
export function stories(db, d, user, now = Date.now()) {
  check(cityNames.includes(d.city));
  const room = "story:city:" + d.city,
    uid = user?.id || "",
    day = 86400000,
    start = Math.floor((now + 28800000) / day) * day - 28800000;
  const run = (q, ...args) => db.prepare(q).run(...args),
    get = (q, ...args) => db.prepare(q).get(...args);
  if (d.action !== "read")
    write(db, () => {
      check(uid, "Sign in required");
      const add = (channel, body) =>
        run(
          "INSERT INTO messages VALUES(?,?,?,?,?,?)",
          randomUUID(),
          uid,
          channel,
          null,
          body,
          now,
        );
      if (d.action === "publish") {
        check(
          d.name?.trim() && d.name.length <= 90 && (d.text || "").length <= 350,
          "Enter a title and a short caption",
        );
        check(
          get(
            "SELECT count(*) n FROM messages WHERE sender=? AND room LIKE 'story:city:%' AND stamp>=?",
            uid,
            start,
          ).n < 5,
          "Five posts per day. Try again tomorrow.",
        );
        add(
          room,
          JSON.stringify({
            name: d.name.trim(),
            url: link(d.url),
            text: d.text || "",
            photo: d.photo ? link(d.photo, true) : "",
          }),
        );
        return;
      }
      const m = get(
        "SELECT sender FROM messages WHERE room=? AND id=? AND body<>''",
        room,
        d.id,
      );
      check(
        m &&
          !get(
            "SELECT 1 FROM blocked WHERE (owner=? AND peer=?) OR (owner=? AND peer=?)",
            m.sender,
            uid,
            uid,
            m.sender,
          ),
        "Post unavailable",
      );
      if (d.action === "remove") {
        check(m.sender === uid || user.role === "reviewer");
        run("UPDATE messages SET body='' WHERE id=?", d.id);
      } else if (d.action === "report")
        run("INSERT OR IGNORE INTO reports VALUES(?,?,?)", uid, d.id, now);
      else {
        const channel = "story:" + d.action + ":" + d.id;
        if (d.action === "like") {
          if (
            !run("DELETE FROM messages WHERE room=? AND sender=?", channel, uid)
              .changes
          )
            add(channel, "+");
        } else {
          check(
            d.action === "comment" && d.text?.trim() && d.text.length <= 240,
            "Use up to 240 characters",
          );
          check(
            get(
              "SELECT count(*) n FROM messages WHERE room LIKE 'story:comment:%' AND sender=? AND stamp>=?",
              uid,
              start,
            ).n < 30,
            "Daily reply limit reached",
          );
          add(channel, d.text.trim());
        }
      }
    });
  const rows = db
    .prepare(
      `SELECT m.id,a.handle,m.body,m.stamp FROM messages m JOIN accounts a ON a.id=m.sender WHERE a.enabled AND m.room=? AND m.body<>'' AND m.stamp>? AND (m.stamp<? OR (m.stamp=? AND m.id<?)) AND NOT EXISTS(SELECT 1 FROM blocked b WHERE (b.owner=? AND b.peer=m.sender) OR (b.owner=m.sender AND b.peer=?)) AND (SELECT count(*) FROM reports r WHERE r.subject=m.id)<3 ORDER BY m.stamp DESC,m.id DESC LIMIT 24`,
    )
    .all(
      room,
      now - 30 * day,
      d.updated ?? now + 1,
      d.updated ?? now + 1,
      d.cursor || "",
      uid,
      uid,
    );
  if (!rows.length) return [];
  const reacts = db
    .prepare(
      `SELECT m.room,m.body,a.handle FROM messages m JOIN accounts a ON a.id=m.sender WHERE a.enabled AND m.room IN (SELECT 'story:like:'||id FROM messages WHERE room=? UNION ALL SELECT 'story:comment:'||id FROM messages WHERE room=?) AND NOT EXISTS(SELECT 1 FROM blocked b WHERE (b.owner=? AND b.peer=m.sender) OR (b.owner=m.sender AND b.peer=?)) ORDER BY m.stamp DESC LIMIT 1000`,
    )
    .all(room, room, uid, uid);
  return rows.map(({ id, handle, body, stamp }) => {
    const likes = reacts.filter((x) => x.room === "story:like:" + id);
    return {
      id,
      stamp,
      handle,
      ...JSON.parse(body),
      likes: likes.length,
      liked: likes.some((x) => x.handle === user?.handle),
      comments: reacts
        .filter((x) => x.room === "story:comment:" + id)
        .slice(0, 20),
    };
  });
}
