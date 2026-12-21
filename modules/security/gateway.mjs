import { latest } from "../storage/recovery.mjs";
import { body, sensitive } from "./schema.mjs";
import { audit } from "./audit.mjs";
import { check, RuleError, write } from "../storage/sqlite.mjs";
export function gateway(db, auth, dispatch, secure) {
  const record = audit(db);
  const name = secure ? "__Host-jetgo" : "lh";
  const suffix =
    "; Path=/; HttpOnly; SameSite=Strict" + (secure ? "; Secure" : "");
  return async function handle(route, input, token, header, ctx) {
    const d = body(route, input);
    const emit = (pair) =>
      header([
        name +
          "=" +
          (pair?.access || "") +
          "; Max-Age=" +
          (pair ? 900 : 0) +
          suffix,
        name +
          "-r=" +
          (pair?.refresh || "") +
          "; Max-Age=" +
          (pair ? 604800 : 0) +
          suffix,
      ]);
    let actor,
      status = "failed";
    const log =
      [
        "login",
        "register",
        "refresh",
        "logout",
        "logoutAll",
        "enroll",
        "activate",
        "password",
        "create",
        "review",
        "send",
        "reserve",
        "cancel",
        "redeem",
        "preferences",
        "securityReport",
        "media",
        "assist",
        "scan",
      ].includes(route) ||
      (d.action &&
        ![
          "public",
          "view",
          "search",
          "list",
          "read",
          "history",
          "queue",
          "mine",
          "status",
        ].includes(d.action)) ||
      (route === "travel" && d.action === "status");
    try {
      if (token)
        try {
          actor = auth.requireRole(token);
        } catch (e) {
          if (!(e instanceof RuleError)) throw e;
        }
      if (route === "register") {
        const id = await auth.signup(d.handle, d.password, ctx.ip);
        if (id) actor = { id };
        status = "accepted";
        return { accepted: true };
      }
      if (route === "login" || route === "refresh") {
        const pair =
          route === "login"
            ? await auth.signIn(d.handle, d.password, ctx.ip, d.otp)
            : auth.refresh(ctx.refresh);
        if (route === "login") auth.logout(token, ctx.refresh);
        actor = auth.requireRole(pair.access);
        emit(pair);
        status = "ok";
        return {
          ...actor,
          security: auth.factor.status(actor),
          session: auth.expiry(pair.access),
        };
      }
      if (route === "logout") {
        write(db, () => auth.logout(token, ctx.refresh));
        emit();
        status = "ok";
        return {};
      }
      if (sensitive(route, d)) {
        check(actor, "Sign in required");
        await auth.verify(actor.handle, d.confirmPassword, ctx.ip);
        delete d.confirmPassword;
        auth.requireRole(token, actor.role);
      }
      if (route === "logoutAll") {
        write(db, () => auth.revoke(actor.id));
        emit();
        status = "ok";
        return {};
      }
      if (["enroll", "activate", "password"].includes(route)) {
        check(actor, "Sign in required");
        if (route === "password") {
          await auth.changePassword(actor, token, d.next, d.otp);
          emit();
          status = "ok";
          return {};
        }
        if (route === "enroll") {
          const setup = await auth.factor.begin(actor, token, d.otp);
          status = "ok";
          return setup;
        }
        auth.factor.limit(actor.id);
        const result = write(db, () => {
          const codes = auth.factor.finish(actor, token, d.otp);
          auth.revoke(actor.id);
          const pair = auth.issue(actor);
          emit(pair);
          return { codes, session: auth.expiry(pair.access) };
        });
        status = "ok";
        return result;
      }
      const security = actor && auth.factor.status(actor);
      if (security?.required && !security.enabled) {
        if (route === "me")
          return { user: actor, security, session: auth.expiry(token) };
        check(
          ["touch", "capabilities", "browse"].includes(route) ||
            (route === "profiles" && d.action === "public") ||
            (route === "travel" && ["search", "click"].includes(d.action)),
          "Finish authenticator setup in Account first.",
        );
      }
      if (route === "securityReport") {
        auth.requireRole(token, "reviewer");
        return {
          last: secure ? await latest() : null,
          alerting: !!process.env.JETGO_ALERT_URL,
          events: db
            .prepare(
              "SELECT timestamp,resource_type,action,status FROM audit_logs ORDER BY rowid DESC LIMIT 12",
            )
            .all(),
        };
      }
      if (route === "touch") {
        auth.touch(token);
        return auth.expiry(token);
      }
      const value = await dispatch(route, d, token);
      status = "ok";
      return route === "me" && value
        ? { ...value, security, session: auth.expiry(token) }
        : value;
    } finally {
      if (
        log &&
        (actor || ["login", "register", "refresh", "logout"].includes(route))
      )
        record(ctx, actor, route, d, status);
    }
  };
}
