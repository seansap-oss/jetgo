import test from "node:test";
import assert from "node:assert/strict";
import { aiAgent } from "../modules/jetgo/agent.mjs";
import { openDatabase } from "../modules/storage/sqlite.mjs";
import { body } from "../modules/security/schema.mjs";
import { catalog } from "../modules/jetgo/free.mjs";
const admin = { role: "reviewer", id: "operator" },
  user = { id: "customer", role: "traveler" };
const data = {
  text: "A table for two",
  lang: "en",
  target: "it",
  reference: "en",
  consent: true,
};
const json = { translation: "Un tavolo per due", reference: data.text };
function setup(t, request) {
  const db = openDatabase();
  t.after(() => db.close());
  const env = Object.fromEntries(
    Object.values(catalog).flatMap((c) =>
      c.keys.map((k) => [
        k,
        k.endsWith("REGION")
          ? "eastus"
          : k.endsWith("ID")
            ? "a".repeat(32)
            : "test-secret",
      ]),
    ),
  );
  let time = Date.now();
  const agent = aiAgent(db, env, undefined, request, () => time);
  const status = () => agent.control(admin, { action: "status" });
  async function enable(ids, automatic = true, consent = true, limit = 100) {
    const list = (await status()).providers.map((p) => p.id);
    return agent.control(admin, {
      action: "save",
      consent,
      body: JSON.stringify({
        automatic,
        enabled: ids,
        order: [...ids, ...list.filter((k) => !ids.includes(k))],
        markup: 100,
        limits: Object.fromEntries(list.map((id) => [id, limit])),
      }),
    });
  }
  return { agent, env, db, enable, status, advance: (n) => (time += n) };
}
test("No approval means no network, no account elevation, and no secrets in reports", async (t) => {
  let count = 0;
  const { agent, env, status, enable } = setup(t, async () => {
    count++;
  });
  assert.equal(agent.state.translate, false);
  await assert.rejects(agent.run(user, "interpret", data), /verified/);
  await assert.rejects(
    agent.control(user, { action: "status" }),
    /Administrator/,
  );
  assert.throws(
    () => body("aiControl", { action: "save", body: "{}" }),
    /password/,
  );
  await assert.rejects(enable(["gemini"], true, false), /Verify/);
  await enable(["gemini"]);
  assert.equal(agent.state.gemini, true);
  assert.ok(!JSON.stringify(await status()).includes("test-secret"));
  env.GEMINI_API_KEY = "replacement";
  assert.equal(agent.state.gemini, false);
  assert.equal(count, 0);
});
test("429 switches from Groq to Gemini, honors retry-after, and separates account quotas", async (t) => {
  const calls = [];
  const { agent, enable, status, advance, db } = setup(t, async (url, init) => {
    calls.push(url);
    if (url.includes("groq"))
      return new Response("", {
        status: 429,
        headers: { "Retry-After": "125" },
      });
    assert.equal(init.headers["x-goog-api-key"], "test-secret");
    return Response.json({
      candidates: [{ content: { parts: [{ text: JSON.stringify(json) }] } }],
    });
  });
  await enable(["groq", "gemini"]);
  assert.equal((await agent.run(user, "interpret", data)).provider, "gemini");
  assert.equal(calls.length, 2);
  assert.ok((await status()).providers[0].until);
  advance(61000);
  await agent.run(user, "interpret", data);
  assert.equal(calls.length, 3);
  advance(70000);
  await agent.run(user, "interpret", data);
  assert.equal(calls.length, 5);
  assert.equal(
    db.prepare("SELECT count(*) n FROM usage_log WHERE status='paused'").get()
      .n,
    2,
  );
  assert.equal(
    db
      .prepare("SELECT count(*) n FROM usage_log WHERE status='unmetered'")
      .get().n,
    3,
  );
});
test("Invalid output, provider-specific caps and disabling failover", async (t) => {
  const { agent, enable, advance } = setup(t, async (url) =>
    url.includes("groq")
      ? Response.json({ choices: [{ message: { content: "{}" } }] })
      : Response.json({
          candidates: [
            { content: { parts: [{ text: JSON.stringify(json) }] } },
          ],
        }),
  );
  await enable(["groq", "gemini"], false, true, 1);
  await assert.rejects(agent.run(user, "interpret", data), /invalid response/);
  await assert.rejects(agent.run(user, "interpret", data), /Daily/);
  await enable(["groq", "gemini"], true, true, 1);
  assert.equal((await agent.run(user, "interpret", data)).provider, "gemini");
  advance(86400001);
  assert.equal((await agent.run(user, "interpret", data)).provider, "gemini");
});
test("Dedicated translation, speech and LLM adapters use fixed endpoints, normalized output and free routes", async (t) => {
  const calls = [];
  const { agent, enable, status } = setup(t, async (url, init) => {
    calls.push(url);
    assert.equal(init.redirect, "error");
    if (url.includes("microsofttranslator"))
      return Response.json([
        { translations: [{ to: "it", text: json.translation }] },
      ]);
    if (url.includes("translation.googleapis"))
      return Response.json({
        data: { translations: [{ translatedText: json.translation }] },
      });
    if (url.includes("speech.microsoft"))
      return new Response(new Uint8Array([1, 2, 3, 4]));
    if (url.includes("texttospeech")) {
      const wav = Buffer.alloc(48);
      wav.write("RIFF");
      wav.write("WAVEfmt ", 8);
      wav.writeUInt32LE(16, 16);
      wav.writeUInt16LE(1, 20);
      wav.writeUInt16LE(1, 22);
      wav.writeUInt32LE(24000, 24);
      wav.writeUInt16LE(16, 34);
      wav.write("data", 36);
      wav.writeUInt32LE(4, 40);
      return Response.json({ audioContent: wav.toString("base64") });
    }
    const b = JSON.parse(init.body);
    if (url.includes("openrouter")) assert.equal(b.model, "openrouter/free");
    else assert.ok(url.includes("cloudflare.com"));
    return Response.json({
      choices: [{ message: { content: JSON.stringify(json) } }],
    });
  });
  for (const id of [
    "azure",
    "google",
    "openrouter",
    "cloudflare",
    "azureVoice",
    "googleVoice",
  ]) {
    await enable([id]);
    const audio = id.endsWith("Voice");
    const r = await agent.run(
      admin,
      audio ? "speech" : "interpret",
      audio ? { ...data, lang: "it", premium: true } : data,
    );
    assert.equal(r.provider, id);
    if (audio) assert.equal(Buffer.from(r.pcm, "base64").length, 4);
    else assert.equal(r.translation, json.translation);
    assert.equal((await status()).providers[0].calls, 1);
  }
  assert.equal(calls.length, 6);
});
test("Gemini speech throttling leaves verified free text available for travelers", async (t) => {
  const { agent, enable, status } = setup(t, async (url) =>
    url.includes("tts")
      ? new Response("", { status: 429 })
      : Response.json({
          candidates: [
            { content: { parts: [{ text: JSON.stringify(json) }] } },
          ],
        }),
  );
  await enable(["gemini"]);
  await assert.rejects(
    agent.run(admin, "speech", { ...data, lang: "it", premium: true }),
    /paused/i,
  );
  assert.ok((await status()).providers[0].voiceUntil);
  assert.equal(
    (await agent.run(user, "interpret", { ...data, premium: true })).provider,
    "gemini",
  );
});

