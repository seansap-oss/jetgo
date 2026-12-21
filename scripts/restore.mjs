import { readFileSync, writeFileSync } from "node:fs";
import { restoreBytes } from "../modules/storage/recovery.mjs";
const [, , source, dest] = process.argv;
if (!source || !dest?.endsWith(".sqlite"))
  throw Error("Supply an encrypted backup and a new .sqlite path");
const data = restoreBytes(readFileSync(source), process.env.JETGO_VAULT_KEY);
writeFileSync(dest, data, { flag: "wx", mode: 0o600 });
console.log(
  "Verified isolated SQLite restore. Sessions and old recovery codes removed. Reconcile post-backup account changes before use.",
);
