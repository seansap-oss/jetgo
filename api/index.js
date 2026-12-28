import { executePostgres } from "../modules/storage/postgres/runtime.mjs";
import { database } from "../modules/storage/postgres/client.mjs";
import { exportPilot } from "../modules/storage/postgres/transfer.mjs";
import { isJetgoProduction } from "../modules/storage/postgres/neon.mjs";
const postgres =
  Boolean(process.env.JETGO_DATABASE_URL) || isJetgoProduction(process.env);
const dispatch = postgres ? executePostgres : execute;
import { permitPostgres } from "../modules/storage/postgres/limit.mjs";
import { permit } from "../modules/security/leases.mjs";
import { backup } from "../modules/storage/recovery.mjs";
import { alert, authorized } from "../modules/security/monitor.mjs";
import { context, throttle, report } from "../modules/security/http.mjs";
import { environment, body } from "../modules/security/schema.mjs";
if (process.env.VERCEL_ENV === "production") environment(process.env);

import { deliver, purge } from "../modules/security/media.mjs";
import { search } from "../modules/booking/service.mjs";
import { execute, Conflict } from "../modules/storage/snapshot.mjs";
import { RuleError } from "../modules/storage/sqlite.mjs";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  const ctx = context(req, res, true);
  ctx.refresh = req.cookies?.["__Host-jetgo-r"];
  const route = req.query.op;
  if (route === "maintenance" && req.method === "GET") {
    if (!authorized(req.headers.authorization, process.env.CRON_SECRET))
      return res.status(403).json({ error: "Forbidden", request_id: ctx.id });
    try {
      let snapshot;
      if (postgres) {
        await executePostgres("maintenance", {}, undefined, ctx);
        snapshot = await exportPilot(database());
      }
      const result = await backup(
        process.env.JETGO_VAULT_KEY,
        ctx.id,
        undefined,
        Date.now(),
        snapshot,
      );
      await purge();
      return res.json(result);
    } catch (e) {
      report(ctx, e);
      await alert("backup-failed", ctx.id);
      return res
        .status(503)
        .json({ error: "Backup unavailable", request_id: ctx.id });
    }
  }
  if (route === "asset" && req.method === "GET") {
    try {
      return await deliver(req, res);
    } catch {
      if (!res.headersSent) return res.status(503).end();
      res.destroy();
      return;
    }
  }
  if (route === "health" && req.method === "GET") return res.json({ ok: true });
  const fail = (code, error) =>
    res.status(code).json({ error, request_id: ctx.id });
  if (
    Object.keys(req.query).some((k) => k !== "op") ||
    ![
      "jetgo.vercel.app",
      process.env.VERCEL_URL,
      process.env.VERCEL_PROJECT_PRODUCTION_URL,
    ]
      .filter(Boolean)
      .includes(req.headers.host)
  )
    return fail(403, "Use jetgo on this site.");
  if (
    req.method !== "POST" ||
    req.headers.origin !== "https://" + req.headers.host ||
    req.headers["x-lantern"] !== "1" ||
    req.headers["content-type"] !== "application/json"
  )
    return res
      .status(403)
      .json({ request_id: ctx.id, error: "Use jetgo on this site." });
  if (
    typeof route !== "string" ||
    !/^\w{1,22}$/.test(route) ||
    req.body?.constructor !== Object ||
    Buffer.byteLength(JSON.stringify(req.body)) >
      (["assist", "media"].includes(route)
        ? 3610000
        : route === "scan"
          ? 1110000
          : route === "trips"
            ? 32768
            : 8192)
  )
    return res
      .status(400)
      .json({ request_id: ctx.id, error: "Check the request." });
  if (throttle(ctx, route))
    return res.status(429).json({
      request_id: ctx.id,
      error: "Too many requests. Please try again later.",
    });
  if (process.env.VERCEL_ENV === "production" && route !== "logout") {
    try {
      const allowed = postgres
        ? await permitPostgres(database(), ctx.ip)
        : await permit(ctx.ip);
      if (!allowed)
        return fail(429, "Request limit reached. Please wait a minute.");
    } catch (e) {
      report(ctx, e);
      return fail(503, "Request protection temporarily unavailable.");
    }
  }
  let data;
  try {
    data = body(route, req.body);
  } catch (e) {
    return fail(
      400,
      e.message === "Invalid request" ? e.message : "Check the request.",
    );
  }
  // Read verified AI configuration from the same storage as the control centre.
  // Guest searches need no session, storage reads or third-party requests.
  if (route === "travel" && data.action === "search") {
    try {
      return res.json(search(data.query, process.env));
    } catch (error) {
      return res.status(400).json({
        request_id: ctx.id,
        error:
          error instanceof RuleError ? error.message : "Check your search.",
      });
    }
  }
  if (postgres) {
    try {
      if (
        !(await database().query("SELECT 1 FROM jetgo.cutover WHERE singleton"))
          .rowCount
      )
        return fail(
          503,
          "Account services are paused while storage is restored. Your password does not need to change.",
        );
    } catch {
      return fail(503, "Account storage temporarily unavailable.");
    }
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN || !process.env.JETGO_ADMIN_PASSWORD)
    return res.status(503).json({
      request_id: ctx.id,
      error: "Private storage is not configured for this environment.",
    });
  for (let i = 0; i < 3; i++) {
    try {
      const { result, cookie } = await dispatch(
        route,
        data,
        req.cookies?.["__Host-jetgo"],
        ctx,
      );
      if (cookie) res.setHeader("Set-Cookie", cookie);
      if (route === "aiControl" && result?.providers)
        return res.json({
          ...result,
          protection: postgres ? "PostgreSQL" : "Blob",
        });
      return res.json(result ?? null);
    } catch (error) {
      if (error instanceof Conflict && i < 2) continue;
      if (error instanceof RuleError)
        return res
          .status(400)
          .json({ request_id: ctx.id, error: error.message });
      report(ctx, error);
      await alert("request-failed", ctx.id);
      return res.status(503).json({
        request_id: ctx.id,
        error:
          "Unable to save or load right now. Please refresh before retrying.",
      });
    }
  }
}