test("Admin may use all site calls while traveler and provider guards remain", async (t) => {
  const { agent, enable, advance } = setup(t, async () =>
    Response.json({
      choices: [{ message: { content: JSON.stringify(json) } }],
    }),
  );
  await enable(["groq"], true, true, 100);
  for (let i = 0; i < 60; i++) {
    if (i % 5 === 0) advance(61000);
    await agent.run(user, "interpret", data);
  }
  advance(61000);
  await assert.rejects(
    agent.run(user, "interpret", data),
    /Account translation/,
  );
  for (let i = 0; i < 40; i++) await agent.run(admin, "interpret", data);
  await assert.rejects(agent.run(admin, "interpret", data), /Daily AI/);
});
test("A single encrypted Groq credential requires verification and never appears in reports", async (t) => {
  const key = "gsk_" + "x".repeat(45);
  let used;
  const { env, db, agent, enable } = setup(t, async (url, opts) => {
    used = opts.headers.Authorization;
    return Response.json({
      choices: [{ message: { content: JSON.stringify(json) } }],
    });
  });
  env.JETGO_VAULT_KEY = Buffer.alloc(32, 5).toString("base64url");
  const d = { action: "credential", id: "groq", body: key };
  assert.throws(() => body("aiControl", d), /password/);
  await assert.rejects(agent.control(user, d), /Administrator/);
  const status = await agent.control(admin, d);
  assert.ok(status.groqStored);
  assert.ok(!JSON.stringify(status).includes(key));
  assert.ok(
    !db
      .prepare("SELECT body FROM ai_settings WHERE id=2")
      .get()
      .body.includes(key),
  );
  assert.equal(agent.state.translate, false);
  await enable(["groq"]);
  await agent.run(admin, "interpret", data);
  assert.equal(used, "Bearer " + key);
  await assert.rejects(agent.control(admin, d), /Disable/);
});

test("Concierge uses approved planning quota and cannot request paid usage", async (t) => {
  const { agent, enable } = setup(t, async () =>
    Response.json({ choices: [{ message: { content: "Visit the market." } }] }),
  );
  const input = {
    text: "What can I do?",
    lang: "en",
    consent: true,
    city: "Chatuchak",
  };
  await assert.rejects(agent.run(user, "concierge", input), /No verified/);
  await enable(["groq"], true, true, 1);
  await assert.rejects(
    agent.run(user, "concierge", { ...input, premium: true }),
  );
  await assert.rejects(
    agent.run(user, "concierge", { ...input, consent: false }),
  );
  assert.equal(await agent.run(user, "concierge", input), "Visit the market.");
  await assert.rejects(agent.run(user, "concierge", input), /Daily AI/);
});
