import { get, head, put } from "@vercel/blob";
// Reserve small blocks per instance. A terminated worker can waste permits but cannot mint more.
export function sharedLimit(store = { get, head, put }, clock = Date.now) {
  /** @type {Map<string,{minute:number,left:number,exhausted:boolean}>} */
  const leases = new Map();
  /** @type {Map<string,Promise<boolean>>} */
  const pending = new Map();
  /** @param {string|undefined} s */
  const version = (s) => s?.replace(/^W\//, "").replace(/^"(.+)"$/, "$1");
  /** @param {string} ip @param {number} minute */
  async function reserve(ip, minute) {
    const path = "jetgo/limits/" + ip.slice(0, 2) + ".json";
    for (let attempt = 0; attempt < 4; attempt++) {
      const abortSignal = AbortSignal.timeout(3500);
      const blob = await store.get(path, {
        access: "private",
        useCache: false,
        abortSignal,
      });
      const previous = blob ? await new Response(blob.stream).json() : null;
      if (previous?.minute > minute) return 0;
      const row =
        previous?.minute === minute ? previous : { minute, usage: {} };
      const used = row.usage[ip] || 0;
      if (used >= 100 || Object.keys(row.usage).length >= 1000) return 0;
      row.usage[ip] = used + 5;
      try {
        let tag;
        if (blob) {
          tag = (await store.head(path, { abortSignal })).etag;
          if (!tag || version(blob.blob.etag) !== version(tag)) continue;
        }
        await store.put(path, JSON.stringify(row), {
          access: "private",
          abortSignal,
          addRandomSuffix: false,
          contentType: "application/json",
          ...(tag
            ? { ifMatch: tag, allowOverwrite: true }
            : { allowOverwrite: false }),
        });
        return 5;
      } catch (e) {
        if (
          !/precondition|already exists|etag/i.test(
            e instanceof Error ? e.name + " " + e.message : "",
          )
        )
          throw e;
      }
    }
    return 0;
  }
  return /** @param {string} ip @returns {Promise<boolean>} */ async function permit(
    ip,
  ) {
    const minute = Math.floor(clock() / 60000);
    for (const [key, row] of leases)
      if (row.minute !== minute) leases.delete(key);
    if (pending.has(ip)) {
      await pending.get(ip);
      return permit(ip);
    }
    const cache = leases.get(ip);
    if (cache?.exhausted) return false;
    if (cache?.left) {
      cache.left--;
      return true;
    }
    const work = reserve(ip, minute).then((left) => {
      leases.set(ip, {
        minute,
        left: Math.max(0, left - 1),
        exhausted: left === 0,
      });
      return left > 0;
    });
    pending.set(ip, work);
    try {
      return await work;
    } finally {
      pending.delete(ip);
    }
  };
}
export const permit = sharedLimit();
