import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  hkdfSync,
} from "node:crypto";
/** @param {string} master @param {string} scope */
function key(master, scope) {
  if (!/^[\w-]{43}$/.test(master?.trim() || ""))
    throw Error("Vault configuration unavailable");
  return Buffer.from(
    hkdfSync(
      "sha256",
      Buffer.from(master.trim(), "base64url"),
      "jetgo:v1",
      scope,
      32,
    ),
  );
}
/** @param {string} master @param {string} scope @param {Buffer} bytes */
export function seal(master, scope, bytes) {
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key(master, scope), iv);
  return Buffer.concat([
    iv,
    cipher.update(bytes),
    cipher.final(),
    cipher.getAuthTag(),
  ]);
}
/** @param {string} master @param {string} scope @param {Uint8Array} bytes */
export function unseal(master, scope, bytes) {
  const reader = createDecipheriv(
    "aes-256-gcm",
    key(master, scope),
    bytes.subarray(0, 12),
  );
  reader.setAuthTag(bytes.subarray(-16));
  return Buffer.concat([
    reader.update(bytes.subarray(12, -16)),
    reader.final(),
  ]);
}
