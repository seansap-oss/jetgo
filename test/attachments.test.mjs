import test from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../modules/storage/sqlite.mjs";
import { aiAgent } from "../modules/jetgo/agent.mjs";
import { lesson, progress, review } from "../modules/translation/lesson.mjs";
import {
  validateVideo,
  supportLink,
  assistTask,
  parseAssist,
} from "../modules/translation/attachments.mjs";
import { inputLanguages } from "../modules/translation/inputs.mjs";
function clip(seconds) {
  function box(name, b = Buffer.alloc(8)) {
    const h = Buffer.alloc(8);
    h.writeUInt32BE(b.length + 8);
    h.write(name, 4);
    return Buffer.concat([h, b]);
  }
  const mvhd = Buffer.alloc(100);
  mvhd.writeUInt32BE(1000, 12);
  mvhd.writeUInt32BE(seconds * 1000, 16);
  return Buffer.concat([
    box("ftyp"),
    box("moov", box("mvhd", mvhd)),
    box("mdat"),
  ]).toString("base64");
}
const photo = {
  kind: "image",
  text: "read",
  language: "nl",
  media: Buffer.from(
    "ffd8ffc0000b080001000101011100ffda0008010100003f0000ffd9",
    "hex",
  ).toString("base64"),
  premium: true,
  consent: true,
};
test("media request languages, MP4 duration, supported hosts and invalid outputs", () => {
  for (const [language] of inputLanguages)
    if (language !== "auto") assert.ok(assistTask({ ...photo, language }));
  assert.throws(() => parseAssist("plain"));
  validateVideo(clip(15));
  assert.throws(() => validateVideo(clip(16)));
  assert.throws(() => validateVideo("abcd"));
  const url = "https://work.weixin.qq.com/kf/service";
  assert.equal(supportLink({ JETGO_WECHAT_SUPPORT: url }), url);
  assert.equal(
    supportLink({
      JETGO_WECHAT_SUPPORT: url.replace("com/", "com.evil.test/"),
    }),
    "",
  );
});
test("server reserves media quotas by tier and releases after one rolling day", async () => {
  const db = openDatabase();
  db.exec(
    "CREATE TABLE IF NOT EXISTS memberships(owner TEXT PRIMARY KEY,tier TEXT)",
  );
  let now = 100000000,
    calls = 0;
  const agent = aiAgent(
    db,
    { GEMINI_API_KEY: "test" },
    undefined,
    async () => {
      calls++;
      return Response.json({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    meaning: "sim",
                    mandarin: "你好",
                    gloss: "Hallo",
                  }),
                },
              ],
            },
          },
        ],
      });
    },
    () => now,
  );
  const user = { id: "p" },
    video = { ...photo, kind: "video", media: clip(4) };
  await assert.rejects(agent.run(user, "assist", photo), /paid tier/);
  db.prepare("INSERT INTO memberships(owner,tier) VALUES(?,?)").run(
    "p",
    "plus",
  );
  await assert.rejects(agent.run(user, "assist", video), /plan/);
  assert.equal((await agent.run(user, "assist", photo)).gloss, "Hallo");
  await assert.rejects(agent.run(user, "assist", photo), /Attachment limit/);
  db.exec("UPDATE memberships SET tier='premium'");
  await agent.run(user, "assist", video);
  assert.equal(agent.allowances(user).videosLeft, 0);
  assert.equal(agent.allowances(user).imagesLeft, 2);
  assert.equal(calls, 2);
  now += 86400000;
  assert.equal(agent.allowances(user).videosLeft, 1);
  db.close();
});
test("lessons prioritize mistakes, space reviews and bank one streak day", () => {
  const stats = review(review({}, 1, true, 0), 2, false, 0);
  assert.equal(stats[1].due, 86400000);
  const ids = lesson([1, 2, 3, 4, 5, 6], stats, 10);
  assert.equal(ids[0], 2);
  assert.equal(new Set(ids).size, 5);
  assert.ok(!ids.includes(1));
  const p = progress({ xp: 0, rounds: 0 }, 20, new Date(2026, 1, 1));
  assert.equal(progress(p, 10, new Date(2026, 1, 1)).streak, 1);
  assert.equal(progress(p, 10, new Date(2026, 1, 2)).streak, 2);
});
