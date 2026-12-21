import { test } from "node:test";
import assert from "node:assert/strict";
import { community } from "../modules/community/service.mjs";
import { identity } from "../modules/identity/accounts.mjs";
import { openDatabase } from "../modules/storage/sqlite.mjs";
import { stories } from "../modules/community/stories.mjs";
import { body } from "../modules/security/schema.mjs";
test("City stories isolate private messages, enforce posting and moderation boundaries", (t) => {
  const db = openDatabase();
  t.after(() => db.close());
  identity(db);
  const social = community(db);
  const [a, b] = ["alice", "bob"].map((handle) => {
    db.prepare("INSERT INTO accounts VALUES(?,?,x'00',x'00',?,1)").run(
      handle,
      handle,
      "traveler",
    );
    return { id: handle, handle, role: "traveler" };
  });
  const feed = (user, action = "read", fields = {}) =>
    stories(db, body("stories", { city: "Beijing", action, ...fields }), user);
  const post = { name: "Sunrise", url: "https://www.instagram.com/reel/test/" };
  social.action(a, "chat", {
    action: "send",
    city: "Beijing",
    room: "Direct",
    handle: "bob",
    text: "secret",
  });
  assert.deepEqual(feed(), []);
  assert.throws(() => feed(null, "publish", post));
  for (const url of [
    "https://instagram.com.example.org",
    "javascript:alert(1)",
    "https://foo@instagram.com",
    "http://localhost",
  ])
    assert.throws(() => feed(a, "publish", { ...post, url }));
  const [{ id }] = feed(a, "publish", post);
  assert.equal(feed()[0].name, post.name);
  assert.deepEqual(feed(null, "read", { city: "Shanghai" }), []);
  assert.equal(
    feed(b, "comment", { id, text: "hello" })[0].comments[0].body,
    "hello",
  );
  assert.equal(feed(b, "like", { id })[0].likes, 1);
  assert.equal(feed(b, "like", { id })[0].likes, 0);
  assert.throws(() => feed(b, "remove", { id }));
  social.action(b, "chat", { action: "block", handle: "alice" });
  assert.deepEqual(feed(b), []);
  assert.equal(feed(a)[0].comments.length, 0);
  assert.deepEqual(feed(a, "remove", { id }), []);
  for (let i = 0; i < 4; i++) feed(a, "publish", post);
  assert.throws(() => feed(a, "publish", post), /Five/);
  assert.equal(social.action(a, "chat", {}).left, 9);
});

test("Feed pages are stable when timestamps match", (t) => {
  const db = openDatabase();
  t.after(() => db.close());
  identity(db);
  community(db);
  db.prepare("INSERT INTO accounts VALUES(?,?,x'00',x'00',?,1)").run(
    "u",
    "user",
    "traveler",
  );
  const now = Date.now();
  for (let i = 0; i < 30; i++)
    db.prepare("INSERT INTO messages VALUES(?,?,?,?,?,?)").run(
      String(i),
      "u",
      "story:city:Beijing",
      null,
      "{}",
      now,
    );
  const query = { action: "read", city: "Beijing" };
  const first = stories(db, query, null, now);
  const second = stories(
    db,
    { ...query, updated: now, cursor: first.at(-1).id },
    null,
    now,
  );
  assert.equal(first.length, 24);
  assert.equal(second.length, 6);
  assert.equal(new Set([...first, ...second].map((p) => p.id)).size, 30);
});
