import { seal, unseal } from "../security/vault.mjs";
import { createHash } from "node:crypto";
import { check } from "../storage/sqlite.mjs";
const day = 86400000;
export const catalog = {
  azure: {
    name: "Azure Translator",
    keys: ["AZURE_TRANSLATOR_KEY", "AZURE_TRANSLATOR_REGION"],
    types: ["translation"],
    characters: 1900000,
  },
  google: {
    name: "Google Cloud Translation",
    keys: ["GOOGLE_TRANSLATE_API_KEY"],
    types: ["translation"],
    characters: 450000,
  },
  groq: {
    name: "Groq",
    keys: ["GROQ_API_KEY"],
    types: ["translation", "planning", "interface", "writing"],
  },
  gemini: {
    name: "Gemini",
    keys: ["GEMINI_API_KEY"],
    types: [
      "translation",
      "planning",
      "interface",
      "writing",
      "speech",
      "media",
    ],
  },
  cloudflare: {
    name: "Cloudflare Workers AI",
    keys: ["CLOUDFLARE_AI_TOKEN", "CLOUDFLARE_ACCOUNT_ID"],
    types: ["translation", "planning", "interface", "writing"],
  },
  openrouter: {
    name: "OpenRouter · free models",
    keys: ["OPENROUTER_API_KEY"],
    types: ["translation", "planning", "interface", "writing"],
  },
  azureVoice: {
    name: "Azure Neural Speech",
    keys: ["AZURE_SPEECH_KEY", "AZURE_SPEECH_REGION"],
    types: ["speech"],
    characters: 450000,
  },
  googleVoice: {
    name: "Google Cloud Speech",
    keys: ["GOOGLE_TTS_API_KEY"],
    types: ["speech"],
    characters: 900000,
  },
};
const ids = Object.keys(catalog);
const defaults = {
  order: [
    "azure",
    "google",
    "groq",
    "azureVoice",
    "googleVoice",
    "gemini",
    "cloudflare",
    "openrouter",
  ],
  automatic: true,
  verified: {},
  limits: {},
  markup: 100,
};
export function category(route) {
  if (["scan", "assist"].includes(route)) return "media";
  if (["package", "suggest", "order", "concierge"].includes(route))
    return "planning";
  if (["speech", "interface"].includes(route)) return route;
  return ["interpret", "meaning", "translate"].includes(route)
    ? "translation"
    : "writing";
}
export function freePolicy(db, env, clock) {
  db.exec(`CREATE TABLE IF NOT EXISTS ai_settings (id INTEGER PRIMARY KEY, body TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ai_events (id TEXT PRIMARY KEY, category TEXT NOT NULL, units INTEGER NOT NULL);`);
  const scope = "jetgo:groq:1";
  function stored() {
    return db.prepare("SELECT body FROM ai_settings WHERE id=2").get()?.body;
  }
  function groqKey() {
    const entry = stored();
    if (!entry) return env.GROQ_API_KEY;
    try {
      return unseal(
        env.JETGO_VAULT_KEY,
        scope,
        Buffer.from(entry, "base64"),
      ).toString();
    } catch {
      return "";
    }
  }
  function credential(d) {
    check(
      d.id === "groq" &&
        typeof d.body === "string" &&
        /^gsk_[a-zA-Z0-9_-]{24,200}$/.test(d.body),
      "Enter a valid Groq API key.",
    );
    check(!read().verified.groq, "Disable Groq and save first.");
    const value = seal(
      env.JETGO_VAULT_KEY,
      scope,
      Buffer.from(d.body),
    ).toString("base64");
    db.prepare(
      "INSERT INTO ai_settings(id,body) VALUES(2,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body",
    ).run(value);
  }
  function fingerprint(id) {
    const values = catalog[id].keys.map((k) =>
      (id === "groq" ? groqKey() : env[k])?.trim(),
    );
    if (!values.every(Boolean)) return "";
    if (id === "cloudflare" && !/^[a-f0-9]{32}$/i.test(values[1])) return "";
    if (id.startsWith("azure") && !/^[a-z0-9]{2,40}$/.test(values[1]))
      return "";
    return createHash("sha256")
      .update(JSON.stringify([id, ...values]))
      .digest("hex");
  }
  function read() {
    const stored = db.prepare("SELECT body FROM ai_settings WHERE id=1").get();
    return stored ? JSON.parse(stored.body) : defaults;
  }
  function live(id, p) {
    return !!fingerprint(id) && p.verified[id] === fingerprint(id);
  }
  function save(d) {
    let p;
    try {
      p = JSON.parse(d.body);
    } catch {}
    check(
      p &&
        typeof p.automatic === "boolean" &&
        Array.isArray(p.order) &&
        p.order.length === ids.length &&
        ids.every((k) => p.order.includes(k)) &&
        Array.isArray(p.enabled) &&
        p.enabled.every((id) => ids.includes(id)) &&
        Number.isInteger(p.markup) &&
        p.markup >= 0 &&
        p.markup <= 500,
      "Check provider settings.",
    );
    const previous = read(),
      verified = {},
      limits = {};
    for (const id of ids) {
      const daily = p.limits?.[id];
      check(
        Number.isInteger(daily) && daily >= 1 && daily <= 10000,
        "Set daily limits between 1 and 10000.",
      );
      limits[id] = daily;
      if (p.enabled.includes(id)) {
        check(
          fingerprint(id),
          "Missing or invalid configuration for " + catalog[id].name,
        );
        check(
          live(id, previous) || d.consent === true,
          "Verify the free-only plan and disabled paid overages first.",
        );
        verified[id] = fingerprint(id);
      }
    }
    const next = {
      order: p.order,
      automatic: p.automatic,
      verified,
      limits,
      markup: p.markup,
    };
    db.prepare(
      "INSERT INTO ai_settings(id,body) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body",
    ).run(JSON.stringify(next));
  }
  function limit(id, p) {
    return (
      p.limits[id] ?? (id === "openrouter" ? 45 : id === "gemini" ? 100 : 300)
    );
  }
  function state() {
    const p = read();
    const enabled = p.order.filter((id) => live(id, p));
    const has = (type) =>
      enabled.some((id) => catalog[id].types.includes(type));
    return {
      ai: has("planning"),
      translate: has("translation"),
      gemini: enabled.includes("gemini"),
      speech: has("speech"),
      providers: enabled.map((id) => catalog[id].name),
    };
  }
  function candidates(type, preferred, only) {
    const p = read();
    const list = p.order.filter(
      (id) =>
        live(id, p) &&
        catalog[id].types.includes(type) &&
        (!only || id === only),
    );
    if (preferred && list.includes("gemini"))
      list.unshift(...list.splice(list.indexOf("gemini"), 1));
    return p.automatic ? list : list.slice(0, 1);
  }
  function counts(id, now) {
    return db
      .prepare(
        "SELECT count(*) calls, min(stamp) firstcall FROM usage_log WHERE provider=? AND stamp>?",
      )
      .get(id, now - day);
  }
  function units(id, now) {
    return db
      .prepare(
        "SELECT coalesce(sum(e.units),0) total FROM ai_events e JOIN usage_log u ON e.id=u.id WHERE u.provider=? AND u.stamp>?",
      )
      .get(id, now - 31 * day).total;
  }
  function until(id) {
    return (
      db.prepare("SELECT until FROM cooldown WHERE provider=?").get(id)
        ?.until || 0
    );
  }
  function guard(id, user, type, size) {
    const now = clock(),
      p = read();
    check(live(id, p), "Free provider disabled.");
    const pause = until(
      type === "speech" && id === "gemini" ? "gemini:speech" : id,
    );
    check(
      pause <= now,
      "Quota paused. Try again after " + new Date(pause).toISOString(),
    );
    const count = counts(id, now);
    if (count.calls >= limit(id, p))
      check(
        false,
        "Daily AI limit reached. Next slot after " +
          new Date(count.firstcall + day).toISOString(),
      );
    if (catalog[id].characters)
      check(
        units(id, now) + size <= catalog[id].characters,
        "Free character quota reached (rolling 31 days).",
      );
    if (user.role === "reviewer") return;
    const minute = db
      .prepare("SELECT count(*) n FROM usage_log WHERE provider=? AND stamp>?")
      .get(id, now - 60000);
    check(
      minute.n < 5,
      "Request limit reached. Wait a minute before retrying.",
    );
    const account = db
      .prepare(
        "SELECT count(*) n,min(u.stamp) oldest FROM usage_log u JOIN ai_events e ON u.id=e.id WHERE u.owner=? AND e.category=? AND u.stamp>? AND u.status IN ('ok','unmetered','reserved')",
      )
      .get(user.id, type, now - day);
    if (
      account.n >=
      {
        translation: 60,
        speech: 30,
        media: 10,
        planning: 20,
        writing: 20,
        interface: 100,
      }[type]
    )
      check(
        false,
        "Account " +
          type +
          " limit reached. Next slot after " +
          new Date(account.oldest + day).toISOString(),
      );
  }
  function report() {
    const p = read(),
      now = clock();
    return {
      automatic: p.automatic,
      markup: p.markup,
      paid: false,
      groqStored: !!stored(),
      vaultReady: /^[\w-]{43}$/.test(env.JETGO_VAULT_KEY?.trim() || ""),
      providers: p.order.map((id) => {
        const { name, keys, types, characters } = catalog[id],
          count = counts(id, now),
          enabled = live(id, p),
          daily = limit(id, p);
        const rows = db
          .prepare(
            "SELECT u.status, e.category, count(*) n, max(u.stamp) latest FROM usage_log u LEFT JOIN ai_events e ON u.id=e.id WHERE u.provider=? AND u.stamp>? GROUP BY u.status,e.category ORDER BY latest DESC",
          )
          .all(id, now - day);
        return {
          id,
          name,
          keys,
          types,
          configured: !!fingerprint(id),
          enabled,
          daily,
          calls: count.calls,
          reset: count.firstcall ? count.firstcall + day : 0,
          characters,
          used: characters ? units(id, now) : 0,
          until: until(id),
          voiceUntil: id === "gemini" ? until("gemini:speech") : 0,
          rows,
        };
      }),
    };
  }
  return { state, save, credential, groqKey, guard, candidates, report, read };
}
