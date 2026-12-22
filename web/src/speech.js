import neural from "./neural.json";
import {
  baseLanguage,
  pickVoice,
  speechLocale,
  spokenText,
} from "../../modules/translation/travel.mjs";
import { normalize } from "../../modules/translation/cards.mjs";
import phrases from "../../modules/translation/mandarin.json";
import offsets from "../../modules/translation/audio-index.json";
import files from "./voices.json";
let active;
export function stopSpeech() {
  window.dispatchEvent(new Event("jetgo-stop-audio"));
  const old = active;
  active = null;
  if (!old) return;
  clearTimeout(old.timer);
  old.controller.abort();
  if (old.audio) {
    old.audio.pause();
    if (old.audio.src.startsWith("blob:")) URL.revokeObjectURL(old.audio.src);
  }
  if (old.utterance) window.speechSynthesis?.cancel();
}
function failure(job, lang) {
  if (job !== active) return;
  stopSpeech();
  if (job.onFailure) return job.onFailure(lang);
  const el = document.createElement("div");
  el.role = "alert";
  el.className = "voiceAlert";
  el.textContent =
    "Audio unavailable (" +
    lang +
    "). Check sound and install a matching speech voice in device settings, or use Show large.";
  (document.querySelector("dialog[open]") || document.body).append(el);
  setTimeout(() => el.remove(), 6500);
}
async function clip(index, signal) {
  const path = "/mandarin-v1.mp3",
    start = offsets[index],
    end = offsets[index + 1];
  const cached = await window.caches?.match(path).catch(() => null);
  const response =
    cached ||
    (await fetch(path, {
      headers: { Range: "bytes=" + start + "-" + (end - 1) },
      signal,
    }));
  if (!response.ok) throw Error();
  const file = await response.blob();
  return response.status === 206 ? file : file.slice(start, end, "audio/mpeg");
}
export async function speak(text, language = "zh-CN", speed = 1, onFailure) {
  stopSpeech();
  document.querySelector(".voiceAlert")?.remove();
  const job = { onFailure, controller: new AbortController() };
  active = job;
  const code = baseLanguage(language),
    lang = speechLocale(language);
  let preferred;
  try {
    preferred = localStorage.getItem("jetgo-voice-" + code);
  } catch {}
  const synth = window.speechSynthesis;
  const finish = () => {
    if (job === active) stopSpeech();
  };
  const fail = () => failure(job, lang);
  const index =
    code === "zh"
      ? phrases.findIndex((p) => normalize(p[2]) === normalize(text))
      : -1;
  const file =
    files[code + ":" + text] ||
    Object.entries(files).find(
      ([k]) =>
        k.startsWith(code + ":") &&
        normalize(k.slice(code.length + 1)) === normalize(text),
    )?.[1];
  if (!preferred && file && neural.includes(file)) {
    try {
      const cached = await window.caches?.match(file).catch(() => null);
      if (active !== job) return;
      const r =
        cached || (await fetch(file, { signal: job.controller.signal }));
      if (!r.ok || !r.headers.get("content-type")?.startsWith("audio/"))
        throw Error();
      const blob = await r.blob();
      if (active !== job) return;
      const a = new Audio(URL.createObjectURL(blob));
      job.audio = a;
      a.playbackRate = speed;
      a.onended = finish;
      await a.play();
      if (!cached && window.caches)
        window.caches
          .open("jetgo-neural-v22")
          .then((cache) =>
            cache.put(
              file,
              new Response(blob, { headers: { "Content-Type": "audio/mpeg" } }),
            ),
          )
          .catch(() => {});
      return;
    } catch {
      if (job !== active) return;
      if (job.audio) {
        URL.revokeObjectURL(job.audio.src);
        job.audio = null;
      }
    }
  }
  let tried = false;
  async function fallback() {
    if (active !== job) return;
    clearTimeout(job.timer);
    if (tried) return;
    if (!file && index < 0) return fail();
    tried = true;
    if (index < 0 && !onFailure) {
      const info = document.createElement("div");
      info.role = "status";
      info.className = "voiceAlert";
      info.textContent = "Basic audio · No matching device voice available.";
      (document.querySelector("dialog[open]") || document.body).append(info);
      setTimeout(() => info.remove(), 3000);
    }
    job.timer = setTimeout(fail, 10000);
    try {
      let blob = null;
      if (index >= 0) {
        try {
          blob = await clip(index, job.controller.signal);
        } catch (err) {
          if (!file) throw err;
        }
      }
      if (job !== active) return;
      const a = new Audio(blob ? URL.createObjectURL(blob) : file);
      job.audio = a;
      a.playbackRate = speed;
      a.onended = finish;
      a.onerror = fail;
      await a.play();
      clearTimeout(job.timer);
    } catch {
      fail();
    }
  }
  try {
    if (!synth || !window.SpeechSynthesisUtterance) return fallback();
    if (
      index >= 0 &&
      (await window.caches?.match("/mandarin-v1.mp3").catch(() => null))
    )
      return fallback();
    if (job !== active) return;
    if (!pickVoice(synth.getVoices(), lang, preferred) && !file && index < 0)
      await new Promise((resolve) => {
        synth.addEventListener?.("voiceschanged", resolve, {
          once: true,
          signal: job.controller.signal,
        });
        setTimeout(resolve, 900);
      });
    if (job !== active) return;
    const voices = synth.getVoices(),
      voice = pickVoice(
        voices.filter((v) => navigator.onLine || v.localService !== false),
        lang,
        preferred,
      );
    if (!voice && (voices.length || file || index >= 0)) return fallback();
    const u = new SpeechSynthesisUtterance(spokenText(text, code));
    job.utterance = u;
    u.lang = voice?.lang || lang;
    if (voice) u.voice = voice;
    u.rate = speed === 1 && ["it", "vi", "th"].includes(code) ? 0.94 : speed;
    u.onstart = () => clearTimeout(job.timer);
    u.onend = () => {
      if (!tried) finish();
    };
    u.onerror = fallback;
    job.timer = setTimeout(() => {
      if (job === active) {
        u.onend = null;
        u.onerror = null;
        synth.cancel();
        fallback();
      }
    }, 6000);
    synth.resume();
    synth.speak(u);
  } catch {
    fallback();
  }
}
