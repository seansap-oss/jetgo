import { check } from "../storage/sqlite.mjs";
import { sources } from "../translation/cards.mjs";
import { cities } from "./plan.mjs";
export function providers(env, request = fetch) {
  const ai = !!(env.HOP_CLAUDE_KEY && env.HOP_CLAUDE_MODEL),
    translate = !!env.HOP_GOOGLE_TRANSLATE_KEY;
  const counts = new Map();
  return {
    state: { ai, translate },
    async run(uid, route, d) {
      check(
        typeof d.text === "string" &&
          d.text.trim() &&
          d.text.length <= 400 &&
          d.consent === true,
        "Review your words before sending.",
      );
      const now = Date.now();
      const counter = counts.get(uid);
      if (!counter || counter.reset <= now)
        counts.set(uid, { reset: now + 60000, used: 0 });
      check(++counts.get(uid).used <= 10, "Try again in a minute");
      const isPlan = route === "suggest";
      if (isPlan)
        check(ai && Object.hasOwn(cities, d.city), "AI planner unavailable");
      else
        check(
          translate && sources.some((row) => row[0] === d.lang),
          "Translation unavailable",
        );
      const body = isPlan
        ? {
            model: env.HOP_CLAUDE_MODEL,
            max_tokens: 260,
            system:
              "Propose one flexible day in " +
              d.city +
              ' in the language of the request. Reply only with JSON {"suggestion":"under 350 characters of plain text","style":"coffee relax nightlife sleep in"}. Include only style words that match the request. Avoid exact prices, current events, bookings, medical or entry advice. Do not request personal data.',
            messages: [{ role: "user", content: d.text }],
          }
        : { q: d.text, source: d.lang, target: "zh-CN", format: "text" };
      let output;
      try {
        const response = await request(
          isPlan
            ? "https://api.anthropic.com/v1/messages"
            : "https://translation.googleapis.com/language/translate/v2",
          {
            method: "POST",
            redirect: "error",
            signal: AbortSignal.timeout(15000),
            headers: {
              "Content-Type": "application/json",
              ...(isPlan
                ? {
                    "anthropic-version": "2023-06-01",
                    "x-api-key": env.HOP_CLAUDE_KEY,
                  }
                : { "x-goog-api-key": env.HOP_GOOGLE_TRANSLATE_KEY }),
            },
            body: JSON.stringify(body),
          },
        );
        if (response.ok) {
          const result = await response.json();
          if (isPlan) {
            const obj = JSON.parse(result.content[0].text);
            if (
              typeof obj.suggestion === "string" &&
              typeof obj.style === "string"
            )
              output = [
                obj.suggestion.slice(0, 350),
                obj.style.slice(0, 40),
              ].join(" · ");
          } else output = result.data.translations[0].translatedText;
        }
      } catch {}
      check(
        typeof output === "string" && output.trim() && output.length < 1500,
        "No usable answer. Your original text is unchanged.",
      );
      return output;
    },
  };
}
