import { openDatabase, check } from "../modules/storage/sqlite.mjs";
import { community } from "../modules/community/service.mjs";
const [, , handle, tier] = process.argv;
check(
  handle && ["free", "plus", "premium", "custom"].includes(tier),
  "Usage: node scripts/set-pilot-plan.mjs USERNAME free|plus|premium|custom",
);
const db = openDatabase(".local/pilot.sqlite");
community(db);
const owner = db
  .prepare(
    "SELECT id FROM accounts WHERE role='traveler' AND enabled AND handle=?",
  )
  .get(handle.toLowerCase());
check(owner, "Unknown traveler");
db.prepare("INSERT OR REPLACE INTO memberships(owner,tier) VALUES (?,?)").run(
  owner.id,
  tier,
);
db.close();
console.log("Local pilot tier updated. No payment was taken.");
