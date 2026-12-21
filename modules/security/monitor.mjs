import { timingSafeEqual, createHash } from "node:crypto";
/** @param {string|undefined} value @param {string|undefined} key */
export function authorized(value, key) {
  if (!key || key.trim().length < 32 || !value) return false;
  return timingSafeEqual(
    createHash("sha256").update(value).digest(),
    createHash("sha256")
      .update("Bearer " + key.trim())
      .digest(),
  );
}
/** @param {string} type @param {string} id @param {string|undefined} url */
export async function alert(type, id, url = process.env.JETGO_ALERT_URL) {
  const event = {
    service: "jetgo",
    type,
    request_id: id,
    at: new Date().toISOString(),
  };
  console.error(JSON.stringify(event));
  if (!url) return;
  try {
    const target = new URL(url);
    if (target.protocol !== "https:" || target.username || target.password)
      return;
    const response = await fetch(target, {
      method: "POST",
      redirect: "error",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(event),
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) throw Error();
  } catch {
    console.error("Jetgo alert delivery unavailable");
  }
}
