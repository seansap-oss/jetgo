import field from "../../modules/translation/field.json" with { type: "json" };
// Run with node web/scripts/extract-ui.mjs after adding interface copy.
// Only shipped strings can be passed to the free UI translator.
import { parse } from "@babel/parser";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { copy } from "../src/ui-copy.js";
import { asiaGuides } from "../../modules/journey/asia.mjs";
const source = new URL("../src/", import.meta.url);
const labels = new Set(Object.keys(copy.fr));
function walk(node) {
  if (!node || typeof node !== "object") return;
  if (node.type === "JSXText" || node.type === "StringLiteral") {
    const key = node.value.replace(/\s+/g, " ").trim();
    if (
      key.length <= 300 &&
      /^[A-Z][a-zA-Z]/.test(key) &&
      !/[{}<>]|https?:|www\./.test(key)
    )
      labels.add(key);
  }
  for (const k of Object.keys(node)) if (k !== "loc") walk(node[k]);
}
for (const file of readdirSync(source).filter((f) => f.endsWith(".jsx"))) {
  walk(
    parse(readFileSync(new URL(file, source), "utf8"), {
      sourceType: "module",
      plugins: ["jsx"],
    }).program,
  );
}
for (const [, prompt] of field) labels.add(prompt);
for (const g of Object.values(asiaGuides)) {
  for (const s of g.arrival) {
    labels.add(s.name);
    labels.add(s.tip);
  }
  for (const p of g.phrases) {
    labels.add(p.en);
    labels.add(p.situation);
  }
}
writeFileSync(
  new URL("../../modules/translation/interface.json", import.meta.url),
  JSON.stringify([...labels].sort(), null, 2) + "\n",
);
