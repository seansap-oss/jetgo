import { randomUUID } from "node:crypto";
import { digest } from "../identity/sessions.mjs";
/** @type {Map<string,{n:number,end:number}>} */
const buckets = new Map();
/** @param {import("node:http").IncomingMessage} req @param {import("node:http").ServerResponse} res @param {boolean} secure */
export function context(req, res, secure) {
  const id = randomUUID();
  res.setHeader("X-Request-Id", id);
  const ip = secure
    ? req.headers["x-vercel-forwarded-for"]
    : req.socket?.remoteAddress;
  return {
    id,
    ip: digest(String(ip || "unknown")),
    agent: digest(String(req.headers["user-agent"] || "")),
    secure,
  };
}
/** @param {import("./types.js").RequestContext} ctx @param {string} route */
export function throttle(ctx, route) {
  if (route === "logout") return false;
  const now = Date.now(),
    auth = ["login", "register"].includes(route);
  for (const [k, b] of buckets) if (now >= b.end) buckets.delete(k);
  const key = ctx.ip + ":" + routeClass(route);
  if (!buckets.has(key) && buckets.size >= 10000) return true;
  const rec = buckets.get(key) || { n: 0, end: now + (auth ? 900000 : 60000) };
  buckets.set(key, rec);
  return ++rec.n > (auth ? 5 : 100);
}
/** @param {string} name */
function routeClass(name) {
  return ["login", "register"].includes(name) ? name : "general";
}
/** @param {import("./types.js").RequestContext} ctx @param {Error} error */
export function report(ctx, error) {
  console.error(
    JSON.stringify({
      request_id: ctx.id,
      error: error instanceof TypeError ? "type" : "internal",
      frames: error.stack
        ?.split("\n")
        .filter((l) => /^\s+at /.test(l))
        .slice(0, 5)
        .map((l) => l.match(/:\d+:\d+/)?.[0]),
    }),
  );
}
