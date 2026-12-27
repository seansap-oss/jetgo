import { interfaceTranslator } from "../translation/interface.mjs";
import { ticker } from "../nearby/ticker.mjs";
import { stories } from "../community/stories.mjs";
import { gateway } from "../security/gateway.mjs";
import { supportLink } from "../translation/attachments.mjs";
import { privateMedia, ready as mediaReady } from "../security/media.mjs";
import { mailbox } from "./mail.mjs";
import { desk } from "./desk.mjs";
import { bookings } from "../booking/service.mjs";
import { amap } from "../journey/amap.mjs";
import { profiles } from "../nearby/profiles.mjs";
import { identity } from "../identity/accounts.mjs";
import { marketplace } from "../nearby/marketplace.mjs";
import { community } from "../community/service.mjs";
import { aiAgent } from "./agent.mjs";
import { partners } from "./partners.mjs";
import { check, RuleError } from "../storage/sqlite.mjs";
import { translator } from "../translation/draft.mjs";
export function application(db, env, checkpoint, secure = false) {
  const auth = identity(db, Date.now, env.JETGO_VAULT_KEY),
    market = marketplace(db, auth.requireRole),
    social = community(db);
  const agent = aiAgent(db, env, checkpoint),
    travel = bookings(db, env, checkpoint, agent),
    admin = partners(db, agent),
    listing = profiles(db, agent);
  const localize = interfaceTranslator(agent);
  const assets = privateMedia(db, env, checkpoint);
  const inbox = desk(db),
    mail = mailbox(db, env, checkpoint);
  const routeCheck = amap(db, env.AMAP_WEB_SERVICE_KEY, checkpoint);
  async function dispatch(route, d, token) {
    if (route === "capabilities")
      return {
        ...agent.state,
        wechat: supportLink(env),
        media: mediaReady(env),
        stays: !!env.DUFFEL_ACCESS_TOKEN && env.DUFFEL_STAYS === "1",
        amap: !!env.AMAP_WEB_SERVICE_KEY,
      };
    if (route === "interface") return localize(d);
    if (route === "travel")
      return travel(
        d,
        ["search", "click"].includes(d.action) || !token
          ? null
          : auth.requireRole(token),
      );
    if (route === "ticker")
      return ticker(
        db,
        d.action === "public" ? null : auth.requireRole(token),
        d,
      );
    if (route === "profiles") {
      const user = d.action === "public" ? null : auth.requireRole(token);
      if (d.action === "submit") assets.review(user, d);
      const result = await listing(user, d);
      if (Array.isArray(result)) return result.map(assets.view);
      if (result?.draft) assets.view(result.draft);
      return result;
    }
    if (route === "stories")
      return stories(
        db,
        d,
        token || d.action !== "read" ? auth.requireRole(token) : null,
      );
    if (route === "browse") return market.browse(d.area, d.languages);
    if (route === "me" && !token) return null;
    const user = auth.requireRole(token);
    if (route === "media") return assets.upload(user, d);
    if (route === "mail") return mail(user, d);
    if (route === "desk") return inbox(user, d);
    if (route === "route") return routeCheck(user, d);
    if (route === "aiControl") return agent.control(user, d);
    if (route === "partners") return admin(user, d);
    if (["trips", "chat", "board", "buddy"].includes(route))
      return social.action(user, route, d);
    if (
      [
        "assist",
        "speech",
        "interpret",
        "meaning",
        "scan",
        "concierge",
        "package",
        "suggest",
        "translate",
        "order",
      ].includes(route)
    )
      return agent.run(user, route, d);
    if (route === "draft") {
      auth.requireRole(token, "merchant");
      try {
        return await translator()(d.title);
      } catch (e) {
        if (!(e instanceof RuleError) || !agent.state.ai) throw e;
      }
      return agent.run(user, "draft", { text: d.title, consent: d.consent });
    }
    switch (route) {
      case "me":
        return {
          user,
          attachments: agent.allowances(user),
          canUpgrade: agent.entitlement(user),
          ...market.dashboard(token),
        };
      case "preferences":
        return market.preferences(token, d);
      case "create":
        return market.create(token, d);
      case "review":
        return market.review(token, d.id, d.approve, d.translations);
      case "estimate":
        return market.campaign(token, d.id);
      case "send":
        return market.campaign(token, d.id, true);
      case "reserve":
        return market.reserve(token, d.id, d.quantity);
      case "cancel":
        return market.cancel(token, d.code);
      case "redeem":
        return market.redeem(token, d.code);
      default:
        throw new RuleError("Unknown action");
    }
  }
  async function bootstrap() {
    if (
      env.JETGO_ADMIN_PASSWORD &&
      !db.prepare("SELECT 1 FROM accounts WHERE handle='jetgo-admin'").get()
    )
      await auth.operator.provision(
        "jetgo-admin",
        env.JETGO_ADMIN_PASSWORD,
        "reviewer",
      );
  }
  function cleanup() {
    auth.cleanup();
    db.prepare("DELETE FROM factor_setup WHERE until<=?").run(Date.now());
    social.cleanup();
    market.cleanup();
    db.prepare(
      "DELETE FROM ai_events WHERE id IN (SELECT id FROM usage_log WHERE stamp<?)",
    ).run(Date.now() - 32 * 86400000);
    db.prepare("DELETE FROM usage_log WHERE stamp<?").run(
      Date.now() - 32 * 86400000,
    );
  }
  return {
    handle: gateway(db, auth, dispatch, secure),
    dispatch,
    bootstrap,
    cleanup,
    market,
    auth,
  };
}
