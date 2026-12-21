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
        "create",
        "review",
        "send",
        "reserve",
        "cancel",
        "redeem",
        "preferences",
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
            ? await auth.signIn(d.handle, d.password, ctx.ip)
            : auth.refresh(ctx.refresh);
        if (route === "login") auth.logout(token, ctx.refresh);
        actor = auth.requireRole(pair.access);
        emit(pair);
        status = "ok";
        return { ...actor, session: auth.expiry(pair.access) };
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
      if (route === "touch") {
        auth.touch(token);
        return auth.expiry(token);
      }
      const value = await dispatch(route, d, token);
      status = "ok";
      return route === "me" && value
        ? { ...value, session: auth.expiry(token) }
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
