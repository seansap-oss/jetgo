import { createHmac } from "node:crypto";
export function isJetgoProduction(env) {
  return (
    env.VERCEL_ENV === "production" &&
    env.VERCEL_PROJECT_ID === "prj_cnu3U75Px7i0eYv9ha8xZEwecJtR"
  );
}
export function neonConfig(env, setup = false) {
  if (!isJetgoProduction(env)) throw Error("Unexpected project");
  const uri = new URL(env.DATABASE_URL_UNPOOLED);
  if (
    !/^ep-[a-z0-9-]+\.[a-z0-9.-]+\.aws\.neon\.tech$/.test(uri.hostname) ||
    !["postgres:", "postgresql:"].includes(uri.protocol) ||
    uri.username !== "neondb_owner" ||
    uri.pathname !== "/neondb" ||
    !uri.password ||
    (uri.port && uri.port !== "5432") ||
    uri.hash
  )
    throw Error("Unexpected Neon endpoint");
  const password = decodeURIComponent(uri.password);
  return {
    host: uri.hostname,
    port: 5432,
    database: "neondb",
    user: setup ? "neondb_owner" : "jetgo_server",
    password: setup
      ? password
      : createHmac("sha256", password)
          .update("jetgo/runtime/v1/" + uri.hostname)
          .digest("base64url"),
    ssl: { rejectUnauthorized: true },
    connectionTimeoutMillis: 10000,
    query_timeout: 20000,
    application_name: "jetgo",
  };
}
