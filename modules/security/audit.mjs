/** @param {import("./types.js").Database} db */
export function audit(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS audit_logs(request_id TEXT PRIMARY KEY,actor_id TEXT,action TEXT,resource_type TEXT,resource_id TEXT,ip_address TEXT,user_agent TEXT,timestamp INTEGER,status TEXT);
 CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON audit_logs BEGIN SELECT RAISE(ABORT,'immutable'); END;
 CREATE TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON audit_logs BEGIN SELECT RAISE(ABORT,'immutable'); END;`);
  /** @param {import("./types.js").RequestContext} ctx @param {import("./types.js").Principal|undefined} user @param {string} route @param {import("./types.js").AuditData} d @param {import("./types.js").Outcome} status */
  return (ctx, user, route, d, status) => {
    db.prepare("INSERT INTO audit_logs VALUES(?,?,?,?,?,?,?,?,?)").run(
      ctx.id,
      user?.id ?? null,
      d.action || route,
      route,
      typeof d.id === "string" && /^[a-f0-9-]{36}$/i.test(d.id) ? d.id : null,
      ctx.ip,
      ctx.agent,
      Date.now(),
      status,
    );
  };
}
