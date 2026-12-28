import { Tools, StopActions } from "./Journey";
import { customStops } from "../../modules/journey/atlas.mjs";
import { getCountryForCity } from "../../modules/journey/asia.mjs";
import { Pack } from "./Pack";
import { guideFor } from "../../modules/journey/markets.mjs";
import { asiaCities, googleMapsUrl } from "../../modules/journey/asia.mjs";
import { DayMap, RouteTabs, saveOffline } from "./DayMap";
import { Directions } from "./Atlas";
import { directions } from "../../modules/journey/atlas.mjs";
import { hasHighlights, info } from "../../modules/journey/china.mjs";
import React, { useEffect, useState } from "react";
import {
  CalendarBlank,
  MapPin,
  CheckCircle,
  PencilSimple,
  Plus,
  Trash,
  DownloadSimple,
  FloppyDisk,
} from "@phosphor-icons/react";
import {
  today,
  plus,
  fmt,
  cities,
  defaults,
  validate,
  buildDays,
  parseBooking,
  calendar,
  transfers,
} from "../../modules/journey/plan.mjs";
import { Mic, Language } from "./Talk";
import { api } from "./shared";

function link(destination, city) {
  return guideFor(city)
    ? googleMapsUrl(city, destination)
    : directions(city, destination).AMap;
}
function download(t) {
  const url = URL.createObjectURL(
    new Blob([calendar(t)], { type: "text/calendar;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "Hop-" + t.start + ".ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Import({ patch }) {
  const [raw, set] = useState("");
  const data = parseBooking(raw);
  return (
    <details>
      <summary>Import a booking message</summary>
      <p>
        Paste selected lines from your email or chat. Remove personal
        identifiers. The text stays in this tab. We read the first and last
        YYYY-MM-DD dates, 24-hour times, known city or airport codes, and
        “Hotel” followed by a colon.
      </p>
      <textarea
        placeholder={
          "PVG 2027-03-12 09:30\nHotel: Example Inn\n2027-03-14 19:00"
        }
        value={raw}
        maxLength={4000}
        onChange={(e) => set(e.target.value)}
      />
      {raw && (
        <>
          <p>
            Review the destination-local dates and times. Check which airport is
            the destination.
          </p>
          {Object.entries(data).map(([k, v]) => (
            <div className="row" key={k}>
              <b>{k}</b>
              <span>{v}</span>
            </div>
          ))}
          {Object.keys(data).length ? (
            <button
              className="quiet"
              onClick={() => {
                patch({
                  ...data,
                  ...(data.city && !data.airport ? { airport: "" } : {}),
                });
                set("");
              }}
            >
              Apply reviewed fields
            </button>
          ) : (
            <p>No recognized fields. Enter the trip below.</p>
          )}
        </>
      )}
    </details>
  );
}
const checks = [
  "Check entry documents",
  "Immigration",
  "Collect bags",
  "Clear customs",
  "Get connected",
  "Find hotel transport",
];
function Essentials({ t, patch, go }) {
  const guide = guideFor(t.city),
    currency = guide?.currency.slice(0, 3) || "CNY";
  const [from, a] = useState(100),
    [to, b] = useState(700),
    [fee, c] = useState(5);
  return (
    <section className="panel">
      <h2>Arrival checklist</h2>
      {checks.map((s, i) => (
        <label className="check" key={s}>
          <input
            type="checkbox"
            checked={t.checklist.includes(i)}
            onChange={(e) =>
              patch({
                checklist: e.target.checked
                  ? [...t.checklist, i]
                  : t.checklist.filter((x) => x !== i),
              })
            }
          />
          {s}
        </label>
      ))}
      <button className="quiet" onClick={() => go("Translate")}>
        Practice airport phrases
      </button>
      <details>
        <summary>Entry, transport & luggage</summary>
        <p>
          Check passport, purpose, transit route and dates with the authorities.
          Verify current schedules and registration requirements separately.
        </p>
        {(guide
          ? [
              [guide.entryLabel, guide.entryUrl],
              [guide.railLabel, guide.railUrl],
              [
                "Find luggage storage on a map",
                link("luggage storage", t.city),
              ],
            ]
          : [
              ["Entry guidance", "https://en.nia.gov.cn/"],
              [
                "Official arrival card",
                "https://s.nia.gov.cn/ArrivalCardFillingPC/",
              ],
              ["China Railway · tickets", "https://www.12306.cn/en/index.html"],
              ...(t.city === "Shanghai"
                ? [
                    [
                      "Shanghai airport trains, buses and taxis",
                      "https://english.shanghai.gov.cn/en-Individuals-Transportation-PublicTransport/20260813/7366238930024ac8b22e5adf82217bd8.html",
                    ],
                    [
                      "Shanghai luggage storage guide",
                      "https://english.shanghai.gov.cn/en-EditorsPick-ShopinShanghai/20240621/1790b4e1dac24ec08849f07ebd91b5b3.html",
                    ],
                  ]
                : []),
              [
                "Travel and payment guidance",
                "https://english.www.gov.cn/2025special/bizexpatsinchina2025/",
              ],
              ["Find luggage storage on a map", link("行李寄存", t.city)],
            ]
        ).map(([label, url]) => (
          <a key={label} href={url} target="_blank" rel="noreferrer">
            {label} ↗
          </a>
        ))}
      </details>
      <details>
        <summary>Compare an exchange quote</summary>
        <p>
          Use the same source currency for each quote. Enter the fee in that
          currency and the amount you actually receive.
        </p>
        {[
          ["Amount exchanged", from, a],
          ["Extra fee", fee, c],
          [currency + " received", to, b],
        ].map(([label, v, set]) => (
          <label key={label}>
            {label}
            <input
              min="0"
              type="number"
              value={v}
              onChange={(e) => set(e.target.value)}
            />
          </label>
        ))}
        {+from > 0 && +fee >= 0 && +to > 0 && (
          <b>
            {(+to / (+from + +fee)).toFixed(4)} {currency} per source unit after
            fees
          </b>
        )}
        <p>Example inputs only. Check live provider quotes.</p>
      </details>
    </section>
  );
}
function Timeline({ day, t, patch, lang, setLang, user, features, open }) {
  const [copyTo, target] = useState("");
  const [draft, set] = useState(t.notes[day.date] || ""),
    [premium, upgrade] = useState(false),
    [editing, edit] = useState(""),
    [proposal, propose] = useState(""),
    [busy, wait] = useState(false),
    [err, error] = useState("");
  const apply = (note) => {
    patch({ notes: { ...t.notes, [day.date]: note } });
    set(note);
    propose("");
  };
  async function ask() {
    if (!user) return open("Sign in");
    wait(true);
    error("");
    try {
      propose(
        await api("suggest", {
          city: day.city,
          text: draft,
          consent: true,
          premium,
        }),
      );
    } catch (e) {
      error(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <div className="row">
        <h2>
          {fmt(day.date)} · {day.city}
        </h2>
        <small>{guideFor(t.city)?.name || "China"} time</small>
      </div>
      {day.warning && <p className="notice">{day.warning}</p>}
      {day.items.map((item) => (
        <div className="stop" key={item.key}>
          <time>{item.time}</time>
          <div>
            {editing === item.key ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const value = new FormData(e.target).get("title").trim();
                  if (value) {
                    if (item.key.includes(":pin")) {
                      const n = item.key.at(-1).charCodeAt(0) - 97;
                      patch({
                        routes: {
                          ...t.routes,
                          [day.date]: t.routes[day.date].map((r, i) =>
                            i === n ? { name: value, point: null } : r,
                          ),
                        },
                      });
                    } else patch({ edits: { ...t.edits, [item.key]: value } });
                    edit("");
                  }
                }}
              >
                <input
                  autoFocus
                  name="title"
                  required
                  maxLength={120}
                  defaultValue={item.label}
                />
                <button>Keep edit</button>
              </form>
            ) : (
              <>
                <b>{item.label}</b>
                <StopActions item={item} place={day.city || t.city} />
                <details>
                  <summary>
                    Alert ·{" "}
                    {(t.alerts?.[item.key] ?? 15)
                      ? (t.alerts?.[item.key] ?? 15) + " min"
                      : "Off"}
                  </summary>
                  <label>
                    Minutes before · 0 turns off
                    <input
                      type="number"
                      min="0"
                      max="1440"
                      value={t.alerts?.[item.key] ?? 15}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        if (Number.isInteger(n) && n >= 0 && n <= 1440)
                          patch({ alerts: { ...t.alerts, [item.key]: n } });
                      }}
                    />
                  </label>
                  <div className="jgTools">
                    {[0, 10, 30, 60].map((n) => (
                      <button
                        key={n}
                        onClick={() =>
                          patch({ alerts: { ...t.alerts, [item.key]: n } })
                        }
                      >
                        {n || "Off"}
                      </button>
                    ))}
                  </div>
                  Export Calendar to apply.
                </details>
                {item.place && (
                  <Directions
                    city={day.city}
                    name={item.place}
                    from={item.key.endsWith(":transfer") ? t.airport : ""}
                  />
                )}
              </>
            )}
          </div>
          <button
            aria-label={"Edit " + item.label}
            onClick={() => edit(editing === item.key ? "" : item.key)}
          >
            <PencilSimple />
          </button>
        </div>
      ))}
      {t.reminders
        .filter((r) => r.date === day.date)
        .map((r, i) => (
          <p className="notice" key={i}>
            {r.time} · {r.label}
          </p>
        ))}
      <details>
        <summary>Copy day</summary>
        <label>
          Copy activities to
          <select value={copyTo} onChange={(e) => target(e.target.value)}>
            <option value="">Choose a date</option>
            {buildDays(t)
              .filter((d) => d.city === day.city && d.date !== day.date)
              .map((d) => (
                <option key={d.date} value={d.date}>
                  {fmt(d.date)}
                </option>
              ))}
          </select>
        </label>
        <small>
          Same city only. The new date keeps its transfers and reservations.
          Edit stops in Map.
        </small>
        <button
          disabled={!copyTo}
          onClick={() => {
            if (
              !buildDays(t).some(
                (d) =>
                  d.date === copyTo &&
                  d.city === day.city &&
                  copyTo !== day.date,
              )
            )
              return;
            if (
              confirm(
                "Replace activities and notes on " +
                  copyTo +
                  "? No reservations will be made.",
              )
            ) {
              const fields = {
                routes: {
                  ...t.routes,
                  [copyTo]: customStops({ ...t, city: day.city }, day),
                },
                notes: { ...t.notes, [copyTo]: t.notes[day.date] || "" },
              };
              const preview = buildDays({ ...t, ...fields }).find(
                (d) => d.date === copyTo,
              );
              if (
                !preview ||
                preview.items.filter((v) => v.key.includes(":pin")).length !==
                  fields.routes[copyTo].length
              )
                return alert(
                  "Not enough time on that day. Choose another date.",
                );
              patch(fields);
              target("");
              alert("Copied to " + copyTo);
            }
          }}
        >
          Copy activities
        </button>
      </details>
      <div className="request">
        <h3>Make this day yours</h3>
        <p>
          Try a late start, coffee, a relaxed day or dancing. Local matching
          supports English, Russian, German and Chinese keywords.
        </p>
        <textarea
          dir="auto"
          aria-label="Daily wishes"
          maxLength={400}
          value={draft}
          onChange={(e) => {
            set(e.target.value);
            propose("");
          }}
          placeholder="Sleep in, then coffee and a slow afternoon"
        />
        <div className="chips">
          {["Sleep in", "Coffee", "Relax", "Nightlife"].map((v) => (
            <button
              key={v}
              onClick={() => {
                set((draft ? draft + ", " : "") + v);
                propose("");
              }}
            >
              {v}
            </button>
          ))}
        </div>
        <details>
          <summary>Voice input</summary>
          <Language lang={lang} set={setLang} />
          <Mic
            lang={lang}
            onText={(s) => {
              set(s);
              propose("");
            }}
          />
        </details>
        <button className="primary" onClick={() => apply(draft.slice(0, 400))}>
          Update this day
        </button>
        {features.ai ? (
          <>
            {features.gemini && user && (
              <label>
                <input
                  type="checkbox"
                  checked={premium}
                  onChange={(e) => upgrade(e.target.checked)}
                />
                Prefer Gemini · free only
              </label>
            )}
            <p>
              Send this note and city to approved free providers for an editable
              suggestion.
            </p>
            <button
              className="quiet"
              disabled={busy || !draft.trim()}
              onClick={ask}
            >
              Suggest with AI
            </button>
          </>
        ) : (
          <small>Local planner active · cloud AI is disconnected.</small>
        )}
        {proposal && (
          <>
            <textarea
              aria-label="AI suggestion"
              value={proposal}
              maxLength={400}
              onChange={(e) => propose(e.target.value)}
            />
            <button onClick={() => apply(proposal)}>Apply suggestion</button>
          </>
        )}
        {err && <p role="alert">{err}</p>}
      </div>
    </>
  );
}
export function Planner({
  onBook,
  state,
  setState,
  user,
  open,
  go,
  features,
  lang,
  setLang,
}) {
  const { trip: t, id } = state,
    [day, index] = useState(state.day || 0),
    [map, setMap] = useState(!!state.map),
    [plans, store] = useState([]),
    [notice, say] = useState(""),
    [busy, wait] = useState(false);
  const account = user?.user.role === "traveler";
  const days = buildDays(t),
    active = days[day] || days[0],
    problem = validate(t);
  function patch(fields) {
    if (fields.city && fields.city !== t.city)
      fields = {
        ...fields,
        airport: "",
        onward: "",
        secondHotel: "",
        alerts: {},
        routes: {},
        edits: {},
        hotelPoint: null,
        hotel: "",
        ...fields,
      };
    if (
      Object.hasOwn(fields, "secondHotel") &&
      !Object.hasOwn(fields, "secondPoint")
    )
      fields.secondPoint = null;
    if (Object.hasOwn(fields, "hotel") && !Object.hasOwn(fields, "hotelPoint"))
      fields.hotelPoint = null;
    if (fields.checklist && !user)
      checks.forEach((_, i) =>
        localStorage.setItem(
          "lh-step" + i,
          JSON.stringify(fields.checklist.includes(i)),
        ),
      );
    setState((x) => ({ ...x, dirty: true, trip: { ...x.trip, ...fields } }));
    say("");
  }
  function load(v) {
    setState(v);
    index(0);
    say("");
  }
  async function manage(action) {
    if (!account) {
      if (user) return say("Use a traveler account to save a trip.");
      return open("Sign in");
    }
    wait(true);
    try {
      if (action === "save") {
        const result = await api("trips", { action, id, trip: t });
        setState((prev) => ({ ...prev, id: result, dirty: prev.trip !== t }));
        say("Trip saved to your account.");
      }
      if (action === "delete") {
        await api("trips", { action, id });
        load({ trip: defaults() });
      }
      store(await api("trips"));
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (account) manage("list");
    else store([]);
  }, [user?.user.id]);
  function field(k, label, type = "text", options) {
    const props = {
      value: t[k] ?? "",
      onChange: (e) => {
        const value = e.target.value;
        patch({
          [k]: value,
          ...(k === "city" ? { airport: "", hotel: "", edits: {} } : {}),
        });
        if (k === "start") index(0);
      },
    };
    return (
      <label>
        {label}
        {options ? (
          <select {...props}>
            {options.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ) : (
          <input type={type} maxLength={100} {...props} />
        )}
      </label>
    );
  }
  if (map && !problem)
    return (
      <div className="workspace mapPage">
        {notice && <p role="status">{notice}</p>}
        <DayMap
          key={active.date}
          day={active}
          t={
            active.city === t.city
              ? t
              : {
                  ...t,
                  city: active.city,
                  onward: "",
                  hotel: t.secondHotel || "",
                  hotelPoint: t.secondPoint ?? null,
                }
          }
          {...{
            days,
            index,
            patch: (fields) => {
              if (active.city === t.city || !Object.hasOwn(fields, "hotel"))
                return patch(fields);
              const { hotel, hotelPoint, ...rest } = fields;
              patch({
                ...rest,
                secondHotel: hotel,
                secondPoint: hotelPoint ?? null,
              });
            },
            user,
            open,
            features,
            manage,
            busy,
            setMap,
          }}
        />
      </div>
    );
  return (
    <div className="workspace">
      <div className="pageTitle">
        <div>
          <button className="link" onClick={() => open("Arrival checklist")}>
            Arrival checklist
          </button>
          <small>MY TRIP · {t.city.toUpperCase()}</small>
          <h1>
            {days.length ? (
              <>
                {days.length} {days.length === 1 ? "day in" : "days in"}{" "}
                {t.city}
                {t.onward ? " → " + t.onward : ""}
              </>
            ) : (
              "Plan your trip"
            )}
          </h1>
        </div>
        <div className="chips">
          {!problem && (
            <button
              className="quiet"
              onClick={() =>
                onBook(
                  active?.city && active.city !== t.city
                    ? {
                        ...t,
                        city: active.city,
                        hotel: t.secondHotel || "",
                        start: active.date,
                      }
                    : t,
                )
              }
            >
              Find hotels
            </button>
          )}
          {!problem && <RouteTabs map={map} setMap={setMap} />}
          <button
            disabled={!!problem}
            className="quiet"
            onClick={() => {
              if (
                confirm(
                  "Save the itinerary, hotel and airport on this device until you remove them in the menu?",
                )
              ) {
                saveOffline(t);
                say("Saved on this device. Open Menu → Offline trip.");
              }
            }}
          >
            Save offline
          </button>
          <button
            className="quiet"
            disabled={!!problem}
            onClick={() => download(t)}
          >
            <DownloadSimple />
            Calendar
          </button>
          <button
            className="primary"
            disabled={busy || !!problem}
            onClick={() => manage("save")}
          >
            <FloppyDisk />
            {id ? "Save changes" : "Save trip"}
          </button>
        </div>
      </div>
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      <div className="split journey">
        <aside>
          <section className="panel">
            <div className="row">
              <h2>Travel details</h2>
              <small>{state.dirty ? "Unsaved" : id ? "Saved" : "Draft"}</small>
            </div>
            {plans.length > 0 && (
              <label>
                Saved journeys
                <select
                  value={id || ""}
                  onChange={(e) => {
                    if (state.dirty && !confirm("Discard unsaved changes?"))
                      return;
                    load(
                      plans.find((v) => v.id === e.target.value) || {
                        trip: defaults(),
                      },
                    );
                  }}
                >
                  <option value="">New trip</option>
                  {plans.map((v) => (
                    <option value={v.id} key={v.id}>
                      {v.trip.city} · {v.trip.start} {v.trip.hotel}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <Import patch={patch} />
            {field("city", "City", "", Object.keys(cities))}
            <small>
              {(info[t.city] || asiaCities[t.city])?.zh} ·{" "}
              {(info[t.city] || asiaCities[t.city])?.region}
            </small>
            {!hasHighlights(t.city) && (
              <p>
                Starter schedule with general categories. Check local places and
                travel times before leaving.
              </p>
            )}
            <div className="two">
              {field("start", "Arrival", "date")}
              {field("arrival", "Local time", "time")}
              {field("end", "Departure", "date")}
              {field("departure", "Local time", "time")}
            </div>
            {field("airport", "Airport or station")}
            {field("hotel", "Hotel or address")}
            <label>
              Next city · Day 2
              <select
                value={t.onward || ""}
                onChange={(e) => {
                  if (
                    confirm(
                      "Change onward city and reset later map stops and hotel?",
                    )
                  )
                    patch({
                      onward: e.target.value,
                      secondHotel: "",
                      readyAt: "17:00",
                      routes: t.routes?.[t.start]
                        ? { [t.start]: t.routes[t.start] }
                        : {},
                      edits: Object.fromEntries(
                        Object.entries(t.edits).filter(([k]) =>
                          k.startsWith(t.start),
                        ),
                      ),
                    });
                }}
              >
                <option value="">Stay in {t.city}</option>
                {Object.keys(cities)
                  .filter(
                    (c) =>
                      c !== t.city &&
                      getCountryForCity(c) === getCountryForCity(t.city),
                  )
                  .map((c) => (
                    <option key={c}>{c}</option>
                  ))}
              </select>
            </label>
            {t.onward && (
              <>
                {field("secondHotel", "Next hotel")}
                {field("readyAt", "Arrival at next hotel", "time")}
              </>
            )}
            {field("transfer", "Transfer", "", transfers)}
            <div className="two">
              {field("pace", "Pace", "", ["Gentle", "Balanced", "Full"])}
              {field("back", "Back by", "time")}
            </div>
            <p>What do you enjoy?</p>
            <div className="chips">
              {["Culture", "Food", "Shopping", "Nature", "Nightlife"].map(
                (v) => (
                  <button
                    key={v}
                    aria-pressed={t.interests.includes(v)}
                    onClick={() =>
                      patch({
                        interests: t.interests.includes(v)
                          ? t.interests.filter((s) => s !== v)
                          : [...t.interests, v],
                      })
                    }
                  >
                    {v}
                  </button>
                ),
              )}
            </div>
            {id && (
              <button
                className="danger"
                onClick={() => {
                  if (confirm("Delete this saved journey?")) manage("delete");
                }}
              >
                <Trash />
                Delete trip
              </button>
            )}
          </section>
          <Essentials {...{ t, patch, go }} />
        </aside>
        <div>
          <section className="panel">
            {problem ? (
              <p role="alert">{problem}</p>
            ) : (
              <>
                <Tools place={active.city || t.city} />
                <Pack city={t.city} days={days} lang={lang} />
                <div className="days">
                  {days.map((d, i) => (
                    <button
                      key={d.date}
                      aria-pressed={d === active}
                      onClick={() => index(i)}
                    >
                      <small>Day {i + 1}</small>
                      {fmt(d.date)}
                    </button>
                  ))}
                </div>
                <Timeline
                  key={(id || "new") + t.city + active.date}
                  day={active}
                  {...{ t, patch, lang, setLang, user, features, open }}
                />
              </>
            )}
          </section>
          <section className="panel">
            <h2>
              <CalendarBlank />
              Reminders
            </h2>
            <p>
              Use Calendar above to download the itinerary and reminders. Import
              the file into your calendar for alerts. Each stop defaults to 15
              minutes. Change it under Alert and export again.
            </p>
            {t.reminders.map((r, i) => (
              <div className="row" key={i}>
                {r.date} · {r.time} · {r.label}
                <button
                  aria-label="Remove reminder"
                  onClick={() =>
                    patch({ reminders: t.reminders.filter((_, n) => n !== i) })
                  }
                >
                  <Trash />
                </button>
              </div>
            ))}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const r = Object.fromEntries(new FormData(e.target));
                if (r.label.trim()) {
                  patch({ reminders: [...t.reminders, r] });
                  e.target.reset();
                }
              }}
            >
              <label>
                Remind me to
                <input
                  required
                  name="label"
                  maxLength={120}
                  placeholder="Check visa requirements"
                />
              </label>
              <div className="two">
                <label>
                  Date
                  <input
                    key={active?.date}
                    name="date"
                    type="date"
                    required
                    defaultValue={active?.date || today()}
                  />
                </label>
                <label>
                  Time
                  <input
                    type="time"
                    name="time"
                    required
                    defaultValue="09:00"
                  />
                </label>
              </div>
              <button className="quiet">
                <Plus />
                Add reminder
              </button>
            </form>
          </section>
          <section className="panel">
            <h3>Before you rely on this plan</h3>
            <p>
              Times and suggestions are estimates. Check routes, opening hours,
              visas and bookings with the operator or authority. We assume one
              arrival and departure point. Keep the address handy for a local
              map app.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
