import { copyFileSync } from "node:fs";
for (const name of ["ort.wasm.bundle.min.mjs", "ort-wasm-simd-threaded.wasm"])
  copyFileSync(
    "node_modules/onnxruntime-web/dist/" + name,
    "dist/client/voicekit/" + name,
  );
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, unlinkSync, readdirSync } from "node:fs";
const directory = "dist/client/voicekit/";
const manifest = {};
const stride = 1024 * 1024;
for (const file of readdirSync(directory)) {
  if (!/\.(?:wasm|onnx)$/.test(file) && file !== "dict.json") continue;
  const bytes = readFileSync(directory + file);
  const parts = [];
  for (let i = 0; i < bytes.length; i += stride) {
    const piece = bytes.subarray(i, i + stride);
    const hash = createHash("sha256").update(piece).digest("hex");
    writeFileSync(directory + hash + ".bin", piece);
    parts.push([i, piece.length, hash]);
  }
  manifest[file] = { size: bytes.length, parts };
  unlinkSync(directory + file);
}
writeFileSync(
  directory + "chunks.js",
  "export default " + JSON.stringify(manifest) + ";\n",
);
