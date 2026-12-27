export function labelExpression(mode, language) {
  const native = ["get", "name"];
  const en = [
    "coalesce",
    ["get", "name:en"],
    ["get", "name_en"],
    ["get", "name:latin"],
    native,
    "",
  ];
  const code = language.split("-")[0];
  const preferred = [
    "coalesce",
    ["get", "name:" + code],
    ["get", "name_" + code],
    en,
  ];
  if (mode === "local") return ["coalesce", native, en];
  if (mode === "english") return en;
  if (mode === "preferred") return preferred;
  return [
    "let",
    "primary",
    preferred,
    "english",
    en,
    "local",
    ["coalesce", native, ""],
    [
      "concat",
      ["var", "primary"],
      [
        "case",
        ["==", ["var", "primary"], ["var", "english"]],
        "",
        ["concat", "\n", ["var", "english"]],
      ],
      [
        "case",
        [
          "any",
          ["==", ["var", "local"], ""],
          ["==", ["var", "local"], ["var", "primary"]],
          ["==", ["var", "local"], ["var", "english"]],
        ],
        "",
        ["concat", "\n", ["var", "local"]],
      ],
    ],
  ];
}
