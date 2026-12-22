// Only internal statement templates reach this adapter. Values remain bound.
const replacements = {
  shares: ["owner,recipient", "id note lat lng stamp until"],
  partners: ["id", "name category area contact consent stage notes updated"],
  preferences: ["traveler", "languages area categories until consent"],
  factor_setup: ["account", "session secret until"],
  memberships: ["owner", "tier"],
  cooldown: ["provider", "until"],
};
export function postgresSQL(template) {
  let sql = template.trim();
  if (/^INSERT OR IGNORE INTO /i.test(sql))
    sql = sql.replace(/OR IGNORE /i, "") + " ON CONFLICT DO NOTHING";
  const match = sql.match(/^INSERT OR REPLACE INTO (\w+)/i);
  if (match) {
    const [key, columns] = replacements[match[1]];
    sql =
      sql.replace("OR REPLACE ", "") +
      " ON CONFLICT (" +
      key +
      ") DO UPDATE SET " +
      columns
        .split(" ")
        .map((k) => k + "=excluded." + k)
        .join(",");
  }
  let n = 0;
  return sql
    .replace(
      /\b(WHERE|AND) ((?:\w+\.)?(?:active|consent|enabled))(?=\s|$|\))/gi,
      "$1 $2=1",
    )
    .replace(
      /sum\(((?:owner|actor|stamp|at)[=>]\?)\)/gi,
      "count(*) filter (where $1)",
    )
    .replace(
      /json_each\(p.categories\)/g,
      "json_array_elements_text(p.categories::json) AS category_items(value)",
    )
    .replaceAll(" IS ?", " IS NOT DISTINCT FROM ?")
    .replaceAll("? IS NULL", "?::text IS NULL")
    .replaceAll("date('now','-29 days')", "(current_date-29)::text")
    .replaceAll("date('now')", "current_date::text")
    .replace("SET clicks=clicks+1", "SET clicks=outbound.clicks+1")
    .replace("SET views=views+1", "SET views=listing_views.views+1")
    .replace("SET count=count+1", "SET count=attempts.count+1")
    .replace(
      "WHERE step<excluded.step",
      "WHERE factor_steps.step<excluded.step",
    )
    .replace(/\?/g, () => "$" + ++n);
}
export const tables = [
  "accounts",
  "sessions",
  "attempts",
  "account_security",
  "recovery_codes",
  "families",
  "spent",
  "factor_setup",
  "factor_steps",
  "shops",
  "preferences",
  "offers",
  "deliveries",
  "reservations",
  "events",
  "journeys",
  "memberships",
  "messages",
  "blocked",
  "shares",
  "listings",
  "reports",
  "usage_log",
  "attachment_usage",
  "cooldown",
  "ai_settings",
  "ai_events",
  "travel_saved",
  "outbound",
  "quote_limits",
  "statements",
  "partners",
  "staff_log",
  "business_profiles",
  "listing_views",
  "ticker_settings",
  "uploads",
  "desk_conversations",
  "desk_messages",
  "desk_requests",
  "outgoing",
  "route_checks",
  "audit_logs",
  "media_permits",
];
