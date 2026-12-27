import { z } from "zod";
import { networks } from "../journey/atlas.mjs";
import { check } from "../storage/sqlite.mjs";
const credentials = z.strictObject({
  handle: z.string().regex(/^[a-zA-Z0-9_-]{3,40}$/),
  password: z.string().min(15).max(256),
  lang: z.string().max(24).optional(),
});
const shapes = new Map();
const str = z.string().max(500);
const obj = z.record(z.string().max(80), z.json());
const fieldsByKey = {
  gallery: z.array(z.string().max(260)).max(8),
  names: obj,
  area: str.nullable(),
  id: z.union([str, z.int()]).nullable(),
  query: obj,
  trip: obj,
  stay: obj,
  copy: obj,
  translations: obj,
  point: z.union([obj, z.array(z.number()).length(2)]).nullable(),
  start: z.union([str, obj, z.array(z.number())]),
  end: z.union([str, obj, z.array(z.number())]),
  rooms: z.array(obj).max(40),
  ids: z.array(str).max(100),
  categories: z.array(str).max(30),
  languages: z.union([str, z.array(str).max(5)]),
  affiliate: z.boolean(),
  consent: z.union([z.boolean(), str]),
  confirm: z.boolean(),
  enabled: z.boolean(),
  approve: z.boolean(),
  languageOnly: z.boolean(),
  premium: z.boolean(),
  support: z.boolean(),
  sponsored: z.boolean(),
  fromMandarin: z.boolean(),
  updated: z.int(),
  cents: z.int().positive(),
  quantity: z.int().positive(),
  price: z.union([str, z.number()]).nullable(),
  capacity: z.int(),
  discount: z.int(),
  starts: z.int(),
  ends: z.int(),
  minutes: z.int(),
  text: z.string().max(1500),
  notes: z.string().max(4096),
  body: z.string().max(6500),
  media: z.string().max(3600000),
  image: z.string().max(1100000),
  kind: z.enum(["image", "video"]),
};
function define(routes, keys = "", actions = "") {
  const fields = Object.fromEntries(
    keys
      .split(" ")
      .filter(Boolean)
      .map((k) => [k, (fieldsByKey[k] || str).optional()]),
  );
  if (actions) {
    const action = z.enum(actions.split(" "));
    fields.action = ["trips", "chat", "board", "buddy"].includes(routes)
      ? action.optional()
      : action;
  }
  for (const name of routes.split(" ")) shapes.set(name, z.object(fields));
}
shapes.set(
  "interface",
  z.strictObject({
    lang: z.string().max(12),
    ids: z.array(z.int().nonnegative()).min(1).max(32),
  }),
);
define("me touch logout logoutAll refresh capabilities");
define(
  "travel",
  "id status name affiliate query consent source reference currency cents",
  "search save click quote history status remove report record settle",
);
define(
  "profiles",
  "name zh address hours description specialty range gallery names city type point price languages amenities rooms photo video version approve sponsored text consent id " +
    Object.keys(networks).join(" "),
  "public review queue view describe mine submit unpublish",
);
define(
  "partners",
  "ids id consent text name contact notes area category stage handle tier",
  "list tier merchant save groupDraft draft reply",
);
define("mail", "confirm id body contact updated", "send status");
define(
  "desk",
  "requestKey id support listing stay body status",
  "list start post update read",
);
define("trips", "id trip city", "save delete list");
define("chat", "city room handle text id", "block unblock send report");
define(
  "stories",
  "city url name text photo id updated cursor",
  "read publish remove report like comment",
);
define("board", "city price name id", "post remove");
define("buddy", "city point handle id minutes note", "update share stop");
define("route", "city mode start end consent");
shapes.set(
  "media",
  z.object({
    action: z.enum(["begin", "part", "finish"]),
    id: z.uuid().optional(),
    mime: str.optional(),
    size: z.int().positive().optional(),
    part: z.int().nonnegative().optional(),
    content: z.string().max(3200000).optional(),
  }),
);
define("ticker", "copy text category type city", "search save public");
define("browse", "area languages");
define("preferences", "languages enabled languageOnly categories area");
define(
  "create",
  "category service starts ends copy price discount capacity video",
);
define("review", "id approve translations");
define("send estimate", "id");
define("reserve", "id quantity");
define("cancel redeem", "code");
define("aiControl", "body id consent", "status save test credential");
define("draft", "title consent");
define(
  "speech interpret meaning scan package concierge suggest translate order assist",
  "text lang language consent premium fromMandarin city reply kind media image reference target source",
);
const otp = z.string().max(20).optional();
shapes.set("login", credentials.extend({ otp }));
shapes.set("enroll", z.object({ otp }));
shapes.set("securityReport", z.strictObject({}));
shapes.set("activate", z.object({ otp: z.string().regex(/^\d{6}$/) }));
shapes.set("password", z.object({ otp, next: z.string().min(15).max(256) }));
shapes.set("register", credentials);
import { sensitive } from "./policy.mjs";
export { sensitive };
function safe(v, depth = 0) {
  if (depth > 10) return false;
  if (v === null || typeof v !== "object")
    return typeof v !== "number" || Number.isFinite(v);
  const entries = Object.entries(v);
  return (
    entries.length <= 500 &&
    entries.every(
      ([k, x]) =>
        k.length <= 90 &&
        !["__proto__", "constructor", "prototype"].includes(k) &&
        safe(x, depth + 1),
    )
  );
}
export function body(route, input) {
  const schema = shapes.get(route);
  check(
    schema && input?.constructor === Object && safe(input),
    "Invalid request",
  );
  const result = schema.safeParse(input);
  check(
    result.success,
    ["login", "register"].includes(route)
      ? "Check your username and passphrase."
      : "Invalid request",
  );
  const d = result.data;
  for (const k of [
    "premium",
    "approve",
    "sponsored",
    "enabled",
    "languageOnly",
    "support",
    "fromMandarin",
  ])
    if (k in d) check(typeof d[k] === "boolean");
  if (sensitive(route, d)) {
    check(
      typeof input.confirmPassword === "string" &&
        input.confirmPassword.length <= 256,
      "Confirm your password",
    );
    d.confirmPassword = input.confirmPassword;
  }
  return d;
}
export function environment(env) {
  if (
    !z
      .object({
        BLOB_READ_WRITE_TOKEN: z.string().trim().min(1),
        JETGO_VAULT_KEY: z
          .string()
          .trim()
          .regex(/^[\w-]{43}$/),
        CRON_SECRET: z.string().trim().min(32),
        JETGO_ADMIN_PASSWORD: z.string().min(15).max(256),
      })
      .safeParse(env).success
  )
    throw Error("Missing required production configuration");
}
