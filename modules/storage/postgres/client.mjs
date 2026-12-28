import { neonConfig } from "./neon.mjs";
import pg from "pg";
export const project = "qospjgwdmlbnmcbtsdwx";
const roles = new Set(["jetgo_server", "postgres"]);
// Parse only the connection fields we use. A URI query may never override TLS.
export function connection(uri, role = "jetgo_server") {
  const url = new URL(uri);
  const direct = url.hostname === "db." + project + ".supabase.co";
  if (
    !roles.has(role) ||
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !url.password ||
    url.hash ||
    !(
      direct || /^aws-\d+-[a-z0-9-]+\.pooler\.supabase\.com$/.test(url.hostname)
    ) ||
    url.username !== (direct ? role : role + "." + project) ||
    url.pathname !== "/postgres" ||
    !["", "5432", "6543"].includes(url.port)
  )
    throw Error("Unexpected Jetgo database target");
  return {
    host: url.hostname,
    port: Number(url.port || 5432),
    database: "postgres",
    user: url.username,
    password: decodeURIComponent(url.password),
    ssl: {
      rejectUnauthorized: true,
      ...(process.env.JETGO_PG_CA
        ? { ca: process.env.JETGO_PG_CA.replaceAll("\\n", "\n") }
        : {}),
    },
    connectionTimeoutMillis: 7000,
    query_timeout: 15000,
    application_name: "jetgo",
  };
}
let pool;
export function database() {
  if (!pool) {
    pool = new pg.Pool({
      ...(process.env.JETGO_DATABASE_URL
        ? connection(process.env.JETGO_DATABASE_URL)
        : neonConfig(process.env)),
      max: 3,
      idleTimeoutMillis: 10000,
      allowExitOnIdle: true,
    });
    pool.on("error", () =>
      console.error("Jetgo idle database connection interrupted"),
    );
  }
  return pool;
}
