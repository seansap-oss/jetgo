import { speechLocale } from "../translation/travel.mjs";
export function translationPlan(route, d) {
  const from =
    route === "meaning"
      ? d.source
      : route === "translate" && d.fromMandarin
        ? "zh"
        : d.lang;
  const target =
    route === "meaning"
      ? d.reference
      : route === "translate"
        ? d.fromMandarin
          ? d.lang
          : "zh"
        : d.target;
  return {
    from,
    target,
    tos: [
      ...new Set(
        [target, route === "interpret" ? d.reference : null].filter(
          (v) => v && v !== from,
        ),
      ),
    ],
  };
}
const azureCode = (k) => ({ zh: "zh-Hans", tl: "fil", no: "nb" })[k] || k;
const googleCode = (k) => (k === "zh" ? "zh-CN" : k);
export async function directTranslation(provider, env, route, d, post) {
  const { from, target, tos } = translationPlan(route, d);
  const values = new Map([[from, d.text]]);
  if (provider === "azure" && tos.length) {
    const qs = new URLSearchParams({ "api-version": "3.0" });
    if (from !== "auto") qs.set("from", azureCode(from));
    for (const k of tos) qs.append("to", azureCode(k));
    const r = await post(
      "https://api.cognitive.microsofttranslator.com/translate?" + qs,
      {
        "Ocp-Apim-Subscription-Key": env.AZURE_TRANSLATOR_KEY,
        "Ocp-Apim-Subscription-Region": env.AZURE_TRANSLATOR_REGION,
      },
      [{ Text: d.text }],
    );
    const rows = (await r.json())[0].translations;
    for (const k of tos)
      values.set(
        k,
        rows.find(
          (item) => item.to.toLowerCase() === azureCode(k).toLowerCase(),
        )?.text,
      );
  } else if (provider === "google") {
    for (const k of tos) {
      const r = await post(
        "https://translation.googleapis.com/language/translate/v2",
        { "x-goog-api-key": env.GOOGLE_TRANSLATE_API_KEY },
        {
          q: d.text,
          format: "text",
          target: googleCode(k),
          ...(from === "auto" ? {} : { source: googleCode(from) }),
        },
      );
      values.set(k, (await r.json()).data.translations[0].translatedText);
    }
  }
  if (tos.some((k) => !values.get(k)?.trim()))
    throw Error("Translation unavailable");
  return route === "interpret"
    ? JSON.stringify({
        translation: values.get(target),
        reference: values.get(d.reference) || "",
      })
    : values.get(target);
}
const azureVoices = {
  it: "Elsa",
  vi: "HoaiMy",
  th: "Premwadee",
  zh: "Xiaoxiao",
  ja: "Nanami",
  en: "Jenny",
  es: "Elvira",
  de: "Katja",
  fr: "Denise",
  ko: "SunHi",
  hi: "Swara",
  pt: "Francisca",
  ru: "Svetlana",
  nl: "Colette",
  km: "Sreymom",
  lo: "Keomany",
  id: "Gadis",
  ar: "Zariyah",
  tr: "Emel",
  sv: "Sofie",
  fi: "Noora",
  pl: "Zofia",
  da: "Christel",
  no: "Pernille",
  ta: "Pallavi",
  ms: "Yasmin",
  bn: "Nabanita",
  uk: "Polina",
  el: "Athina",
  he: "Hila",
  ro: "Alina",
};
function pcm(wav) {
  if (
    wav.toString("ascii", 0, 4) !== "RIFF" ||
    wav.toString("ascii", 8, 12) !== "WAVE"
  )
    throw Error();
  let valid = false;
  for (let i = 12; i + 8 <= wav.length;) {
    const type = wav.toString("ascii", i, i + 4),
      size = wav.readUInt32LE(i + 4);
    i += 8;
    if (i + size > wav.length) break;
    if (type === "fmt ")
      valid =
        wav.readUInt16LE(i) === 1 &&
        wav.readUInt16LE(i + 2) === 1 &&
        wav.readUInt32LE(i + 4) === 24000 &&
        wav.readUInt16LE(i + 14) === 16;
    if (type === "data" && valid)
      return wav.subarray(i, i + size).toString("base64");
    i += size + (size % 2);
  }
  throw Error();
}
export async function speechOutput(id, env, d, post) {
  const locale = { ar: "ar-SA", bn: "bn-BD" }[d.lang] || speechLocale(d.lang);
  if (id === "azureVoice") {
    const name = azureVoices[d.lang];
    if (!name) throw Error();
    const escaped = d.text
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
    const r = await post(
      "https://" +
        env.AZURE_SPEECH_REGION +
        ".tts.speech.microsoft.com/cognitiveservices/v1",
      {
        "Ocp-Apim-Subscription-Key": env.AZURE_SPEECH_KEY,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "raw-24khz-16bit-mono-pcm",
        "User-Agent": "Jetgo",
      },
      "<speak version='1.0' xml:lang='" +
        locale +
        "'><voice name='" +
        locale +
        "-" +
        name +
        "Neural'>" +
        escaped +
        "</voice></speak>",
    );
    return Buffer.from(await r.arrayBuffer()).toString("base64");
  }
  const r = await post(
    "https://texttospeech.googleapis.com/v1/text:synthesize",
    { "x-goog-api-key": env.GOOGLE_TTS_API_KEY },
    {
      input: { text: d.text },
      voice: { languageCode: locale, name: locale + "-Chirp3-HD-Aoede" },
      audioConfig: { audioEncoding: "LINEAR16", sampleRateHertz: 24000 },
    },
  );
  return pcm(Buffer.from((await r.json()).audioContent, "base64"));
}
export function alternateChat(id, env, prompt, text) {
  const router = id === "openrouter";
  return {
    url: router
      ? "https://openrouter.ai/api/v1/chat/completions"
      : "https://api.cloudflare.com/client/v4/accounts/" +
        env.CLOUDFLARE_ACCOUNT_ID +
        "/ai/v1/chat/completions",
    headers: {
      Authorization:
        "Bearer " + (router ? env.OPENROUTER_API_KEY : env.CLOUDFLARE_AI_TOKEN),
    },
    body: {
      model: router
        ? "openrouter/free"
        : "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
      ...(router ? { provider: { data_collection: "deny" } } : {}),
      messages: [
        { role: "system", content: prompt },
        { role: "user", content: text },
      ],
      max_tokens: 1600,
    },
  };
}
