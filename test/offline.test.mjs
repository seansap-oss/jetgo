import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import cards from "../modules/translation/mandarin.json" with { type: "json" };
import index from "../modules/translation/audio-index.json" with { type: "json" };
import { openDatabase } from "../modules/storage/sqlite.mjs";
import { mediaReady, authorizeMedia } from "../modules/jetgo/media.mjs";
import { partners } from "../modules/jetgo/partners.mjs";
test("Every phrase has an indexed MPEG clip and a unique written card", () => {
  const data = readFileSync("web/public/mandarin-v1.mp3");
  assert.equal(new Set(cards.map((r) => r[2])).size, 521);
  assert.equal(index.length, cards.length + 1);
  assert.equal(index.at(-1), data.length);
  for (const [i, row] of cards.entries()) {
    assert.ok(row.length === 4 && row.every(Boolean));
    assert.ok(index[i + 1] - index[i] > 1000);
    assert.equal(data.toString("ascii", index[i], index[i] + 3), "ID3");
  }
});
test("Media permits require a configured account, limit uploads and omit the secret", () => {
  const db = openDatabase();
  const env = {
    CLOUDINARY_CLOUD_NAME: "test",
    CLOUDINARY_API_KEY: "public",
    CLOUDINARY_API_SECRET: "private-secret",
    CLOUDINARY_SIGNED_PRESET: "limited",
  };
  assert.equal(mediaReady({}), false);
  const call = () => authorizeMedia(db, env, { id: "test" }, "image");
  for (let i = 0; i < 6; i++)
    assert.ok(!JSON.stringify(call()).includes(env.CLOUDINARY_API_SECRET));
  assert.throws(call, /limit/);
  db.close();
});
test("Group draft uses opted-in sectors, excludes individual names and addresses", async () => {
  const db = openDatabase();
  const admin = { id: "test", role: "reviewer" };
  const partner = partners(db, { report: () => [], run: (u, t, d) => d.text });
  const {
    contacts: [row],
  } = await partner(admin, {
    action: "save",
    category: "Hotel",
    contact: "sample@example.org",
    name: "Private Hotel Name",
    consent: "Opted in",
    area: "Beijing",
    notes: "",
    stage: "Lead",
  });
  const d = { action: "groupDraft", ids: [row.id], consent: true };
  const brief = await partner(admin, d);
  assert.match(brief, /Hotel/);
  assert.doesNotMatch(brief, /Private Hotel Name|@/);
  await partner(admin, { ...row, action: "save", consent: "Opted out" });
  await assert.rejects(partner(admin, d));
  db.close();
});
