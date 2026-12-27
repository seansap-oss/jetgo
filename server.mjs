import { context, throttle, report } from "./modules/security/http.mjs";
import { createServer } from "node:http";
import { existsSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { extname } from "node:path";
import { randomBytes } from "node:crypto";
import { openDatabase, check, RuleError } from "./modules/storage/sqlite.mjs";
import { application } from "./modules/jetgo/app.mjs";
import { hour } from "./modules/nearby/policy.mjs";
const port = Number(process.env.PORT || 4388);
const host = "127.0.0.1:" + port;
const directory = ".local";
mkdirSync(directory, { recursive: true, mode: 0o700 });
const db = openDatabase(
  process.argv.includes("--memory") ? ":memory:" : directory + "/pilot.sqlite",
);
const env = { ...process.env };
if (!env.JETGO_VAULT_KEY && process.argv.includes("--memory"))
  env.JETGO_VAULT_KEY = randomBytes(32).toString("base64url");
const local = application(db, env);
const { auth, market } = local;
await local.bootstrap();
local.cleanup();
setInterval(() => local.cleanup(), 60000).unref();
const demo = process.argv.includes("--demo");
if (demo && !db.prepare("SELECT 1 FROM shops").get()) {
  const pass = () => randomBytes(18).toString("base64url");
  const keys = { lane28: pass(), editor: pass() };
  writeFileSync(
    directory + "/demo-access.txt",
    Object.entries(keys)
      .map(([name, p]) => name + " " + p)
      .join("\n"),
    { flag: "wx", mode: 0o600 },
  );
  const mid = await auth.operator.provision("lane28", keys.lane28, "merchant");
  await auth.operator.provision("editor", keys.editor, "reviewer");
  market.operator.shop(mid, "Lane 28 Kitchen", "jingan", "basic");
  const m = await auth.login("lane28", keys.lane28),
    r = await auth.login("editor", keys.editor);
  const id = market.create(m, {
    category: "breakfast",
    service: "table",
    copy: {
      zh: "生煎包",
      en: "Pan-fried buns",
      de: "Gebratene Teigtaschen",
      ru: "Жареные булочки",
    },
    starts: Date.now() - 1000,
    ends: Date.now() + 6 * 24 * hour,
    price: 2000,
    discount: 10,
    capacity: 20,
  });
  market.review(r, id, true);
  auth.logout(m);
  auth.logout(r);
}
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".txt": "text/plain",
  ".wasm": "application/wasm",
  ".mjs": "text/javascript",
  ".bin": "application/octet-stream",
  ".onnx": "application/octet-stream",
  ".json": "application/json",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".webp": "image/webp",
  ".webmanifest": "application/manifest+json",
};
createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Permissions-Policy",
    "geolocation=(self), microphone=(self), camera=()",
  );
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; img-src 'self' data: blob: https://tile.openstreetmap.org https://upload.wikimedia.org https://thumb.wikimedia.org https://images.unsplash.com https://res.cloudinary.com; media-src 'self' blob: https://res.cloudinary.com; connect-src 'self' https://en.wikipedia.org https://tiles.openfreemap.org https://api.cloudinary.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; object-src 'none'; form-action 'self'; base-uri 'none'; frame-src https://www.openstreetmap.org https://www.youtube-nocookie.com https://www.instagram.com https://www.facebook.com; frame-ancestors 'none'",
  );
  const url = req.url.split("?")[0];
  if (req.headers.host !== host) return res.writeHead(403).end();
  const ctx = context(req, res, false);
  res.setHeader("X-Frame-Options", "DENY");
  if (req.method === "GET" && url === "/api/health") {
    res.setHeader("Content-Type", "application/json");
    return res.end('{"ok":true}');
  }
  if (req.method === "GET") {
    const file = url === "/" ? "/index.html" : url;
    if (
      !/^\/voicekit\/[\w.-]+\.(?:mjs|js|txt|json|onnx|bin|wasm)$/.test(file) &&
      !/^\/(?:(?:assets|voices|city)\/)?[\w.-]+\.(?:html|css|js|woff2|png|jpg|webp|mp3|mp4|webmanifest)$/.test(
        file,
      )
    )
      return res.writeHead(404).end();
    const path = "web/dist/client" + file;
    if (!existsSync(path)) return res.writeHead(404).end();
    res.setHeader("Content-Type", mime[extname(path)]);
    return res.end(readFileSync(path));
  }
  if (
    req.method !== "POST" ||
    url !== req.url ||
    !url.startsWith("/api/") ||
    req.headers.origin !== "http://" + host ||
    req.headers["content-type"] !== "application/json" ||
    req.headers["x-lantern"] !== "1"
  )
    return res.writeHead(403).end();
  res.setHeader("Content-Type", "application/json");
  try {
    if (throttle(ctx, url.slice(5))) {
      res.statusCode = 429;
      return res.end(
        JSON.stringify({ request_id: ctx.id, error: "Try again later" }),
      );
    }
    let raw = "",
      bytes = 0;
    req.setEncoding("utf8");
    for await (const chunk of req) {
      raw += chunk;
      check(
        (bytes += Buffer.byteLength(chunk)) <=
          (["/api/assist", "/api/media"].includes(url)
            ? 3610000
            : url === "/api/scan"
              ? 1110000
              : url === "/api/trips"
                ? 32768
                : 8192),
        "Request too large",
      );
    }
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      throw new RuleError("Invalid JSON");
    }
    check(data && data.constructor === Object);
    const session = req.headers.cookie?.match(/(?:^|; *)lh=([\w-]+)/)?.[1];
    ctx.refresh = req.headers.cookie?.match(/(?:^|; *)lh-r=([\w-]+)/)?.[1];
    const result = await local.handle(
      url.slice(5),
      data,
      session,
      (v) => res.setHeader("Set-Cookie", v),
      ctx,
    );
    res.end(JSON.stringify(result ?? null));
  } catch (error) {
    const known = error instanceof RuleError;
    if (!known) report(ctx, error);
    res.statusCode = known ? 400 : 500;
    res.end(
      JSON.stringify({
        request_id: ctx.id,
        error: known ? error.message : "Unable to complete request",
      }),
    );
  }
}).listen(port, "127.0.0.1", () =>
  console.log("jetgo local pilot on http://" + host),
);
