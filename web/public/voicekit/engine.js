import * as ort from "./ort.wasm.min.mjs";
import { G2P } from "./g2p.js";
import { loadTextToSpeech, loadVoiceStyle, isValidLang } from "./super.js";
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL("./", self.location.href).href;
const options = { executionProviders: ["wasm"], enableCpuMemArena: false };
const json = async (path) => (await fetch(path)).json();
let engine;
async function load(thai) {
  if (thai) {
    const [{ vocab }, dict, session] = await Promise.all([
      json("config.json"),
      json("dict.json"),
      ort.InferenceSession.create("paradee_thai_int8.onnx", options),
    ]);
    const g = new G2P();
    g.setDictionary(dict);
    return async (text) => {
      const phones = Array.from(g.convert(text))
        .filter((c) => Number.isInteger(vocab[c]))
        .map((c) => vocab[c]);
      if (!phones.length || phones.length > 500)
        throw Error("Shorten this phrase");
      const ids = BigInt64Array.from([0, ...phones, 0], BigInt);
      const out = await session.run({
        input_ids: new ort.Tensor("int64", ids, [1, ids.length]),
        speed: new ort.Tensor("float32", Float32Array.of(1), [1]),
      });
      return { samples: out[session.outputNames[0]].data.slice(), rate: 24000 };
    };
  }
  const [{ textToSpeech: tts }, style] = await Promise.all([
    loadTextToSpeech(".", options),
    loadVoiceStyle(["F1.json"]),
  ]);
  return async (text, lang) => {
    const { wav, duration } = await tts.call(text, lang, style, 3, 1.03);
    return {
      samples: Float32Array.from(
        wav.slice(0, Math.floor(duration[0] * tts.sampleRate)),
      ),
      rate: tts.sampleRate,
    };
  };
}
let busy = false;
self.onmessage = async ({ data: { text, lang } }) => {
  if (busy) return;
  busy = true;
  try {
    if (
      !text.trim() ||
      text.length > 240 ||
      !(lang === "th" || isValidLang(lang))
    )
      throw Error("Unsupported input");
    engine ??= await load(lang === "th");
    const audio = await engine(text, lang);
    if (
      audio.samples.length < 1000 ||
      !audio.samples.every(Number.isFinite) ||
      !audio.samples.some((v) => Math.abs(v) > 0.005)
    )
      throw Error("Empty audio");
    self.postMessage(audio, [audio.samples.buffer]);
  } catch (e) {
    self.postMessage({ error: String(e).slice(0, 180) });
  } finally {
    busy = false;
  }
};
