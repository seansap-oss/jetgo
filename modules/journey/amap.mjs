import { check, RuleError, write } from "../storage/sqlite.mjs";
import { info } from "./china.mjs";
import { modes, validPoint } from "./atlas.mjs";

// Only the selected leg is sent to the provider. Never draw provider coordinates on the WGS84 basemap.
export function amap(db, key, checkpoint = async () => {}, request = fetch) {
  db.exec("CREATE TABLE IF NOT EXISTS route_checks(owner TEXT, at INTEGER)");
  return async function (user, d) {
    check(key, "AMap live routing is not configured.");
    check(
      d.consent === true &&
        Object.hasOwn(info, d.city) &&
        Object.hasOwn(modes, d.mode) &&
        validPoint(d.start) &&
        validPoint(d.end),
      "Confirm your route and two map pins first.",
    );
    const now = Date.now();
    write(db, () => {
      db.prepare("DELETE FROM route_checks WHERE at<?").run(now - 86400000);
      const row = db
        .prepare(
          "SELECT COUNT(*) n, SUM(owner=?) mine, SUM(at>?) recent FROM route_checks",
        )
        .get(user.id, now - 60000);
      check(
        row.n < 50 && Number(row.mine) < 10 && Number(row.recent) < 5,
        "Route limit reached. Use the external maps below.",
      );
      db.prepare("INSERT INTO route_checks VALUES (?,?)").run(user.id, now);
    });
    await checkpoint();
    async function get(path, params) {
      const url = new URL("https://restapi.amap.com/v3/" + path);
      url.search = new URLSearchParams({ ...params, key, output: "JSON" });
      const response = await request(url, {
        redirect: "error",
        signal: AbortSignal.timeout(7000),
      });
      const data = await response.json();
      if (!response.ok || data.status !== "1") throw Error();
      return data;
    }
    try {
      const locations = [d.start, d.end]
        .map(([lat, lng]) => lng.toFixed(6) + "," + lat.toFixed(6))
        .join("|");
      const converted = await get("assistant/coordinate/convert", {
        locations,
        coordsys: "gps",
      });
      const [origin, destination] = converted.locations.split(";");
      if (
        ![origin, destination].every((x) => /^\d+(\.\d+)?,\d+(\.\d+)?$/.test(x))
      )
        throw Error();
      const transit = ["metro", "bus"].includes(d.mode);
      const path = transit
        ? "transit/integrated"
        : d.mode === "car"
          ? "driving"
          : "walking";
      const { route } = await get("direction/" + path, {
        origin,
        destination,
        ...(transit
          ? { city: info[d.city].zh, strategy: d.mode === "bus" ? "5" : "0" }
          : {}),
      });
      const option = (transit ? route.transits : route.paths)[0];
      const seconds = Number(option.duration),
        meters = Number(option.distance);
      if (
        !Number.isFinite(seconds) ||
        !Number.isFinite(meters) ||
        seconds <= 0 ||
        meters <= 0
      )
        throw Error();
      const href =
        "https://uri.amap.com/navigation?" +
        new URLSearchParams({
          from: origin,
          to: destination,
          mode: transit ? "bus" : d.mode,
          src: "jetgo",
          callnative: "1",
        });
      return {
        minutes: Math.ceil(seconds / 60),
        km: (meters / 1000).toFixed(1),
        href,
      };
    } catch {
      throw new RuleError("No route returned. Use AMap search or Baidu below.");
    }
  };
}
