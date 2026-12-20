import test from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../modules/storage/sqlite.mjs";
import { application } from "../modules/jetgo/app.mjs";
import { aiAgent, estimate } from "../modules/jetgo/agent.mjs";
import { partners } from "../modules/jetgo/partners.mjs";
import { community } from "../modules/community/service.mjs";
import { cityNames, regions, areaLabels } from "../modules/journey/china.mjs";
import { cities } from "../modules/journey/plan.mjs";
function setup(t) {
  const db = openDatabase();
  application(db, {});
  for (const id of ["alice", "bob", "editor"])
    db.prepare("INSERT INTO accounts VALUES(?,?,?, ?,?,1)").run(
      id,
      id,
      "",
      "",
      id === "editor" ? "reviewer" : "traveler",
    );
  t.after(() => db.close());
  return db;
}
const admin = { role: "reviewer", id: "editor" },
  member = { role: "traveler", id: "alice" };
test("Mandarin replies require a named target and use Groq by default", async (t) => {
  const requests = [];
  const agent = aiAgent(setup(t), { GROQ_API_KEY: "fixture" }, undefined,
    async (url, init) => {
      requests.push(JSON.parse(init.body));
      return { ok: true, json: async () => ({
        choices: [{ message: { content: "Wait here." } }],
        usage: { prompt_tokens: 15, completion_tokens: 3 }
      }) };
    });
  const input = { text: "在这里等。", consent: true, fromMandarin: true };
  for (const lang of ["auto", "zh", "unknown"])
    await assert.rejects(agent.run(member, "translate", { ...input, lang }));
  assert.equal(await agent.run(member, "translate", { ...input, lang: "en" }), "Wait here.");
  assert.equal(requests.length, 1);
  assert.match(requests[0].messages[0].content, /from Mandarin Chinese into English/);
  assert.equal(agent.report()[0].price, 0);
});
test("all mainland regions have destination options shared with the planner", () => {
  assert.equal(regions.length, 31);
  assert.ok(cityNames.length > 330);
  assert.equal(new Set(cityNames).size, cityNames.length);
  for (const n of cityNames) {
    assert.ok(cities[n].length);
    assert.ok(areaLabels[n]);
  }
});
test("travelers cannot read a different city’s listings in the current city", (t) => {
  const s = community(setup(t));
  s.action(member, "board", {
    city: "Beijing",
    action: "post",
    name: "Bag",
    price: 20,
  });
  assert.equal(s.action(member, "board", { city: "Beijing" }).length, 1);
  assert.equal(s.action(member, "board", { city: "Shanghai" }).length, 0);
  s.action(member, "chat", { city: "Beijing", action: "send", text: "Hello" });
  assert.equal(s.action(member, "chat", { city: "Beijing" }).list.length, 1);
  assert.equal(s.action(member, "chat", { city: "Shanghai" }).list.length, 0);
});
test("admin contact permissions and opt-out suppression", async (t) => {
  const desk = partners(setup(t), { report: () => [], run: () => 123 });
  await assert.rejects(desk(member, {}));
  const contact = {
    action: "save",
    name: "Test",
    category: "Hotel",
    area: "Beijing",
    contact: "test@example.com",
    stage: "Lead",
    consent: "Unknown",
    notes: "",
  };
  const {
    contacts: [{ id }],
  } = await desk(admin, contact);
  await assert.rejects(desk(admin, { action: "draft", id }));
  await desk(admin, { ...contact, id, consent: "Opted in" });
  assert.equal(await desk(admin, { action: "draft", id }), 123);
  await desk(admin, { ...contact, id, consent: "Opted out" });
  await assert.rejects(desk(admin, { ...contact, consent: "Opted in" }));
});
test("Groq first, no silent fallback, cooldown persists and user cannot select Gemini without a tier", async (t) => {
  const db = setup(t),
    calls = [];
  let now = Date.now();
  const agent = aiAgent(
    db,
    { GROQ_API_KEY: "fixture", GEMINI_API_KEY: "fixture" },
    async () => {},
    async (url) => {
      calls.push(url);
      return {
        ok: false,
        status: 429,
        headers: new Headers({ "retry-after": "120" }),
      };
    },
    () => now,
  );
  const data = { lang: "en", text: "test", consent: true };
  await assert.rejects(
    agent.run(member, "translate", { ...data, premium: true }),
    /tier/,
  );
  await assert.rejects(agent.run(member, "translate", data), /quota/);
  now += 90000;
  await assert.rejects(agent.run(member, "translate", data), /paused/);
  assert.equal(calls.length, 1);
  assert.ok(calls[0].startsWith("https://api.groq.com/"));
});
test("Gemini token accounting quotes double estimated model cost, never charges free users", async (t) => {
  const db = setup(t);
  const agent = aiAgent(
    db,
    { GEMINI_API_KEY: "fixture" },
    async () => {},
    async () => ({
      ok: true,
      json: async () => ({
        usageMetadata: { promptTokenCount: 100, totalTokenCount: 125 },
        candidates: [{ content: { parts: [{ text: "你好" }] } }],
      }),
    }),
  );
  assert.equal(
    await agent.run(admin, "translate", {
      lang: "auto",
      text: "hello",
      premium: true,
      consent: true,
    }),
    "你好",
  );
  const [r] = agent.report();
  assert.equal(r.cost, 62500);
  assert.equal(r.price, 125000);
  assert.equal(estimate("groq", 100, 25).priceNanoUSD, 0);
});
test("no external calls after 5 requests in a rolling minute", async (t) => {
  let count = 0;
  const agent = aiAgent(
    setup(t),
    { GROQ_API_KEY: "fixture" },
    async () => {},
    async () => {
      count++;
      return {
        ok: true,
        json: async () => ({
          choices: [{ message: { content: "hello" } }],
          usage: { prompt_tokens: 1, completion_tokens: 1 },
        }),
      };
    },
  );
  const call = () =>
    agent.run(member, "translate", { lang: "en", text: "test", consent: true });
  for (let i = 0; i < 5; i++) await call();
  await assert.rejects(call(), /minute/);
  assert.equal(count, 5);
});
