import * as ort from "./ort.wasm.bundle.min.mjs";
import { G2P } from "./g2p.js";
import { loadTextToSpeech, loadVoiceStyle, isValidLang } from "./super.js";
ort.env.wasm.numThreads = 1;
import manifest from "./chunks.js";
let total = 0;
async function asset(path) {
  const name = path.split("/").pop(),
    { size, parts } = manifest[name];
  const output = new Uint8Array(size);
  let next = 0;
  async function fetchPart() {
    while (next < parts.length) {
      const [offset, length, hash] = parts[next++];
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          const response = await fetch(hash + ".bin", {
            cache: attempt ? "reload" : "force-cache",
            signal: AbortSignal.timeout(45000),
          });
          if (!response.ok) throw Error("Voice file unavailable");
          const data = await response.arrayBuffer();
          const digest = new Uint8Array(
            await crypto.subtle.digest("SHA-256", data),
          );
          if (
            data.byteLength !== length ||
            Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join(
              "",
            ) !== hash
          )
            throw Error("Incomplete voice file");
          output.set(new Uint8Array(data), offset);
          total += length;
          self.postMessage({ loaded: Math.floor(total / 1000000) });
          break;
        } catch (error) {
          if (attempt === 3) throw error;
          await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        }
      }
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(4, parts.length) }, fetchPart),
  );
  return output;
}
const options = { executionProviders: ["wasm"], enableCpuMemArena: false };
const json = async (path) => (await fetch(path)).json();
let engine;
async function load(thai) {
  ort.env.wasm.wasmBinary = await asset("ort-wasm-simd-threaded.wasm");
  if (thai) {
    const [{ vocab }, dict, session] = await Promise.all([
      json("config.json"),
      asset("dict.json").then((bytes) =>
        JSON.parse(new TextDecoder().decode(bytes)),
      ),
      asset("paradee_thai_int8.onnx").then((data) =>
        ort.InferenceSession.create(data, options),
      ),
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
    loadTextToSpeech(".", options, null, asset),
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
    self.postMessage({ preparing: true });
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
