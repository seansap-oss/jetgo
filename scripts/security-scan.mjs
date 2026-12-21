import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const files = execFileSync(
  "git",
  ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
  { encoding: "utf8" },
)
  .split("\0")
  .filter(Boolean);
const secret =
  /(?:gsk_|ghp_|github_pat_|sk_live_|vercel_blob_rw_|AQ\.|AIza|sk-proj-|AKIA|duffel_live_|re_)[a-zA-Z0-9_-]{22,}|-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----|(?:password|api[_-]?key|secret)\s*[:=]\s*["'][\w.\/-]{20,}["']/i;
for (const path of files) {
  if (
    /(?:^|\/)\.env(?!\.example$)|\.sqlite$/.test(path) ||
    (/\.(?:js|jsx|ts|tsx|mjs|md|json|yml|txt|example)$/.test(path) &&
      secret.test(readFileSync(path, "utf8")))
  ) {
    console.error("Review possible credential in", path);
    process.exitCode = 1;
  }
}
