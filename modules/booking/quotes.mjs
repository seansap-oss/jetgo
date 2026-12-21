import { airports } from "./catalog.mjs";
import { check, write } from "../storage/sqlite.mjs";
export function quoteReady(q, env) {
  return (
    !!env.DUFFEL_ACCESS_TOKEN &&
    (q.product === "Flights" ||
      (q.product === "Hotels" && !!q.near && env.DUFFEL_STAYS === "1"))
  );
}
export async function quote(q, user, { db, env, checkpoint, request = fetch }) {
  check(quoteReady(q, env), "Supplier quotes are unavailable for this search.");
  const now = Date.now();
  write(db, () => {
    db.prepare("DELETE FROM quote_limits WHERE stamp<=?").run(now - 86400000);
    const usage = db
      .prepare(
        "SELECT count(*) total,sum(owner=?) personal,sum(stamp>?) minute FROM quote_limits",
      )
      .get(user.id, now - 60000);
    check(
      usage.total < 50 && usage.personal < 10 && usage.minute < 5,
      "Quote limit reached. Try again later.",
    );
    db.prepare("INSERT INTO quote_limits VALUES (?,?)").run(user.id, now);
  });
  await checkpoint?.();
  const people = Array.from({ length: q.adults }, () => ({ type: "adult" }));
  const flight = q.product === "Flights";
  let data;
  if (flight) {
    const slices = q.legs.map((l) => ({
      origin: l.from,
      destination: l.to,
      departure_date: l.date,
    }));
    if (q.end)
      slices.push({
        origin: slices[0].destination,
        destination: slices[0].origin,
        departure_date: q.end,
      });
    data = { slices, passengers: people, cabin_class: q.cabin };
  } else {
    const [, , , latitude, longitude] = airports[q.near];
    data = {
      rooms: q.rooms,
      check_in_date: q.date,
      check_out_date: q.end,
      guests: people,
      location: { radius: 10, geographic_coordinates: { latitude, longitude } },
    };
  }
  try {
    const response = await request(
      "https://api.duffel.com/" +
        (flight
          ? "air/offer_requests?return_offers=true&supplier_timeout=8000"
          : "stays/search"),
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Duffel-Version": "v2",
          Accept: "application/json",
          "Accept-Encoding": "gzip",
          Authorization: "Bearer " + env.DUFFEL_ACCESS_TOKEN,
        },
        redirect: "error",
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({ data }),
      },
    );
    if (response.ok) {
      const { data: r } = await response.json();
      const results = flight ? r.offers : r.results;
      return {
        test:
          !env.DUFFEL_ACCESS_TOKEN.startsWith("duffel_live_") ||
          r.live_mode === false,
        prices: results
          .slice(0, 8)
          .map((x) =>
            flight
              ? {
                  name: x.owner?.name,
                  amount: x.total_amount,
                  currency: x.total_currency,
                  departure: x.slices?.[0]?.segments?.[0]?.departing_at,
                  expires: x.expires_at,
                }
              : {
                  name: x.accommodation?.name,
                  amount: x.cheapest_rate_total_amount,
                  currency: x.cheapest_rate_total_currency,
                },
          )
          .filter((x) => x.name && x.amount && x.currency),
      };
    }
  } catch {}
  check(false, "No supplier response. Try a provider link instead.");
}
