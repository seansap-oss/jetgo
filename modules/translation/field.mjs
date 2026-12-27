import rows from "./field.json" with { type: "json" };
export const topics = ["Essentials", ...new Set(rows.map((r) => r[0]))];
export function travelCourse(guide) {
  const index = ["JP", "TH", "VN", "LA", "KH"].indexOf(guide.code);
  if (index < 0) throw new Error("Unknown course");
  return [
    ...guide.phrases.map((p) => ["Essentials", p.en, p.local, p.roman]),
    ...rows.map((r) => [r[0], r[1], r[2 + index], ""]),
  ];
}
