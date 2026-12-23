import { copyFileSync } from "node:fs";
for (const name of [
  "ort.wasm.min.mjs",
  "ort-wasm-simd-threaded.mjs",
  "ort-wasm-simd-threaded.wasm",
])
  copyFileSync(
    "node_modules/onnxruntime-web/dist/" + name,
    "dist/client/voicekit/" + name,
  );
