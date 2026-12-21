export function reviewWarnings(input, output, reference) {
  const notices = [];
  const digits = (t) =>
    [...t.normalize("NFKC")]
      .map((c) => {
        for (const zero of [1632, 1776, 2406, 2534, 3664]) {
          const n = c.codePointAt(0) - zero;
          if (n >= 0 && n < 10) return n;
        }
        return c;
      })
      .join("")
      .match(/\d+(?:[.,]\d+)*/g)
      ?.sort()
      .join("|") || "";
  if (
    [output, reference].filter(Boolean).some((t) => digits(t) !== digits(input))
  )
    notices.push(
      "Numbers look different. Compare the amount, dates, times and quantities before showing this.",
    );
  const combined = [input, output, reference].join(" ");
  if (/\p{Sc}|\b(USD|CNY|AUD|CAD|SGD|HKD|NZD)\b|元|美元/iu.test(combined))
    notices.push("Check the amount and currency with the other person.");
  if (
    /过敏|药|医院|地址|街|路|不|无|没有|allerg|medicine|dose|address|\b(no|not|never)\b|नहीं|दवा/iu.test(
      combined,
    )
  )
    notices.push(
      "Double-check names, addresses, negatives and health details with a person who understands both languages.",
    );
  return notices;
}
