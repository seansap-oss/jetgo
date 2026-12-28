import { useJourney } from "./Journey";
import { gateways } from "../../modules/journey/arrival.mjs";
import { Contact } from "./Stay";
import { getCountryForCity } from "../../modules/journey/asia.mjs";
import { cityNames } from "../../modules/journey/markets.mjs";
import React, { useEffect, useRef, useState } from "react";
import {
  AirplaneTilt,
  Bed,
  Train,
  Bus,
  Car,
  Ticket,
  SimCard,
  MagnifyingGlass,
  ArrowsLeftRight,
  ArrowUpRight,
  BookmarkSimple,
  ArrowRight,
  Plus,
  Sparkle,
  ClockCounterClockwise,
  CaretRight,
  X,
} from "@phosphor-icons/react";
import {
  airports,
  stations,
  products,
  currencies,
  cabins,
  summary,
  dayAfter,
} from "../../modules/booking/catalog.mjs";
import {
  asiaCountries,
  asiaDestinationNames,
  asiaRoutes,
} from "../../modules/booking/asia.mjs";
import { api, languages } from "./shared";
import "./book.css";
const icons = [AirplaneTilt, Bed, Train, Bus, Car, Ticket, SimCard];
const airportList = Object.entries(airports).map(
  ([code, [city, name, country]]) => ({
    code,
    city,
    name,
    country,
    terms: [
      code,
      city,
      name,
      code === "GOI" || code === "GOX" ? "Goa" : "",
      code === "BLR" ? "Bangalore" : "",
      code === "BOM" ? "Bombay" : "",
    ]
      .join(" ")
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase(),
  }),
);
const hubs = [
  "DEL",
  "BOM",
  "IMF",
  "BLR",
  "CCU",
  "MAA",
  "HYD",
  "GOI",
  "DXB",
  "PVG",
  "PEK",
  "BKK",
  "CNX",
  "HKT",
  "SGN",
  "HAN",
  "DAD",
  "HND",
  "NRT",
  "KIX",
  "SAI",
  "PNH",
  "VTE",
  "LPQ",
];
function Airport({ label, value, onChange, optional }) {
  const [expanded, set] = useState(false),
    [pos, index] = useState(0);
  const term = value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const place = Object.hasOwn(airports, value) ? airports[value] : null;
  const matches = term
    ? airportList
        .filter((a) => a.terms.includes(term))
        .sort((a, b) => rank(b) - rank(a))
        .slice(0, 7)
    : hubs
        .map((code) => airportList.find((x) => x.code === code))
        .filter(Boolean);
  function rank(a) {
    return (
      (a.code.toLowerCase() === term ? 20 : 0) +
      (a.city.toLowerCase().startsWith(term) ? 5 : 0) +
      (hubs.includes(a.code) ? 2 : 0)
    );
  }
  function select(code) {
    onChange(code);
    set(false);
  }
  return (
    <div
      className="bkAirport"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) set(false);
      }}
    >
      <label>
        {label}
        <input
          aria-label={label}
          autoComplete="off"
          required={!optional}
          placeholder="City or IATA"
          maxLength={55}
          value={expanded || !place ? value : place[0] + " (" + value + ")"}
          onFocus={(e) => {
            set(true);
            index(0);
            requestAnimationFrame(() => e.target.select());
          }}
          onClick={() => set(true)}
          onChange={(e) => {
            const s = e.target.value;
            onChange(s.length <= 3 ? s.toUpperCase() : s);
            index(0);
            set(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") set(false);
            if (!expanded) return;
            if (e.key === "Enter" && matches[pos]) {
              e.preventDefault();
              select(matches[pos].code);
            }
            if (e.key.startsWith("Arrow") && matches.length) {
              e.preventDefault();
              index(
                (pos + (e.key === "ArrowDown" ? 1 : -1) + matches.length) %
                  matches.length,
              );
            }
          }}
        />
      </label>
      {expanded && (
        <div className="bkSuggestions">
          {matches.map(({ code, city, country, name }, i) => (
            <button
              type="button"
              key={code}
              className={pos === i ? "isHot" : ""}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => select(code)}
            >
              <span>
                {city} · {country}
                <small>{name}</small>
              </span>
              <b>{code}</b>
            </button>
          ))}
          {!matches.length && <p>Try a three-letter airport code.</p>}
        </div>
      )}
    </div>
  );
}
const today = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
function fresh(product, seed) {
  const port = seed?.city
    ? gateways(seed.city, localStorage.getItem("jetgo-port-" + seed.city))[0]
        ?.code
    : null;
  const date = seed?.start >= today() ? seed.start : dayAfter(today(), 7);
  return {
    product,
    date,
    from: seed?.from || (seed?.city === "Beijing" ? "Shanghai" : "Beijing"),
    to:
      product === "eSIM"
        ? getCountryForCity(seed?.city)
        : seed?.city || "Shanghai",
    end: seed?.end > date ? seed.end : dayAfter(date, 3),
    currency:
      asiaCountries.find((c) => c.name === getCountryForCity(seed?.city))
        ?.currency || "CNY",
    adults: 1,
    rooms: 1,
    cabin: "economy",
    legs: [{ from: port === "PEK" ? "SHA" : "PEK", to: port || "SHA", date }],
  };
}
function Choice({ label, value, choices, onChange }) {
  return (
    <label>
      {label}
      <select
        value={value}
        onChange={(e) =>
          onChange(
            typeof value === "number" ? Number(e.target.value) : e.target.value,
          )
        }
      >
        {choices.map((x) => (
          <option key={x} value={x}>
            {String(x).replace("_", " ")}
          </option>
        ))}
      </select>
    </label>
  );
}
function outbound(provider, query) {
  fetch("/api/travel", {
    method: "POST",
    keepalive: true,
    signal: AbortSignal.timeout(12000),
    headers: { "Content-Type": "application/json", "X-Lantern": "1" },
    body: JSON.stringify({
      action: "click",
      query,
      name: provider.name,
      affiliate: provider.affiliate,
    }),
  }).catch(() => {});
}
const allDestinations = [...new Set([...cityNames, ...asiaDestinationNames])];
const featuredRoutes = [
  asiaRoutes[0],
  asiaRoutes[1],
  asiaRoutes[3],
  asiaRoutes[6],
  asiaRoutes[9],
  asiaRoutes[12],
  asiaRoutes[15],
  asiaRoutes[17],
  asiaRoutes[5],
];
export default function Book({
  user,
  open,
  features,
  booking,
  langs,
  city,
  onThread,
}) {
  const [q, set] = useState(() =>
      fresh(booking?.product || "Hotels", booking || { city }),
    ),
    [result, show] = useState(null),
    [busy, wait] = useState(false),
    [msg, say] = useState(""),
    [items, save] = useState([]),
    [prices, price] = useState(null),
    [advice, plan] = useState(""),
    [brief, edit] = useState(""),
    [modesOpen, setModesOpen] = useState(false),
    [tabsOverflow, setTabsOverflow] = useState(false),
    [countryFilter, setCountryFilter] = useState(
      getCountryForCity(city) === "China"
        ? "All Asia"
        : getCountryForCity(city),
    );
  const form = useRef(),
    results = useRef(),
    history = useRef(),
    tabsRef = useRef(),
    tabRefs = useRef([]),
    owner = user?.user?.id;
  const p = q.product,
    flight = p === "Flights",
    hotel = p === "Hotels",
    rail = p === "Trains",
    multi = q.legs?.length > 1;
  const [local, list] = useState(null);
  useEffect(() => {
    let active = true;
    list(null);
    if (result && hotel && cityNames.includes(result.query.to))
      api("profiles", { action: "public", city: result.query.to })
        .then((rows) => {
          if (active)
            list(
              rows.filter((r) => ["hotel", "hostel", "bnb"].includes(r.type)),
            );
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [result]);
  const mode = multi ? "Multi-city" : q.end !== "" ? "Round trip" : "One way";
  const jump = (ref) =>
    requestAnimationFrame(() =>
      ref.current?.scrollIntoView({ block: "start", behavior: "smooth" }),
    );
  useEffect(() => {
    let active = true;
    save([]);
    plan("");
    price(null);
    if (owner)
      api("travel", { action: "history" })
        .then((rows) => {
          if (active) save(rows);
        })
        .catch((e) => {
          if (active) say(e.message);
        });
    return () => {
      active = false;
    };
  }, [owner]);
  async function run(fn) {
    if (busy) return;
    wait(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  function change(fields) {
    set({ ...q, ...fields });
    show(null);
    price(null);
    plan("");
    say("");
  }
  function leg(i, patch) {
    change({ legs: q.legs.map((l, j) => (j === i ? { ...l, ...patch } : l)) });
  }
  function pick(product, params = {}) {
    change({
      ...fresh(product, { city }),
      adults: q.adults,
      currency: q.currency,
      near: "",
      ...params,
    });
  }
  function dateField(label, value, action, min = today()) {
    return (
      <label>
        {label}
        <input
          type="date"
          required
          value={value || ""}
          min={min}
          onChange={(e) => action(e.target.value)}
        />
      </label>
    );
  }
  function cityField(key, label) {
    return (
      <label>
        {label}
        <input
          required
          maxLength="72"
          list={
            rail
              ? "bkStations"
              : p === "eSIM"
                ? "esimCountries"
                : "cnDestinations"
          }
          value={q[key]}
          onFocus={(e) => e.target.select()}
          onChange={(e) =>
            change({
              [key]:
                rail && Object.hasOwn(stations, e.target.value.toUpperCase())
                  ? e.target.value.toUpperCase()
                  : e.target.value,
            })
          }
        />
        {rail && Object.hasOwn(stations, q[key]) && (
          <small>{stations[q[key]]}</small>
        )}
      </label>
    );
  }
  function mutate(action, params) {
    if (!owner) return open("Sign in");
    run(async () => {
      save(await api("travel", { action, ...params }));
      if (action === "save") {
        say("Saved to your travel history.");
        jump(history);
      }
    });
  }
  const journey = useJourney();
  function look(e) {
    e.preventDefault();
    run(async () => {
      const data = await api("travel", { action: "search", query: q });
      journey?.record("Book · " + city + " · " + (q.product || "Travel"));
      show(data);
      price(null);
      plan("");
      jump(results);
    });
  }
  useEffect(() => {
    const el = tabsRef.current;
    if (!el) return;
    const measure = () => setTabsOverflow(el.scrollWidth > el.clientWidth + 2);
    measure();
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(measure)
        : null;
    if (ro) ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  useEffect(() => {
    const idx = products.indexOf(p);
    const btn = tabRefs.current[idx];
    if (btn && tabsRef.current) {
      btn.scrollIntoView({
        behavior: "smooth",
        inline: "nearest",
        block: "nearest",
      });
    }
  }, [p]);
  useEffect(() => {
    if (!modesOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setModesOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modesOpen]);
  const visibleRoutes =
    countryFilter === "All Asia"
      ? featuredRoutes
      : asiaRoutes.filter((r) => r[4] === countryFilter);
  const selectedCountry = asiaCountries.find((c) => c.name === countryFilter);
  const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const text = result ? summary(result.query) : "";
  return (
    <main className="bookPage">
      <section className="bkHero chinaArt">
        <div>
          <span>CHINA, ASIA & BEYOND</span>
          <h1>
            Where <em>next?</em>
          </h1>
          <p>Find a room, a local ride or your next train across Asia.</p>
        </div>
      </section>
      <form className="bkPanel" ref={form} onSubmit={look}>
        {hotel && booking?.budget && (
          <small>
            Stay preference · {booking.budget} · Confirm rates on the booking
            site.
          </small>
        )}
        <fieldset disabled={busy}>
          <datalist id="cnDestinations">
            {allDestinations.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
          <datalist id="esimCountries">
            {asiaCountries.map((c) => (
              <option key={c.code} value={c.name} />
            ))}
          </datalist>
          <div
            className={tabsOverflow ? "bkTabsWrap hasOverflow" : "bkTabsWrap"}
          >
            <div
              className="bkTabs"
              ref={tabsRef}
              role="tablist"
              aria-label="Booking options"
            >
              {products.map((name, i) => {
                const Icon = icons[i];
                return (
                  <button
                    key={name}
                    ref={(el) => {
                      tabRefs.current[i] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={p === name}
                    aria-pressed={p === name}
                    onClick={() => {
                      if (p !== name) pick(name);
                    }}
                  >
                    <Icon weight={p === name ? "fill" : "regular"} />
                    {name}
                  </button>
                );
              })}
            </div>
            {tabsOverflow && (
              <button
                type="button"
                className="bkTabsMore"
                aria-label="Show all booking options"
                aria-expanded={modesOpen}
                aria-haspopup="dialog"
                onClick={() => setModesOpen(true)}
              >
                <CaretRight weight="bold" />
              </button>
            )}
          </div>
          <div className="bkBar">
            {flight ? (
              <div className="bkModes">
                {["Round trip", "One way", "Multi-city"].map((x) => (
                  <button
                    type="button"
                    key={x}
                    aria-pressed={mode === x}
                    onClick={() => {
                      if (x === mode) return;
                      const l = q.legs[0],
                        date = dayAfter(l.date || today(), 3);
                      change({
                        end: x === "Round trip" ? date : "",
                        legs:
                          x === "Multi-city"
                            ? [l, { from: l.to, to: "", date }]
                            : [l],
                      });
                    }}
                  >
                    {x}
                  </button>
                ))}
              </div>
            ) : (
              <strong>
                {rail
                  ? getCountryForCity(city) === "China"
                    ? "China Railway & international routes"
                    : "Rail routes"
                  : p === "eSIM"
                    ? "Mobile data abroad"
                    : hotel
                      ? "Find a stay"
                      : "Search by destination"}
              </strong>
            )}
            <button
              type="button"
              onClick={() => (owner ? jump(history) : open("Sign in"))}
            >
              <ClockCounterClockwise />
              Travel history
            </button>
          </div>
          {flight ? (
            q.legs.map((l, i) => (
              <div className="bkRow" key={i}>
                <div className="bkPair">
                  <Airport
                    label={multi ? "From · " + (i + 1) : "From"}
                    value={l.from}
                    onChange={(from) => leg(i, { from })}
                  />
                  <button
                    className="bkSwap"
                    type="button"
                    aria-label="Swap airports"
                    onClick={() => leg(i, { to: l.from, from: l.to })}
                  >
                    <ArrowsLeftRight />
                  </button>
                  <Airport
                    label="To"
                    value={l.to}
                    onChange={(to) => leg(i, { to })}
                  />
                </div>
                <div className="bkDates">
                  {dateField(
                    "Departure",
                    l.date,
                    (date) => {
                      const legs = q.legs.map((a, j) =>
                        j === i ? { ...a, date } : a,
                      );
                      change({
                        legs,
                        end: q.end && q.end < date ? dayAfter(date, 3) : q.end,
                      });
                    },
                    q.legs[i - 1]?.date || today(),
                  )}
                  {q.end !== "" &&
                    !multi &&
                    mode === "Round trip" &&
                    dateField(
                      "Return",
                      q.end,
                      (end) => change({ end: end || null }),
                      l.date,
                    )}
                  {multi && q.legs.length > 2 && (
                    <button
                      type="button"
                      onClick={() =>
                        change({ legs: q.legs.filter((_, j) => j !== i) })
                      }
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="bkRow">
              <div className="bkPair">
                {["Trains", "Buses", "Transfers"].includes(p) &&
                  cityField("from", rail ? "From station" : "From")}
                {cityField(
                  "to",
                  hotel
                    ? "City or neighborhood"
                    : p === "eSIM"
                      ? "Country"
                      : rail
                        ? "To station"
                        : p === "Activities"
                          ? "City or attraction"
                          : "To",
                )}
                {hotel && features.stays && (
                  <Airport
                    optional
                    label="Duffel near airport"
                    value={q.near || ""}
                    onChange={(near) => change({ near })}
                  />
                )}
              </div>
              <div className="bkDates">
                {dateField(hotel ? "Check-in" : "Travel date", q.date, (date) =>
                  change({
                    date,
                    end: date && date >= q.end ? dayAfter(date) : q.end,
                  }),
                )}
                {hotel &&
                  dateField(
                    "Check-out",
                    q.end,
                    (end) => change({ end }),
                    q.date ? dayAfter(q.date) : today(),
                  )}
              </div>
            </div>
          )}
          {rail && (
            <>
              <datalist id="bkStations">
                {cityNames.map((n) => (
                  <option key={n} value={n} />
                ))}
                {Object.entries(stations).map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </datalist>
              <p>
                Choose a station or enter a city or station code. Confirm your
                exact train on the provider’s site.
              </p>
            </>
          )}
          {flight && multi && q.legs.length < 4 && (
            <button
              type="button"
              onClick={() =>
                change({
                  legs: [
                    ...q.legs,
                    {
                      from: q.legs.at(-1).to,
                      to: "",
                      date: dayAfter(q.legs.at(-1).date || today(), 2),
                    },
                  ],
                })
              }
            >
              <Plus /> Add flight
            </button>
          )}
          <div className="bkBottom">
            <Choice
              label="Adults"
              choices={numbers}
              value={q.adults}
              onChange={(adults) =>
                change({ adults, rooms: Math.min(adults, q.rooms || 1) })
              }
            />
            {hotel && (
              <Choice
                label="Rooms"
                choices={numbers.slice(0, q.adults)}
                value={q.rooms}
                onChange={(rooms) => change({ rooms })}
              />
            )}
            {flight && (
              <Choice
                label="Cabin"
                choices={cabins}
                value={q.cabin}
                onChange={(cabin) => change({ cabin })}
              />
            )}
            <Choice
              label="Currency"
              choices={currencies}
              value={q.currency}
              onChange={(currency) => change({ currency })}
            />
            <button type="submit" className="bkGo">
              <MagnifyingGlass weight="bold" />
              {busy
                ? "Working…"
                : "Search " + (p === "eSIM" ? "eSIMs" : p.toLowerCase())}
            </button>
          </div>
        </fieldset>
      </form>

      {msg && (
        <p role="status" className="bkMsg">
          {msg}
        </p>
      )}
      {result ? (
        <section ref={results} className="bkResults">
          {local?.length > 0 && (
            <>
              <h2>Jetgo stays · {result.query.to}</h2>
              {local.map((p) => (
                <article className="cnRoom" key={p.id}>
                  <h3>{p.name}</h3>
                  <p>{p.address}</p>
                  <Contact
                    {...{ p, open, user, onThread }}
                    seed={result.query}
                  />
                </article>
              ))}
            </>
          )}
          <h2>{p} · Choose a provider</h2>
          <strong>{text}</strong>
          <p>
            Check prices, availability, currency and refund terms on the
            provider’s site. Complete payment there.{" "}
            {result.providers.some((x) => x.affiliate) &&
              "jetgo may earn a commission from referral links."}
          </p>
          {result.providers.map((x) => (
            <a
              className="bkOption"
              href={x.url}
              key={x.name + x.affiliate}
              target="_blank"
              rel={x.affiliate ? "sponsored noreferrer" : "noreferrer"}
              onClick={() => outbound(x, result.query)}
            >
              <div>
                <b>{x.name}</b>
                <small>{x.note}</small>
              </div>
              <ArrowUpRight />
            </a>
          ))}
          <div className="bkTools">
            <button
              disabled={busy}
              onClick={() => mutate("save", { query: result.query })}
            >
              <BookmarkSimple />
              {owner ? "Save search" : "Sign in to save"}
            </button>
            <button
              onClick={() =>
                run(async () => {
                  await navigator.clipboard.writeText(p + " · " + text);
                  say("Copied travel details.");
                })
              }
            >
              Copy details
            </button>
            {flight && (
              <button
                onClick={() => {
                  const l = q.legs.at(-1);
                  pick("Hotels", {
                    to: airports[l.to][0],
                    date: l.date,
                    end: q.end > l.date ? q.end : dayAfter(l.date, 2),
                  });
                  jump(form);
                }}
              >
                Find hotels <ArrowRight />
              </button>
            )}
          </div>
          {result.quotes && (
            <>
              <button
                disabled={busy}
                onClick={() =>
                  owner
                    ? run(async () =>
                        price(
                          await api("travel", {
                            action: "quote",
                            query: result.query,
                            consent: true,
                          }),
                        ),
                      )
                    : open("Sign in")
                }
              >
                Send search to Duffel for{" "}
                {hotel ? "rates within 10 km of " + q.near : "fares"}
              </button>
              {prices && (
                <div>
                  <b>
                    {prices.test ? "Test prices" : "Indicative prices"} · Verify
                    before purchase
                  </b>
                  {!prices.prices.length && <p>No matches returned.</p>}
                  {prices.prices.map((v, i) => (
                    <p key={i}>
                      {v.name} · {v.currency} {v.amount}{" "}
                      {v.departure?.replace("T", " ")}{" "}
                      {v.expires &&
                        " · expires " + new Date(v.expires).toLocaleString()}
                    </p>
                  ))}
                </div>
              )}
            </>
          )}
          {features.ai && (
            <details>
              <summary>
                <Sparkle /> Plan around this search
              </summary>
              <p>
                Send these travel details and preferences to approved free AI
                services for an AI itinerary. Leave out personal details. Verify
                all suggestions.
              </p>
              <input
                aria-label="Trip preferences"
                value={brief}
                maxLength={180}
                onChange={(e) => edit(e.target.value)}
                placeholder="Budget, pace, food, interests…"
              />
              <button
                disabled={busy}
                onClick={() =>
                  owner
                    ? run(async () =>
                        plan(
                          await api("package", {
                            text: [languages[langs[0]], p, text, brief].join(
                              " · ",
                            ),
                            consent: true,
                          }),
                        ),
                      )
                    : open("Sign in")
                }
              >
                {owner ? "Create itinerary" : "Sign in for AI"}
              </button>
              <p style={{ whiteSpace: "pre-line" }}>{advice}</p>
            </details>
          )}
        </section>
      ) : (
        <section className="bkPopular">
          <div className="bkPopularHead">
            <h2>Routes to explore</h2>
            <div
              className="bkCountries"
              role="tablist"
              aria-label="Filter routes by country"
            >
              {["All Asia", ...asiaCountries.map((c) => c.name)].map((name) => (
                <button
                  key={name}
                  type="button"
                  role="tab"
                  aria-selected={countryFilter === name}
                  aria-pressed={countryFilter === name}
                  onClick={() => setCountryFilter(name)}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
          {selectedCountry && (
            <div className="bkCountryBar">
              <span>{selectedCountry.note}</span>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  pick("eSIM", {
                    to: selectedCountry.name,
                    currency: selectedCountry.currency,
                  });
                  jump(form);
                }}
              >
                {selectedCountry.name} eSIM <ArrowRight />
              </button>
            </div>
          )}
          <div className="bkRouteGrid">
            {visibleRoutes.map(([a, b, from, to, country]) => (
              <button
                disabled={busy}
                key={from + "-" + to}
                onClick={() => {
                  pick("Flights", {
                    legs: [{ from, to, date: dayAfter(today(), 7) }],
                  });
                  jump(form);
                }}
              >
                <span>
                  <small>
                    {country} · {from} · {to}
                  </small>
                  {a} <ArrowRight /> {b}
                </span>
                <AirplaneTilt weight="duotone" />
              </button>
            ))}
          </div>
        </section>
      )}
      {modesOpen && (
        <div
          className="bkModeBackdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModesOpen(false);
          }}
        >
          <div
            className="bkModeDialog"
            role="dialog"
            aria-modal="true"
            aria-label="All booking options"
          >
            <div className="bkModeHead">
              <h3>All booking options</h3>
              <button
                type="button"
                aria-label="Close booking options"
                onClick={() => setModesOpen(false)}
              >
                <X weight="bold" />
              </button>
            </div>
            <div className="bkModeGrid">
              {products.map((name, i) => {
                const Icon = icons[i];
                const active = p === name;
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      if (p !== name) pick(name);
                      setModesOpen(false);
                    }}
                  >
                    <Icon weight={active ? "fill" : "regular"} />
                    <span>{name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {owner && (
        <section className="bkResults" ref={history}>
          <h2>Travel history</h2>
          <p>
            Private notes only. Changing a status here won’t book or cancel
            anything with a provider.
          </p>
          {!items.length && <p>Your saved searches will appear here.</p>}
          {items.map(({ id, details, status }) => (
            <div className="bkRecord" key={id}>
              <b>
                {details.product} · {summary(details)}
              </b>
              <div className="bkTools">
                <select
                  aria-label="My status"
                  value={status}
                  disabled={busy}
                  onChange={(e) =>
                    mutate("status", { id, status: e.target.value })
                  }
                >
                  {["Planned", "Booked elsewhere", "Cancelled"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <button
                  disabled={busy}
                  onClick={() => {
                    pick(details.product, {
                      ...details,
                      end: details.end || "",
                    });
                    jump(form);
                  }}
                >
                  Reuse search
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    if (confirm("Remove this private note?"))
                      mutate("remove", { id });
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
