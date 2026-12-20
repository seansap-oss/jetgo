import { sources } from "./cards.mjs";
const extras =
  "af am as az ba be bg bo br bs ca ceb co cs cy dv dz eo et eu fi ga gd gl gn gu ha haw hmn hr hu hy ig is jv ka kk km kn ku ky la lo lt lv mg mi mk ml mn mr mt my ne no ny om or pa ps qu sa sd si sk sl sm sn so sq sr su sw tg tk tt ug uz xh yi yo zu yue zh".split(
    " ",
  );
const names = new Intl.DisplayNames(["en"], { type: "language" });
export const inputLanguages = [
  ...sources.map(([code, title]) => [code, title]),
  ...extras
    .filter((code) => !sources.some((row) => row[0] === code))
    .map((code) => [code, names.of(code) || code]),
  ["auto", "Detect language · any other language"],
];
