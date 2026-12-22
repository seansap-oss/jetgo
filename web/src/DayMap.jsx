import { isAsiaCity, googleMapsUrl } from "../../modules/journey/asia.mjs";
import React, { useState } from "react";
import {
  MapTrifold,
  Rows,
  ArrowUp,
  ArrowDown,
  Trash,
  ArrowUUpLeft,
  Plus,
  NavigationArrow,
  PencilSimple,
  Check,
  FloppyDisk,
} from "@phosphor-icons/react";
import { Atlas, Directions } from "./Atlas";
import { api } from "./shared";
import {
  known,
  customStops,
  orderStops,
  legs,
  modes,
  directions,
} from "../../modules/journey/atlas.mjs";
import { clock, fmt, buildDays } from "../../modules/journey/plan.mjs";
import { demo, guides } from "./samples";

export function RouteTabs({ map, setMap }) {
  return (
    <div className="switchViews">
      <button aria-pressed={!map} onClick={() => setMap(false)}>
        <Rows /> Timeline
      </button>
      <button aria-pressed={map} onClick={() => setMap(true)}>
        <MapTrifold /> Map
      </button>
    </div>
  );
}
export function saveOffline(t) {
  localStorage.setItem(
    "jetgo-travel-card",
    JSON.stringify({
      city: t.city,
      hotel: t.hotel,
      airport: t.airport,
      days: buildDays(t).map(({ date, items }) => ({
        date,
        items: items.map(({ time, label }) => ({ time, label })),
      })),
    }),
  );
}
export function DayMap({
  t,
  days,
  day,
  index,
  patch,
  open,
  user,
  features,
  manage,
  busy,
  setMap,
}) {
  const [mode, setMode] = useState("metro"),
    [edit, setEdit] = useState(null),
    [active, select] = useState(1),
    [msg, say] = useState(""),
    [thinking, wait] = useState(false);
  const [live, result] = useState(null),
    [tools, expand] = useState(false);
  const stops = customStops(t, day),
    home = {
      name: t.hotel || "Your hotel",
      point: t.hotelPoint || known(t.city, t.hotel),
    };
  const rows = [
    home,
    ...stops,
    { ...home, name: "Back to " + (t.hotel || "hotel") },
  ];
  const times = legs(rows, mode),
    complete = times.slice(1).every((x) => x !== null);
  const total = times.reduce((a, b) => a + (b || 0), 0);
  const pos = Math.min(active, rows.length - 1),
    selected = rows[pos];
  const legKey = JSON.stringify([
    mode,
    pos,
    rows[pos - 1]?.point,
    selected.point,
  ]);
  const real = live?.legKey === legKey ? live : null;
  async function routeCheck() {
    if (!user) return open("Sign in");
    if (
      !confirm(
        "Share the two selected pins, city and travel mode with AMap to check this leg?",
      )
    )
      return;
    wait(true);
    say("");
    try {
      const data = await api("route", {
        start: rows[pos - 1].point,
        end: selected.point,
        mode,
        city: t.city,
        consent: true,
      });
      result({ ...data, legKey });
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  const choices = [...demo(t.city), ...guides(t.city)];
  const cutoff = Math.min(
    clock(t.back),
    day.date === t.end ? clock(t.departure) - 240 : 1440,
  );
  const start =
    day.date === t.start ? Math.max(540, clock(t.arrival) + 150) : 540;
  const over = start + total + stops.length * 60 > cutoff;
  function update(s, other = {}) {
    patch({ ...other, routes: { ...t.routes, [day.date]: s } });
    setEdit(null);
    say("");
  }
  function change(i, dir) {
    const copy = stops.slice();
    [copy[i], copy[i + dir]] = [copy[i + dir], copy[i]];
    update(copy);
    select(i + dir + 1);
  }
  function begin(i) {
    const origin = i === rows.length - 1 ? null : rows[i];
    setEdit({
      i,
      name: i === 0 ? t.hotel : origin?.name || "",
      point: origin?.point || null,
    });
    say("");
  }
  async function optimize() {
    if (!user) return open("Sign in");
    const text = JSON.stringify([t.city, ...stops.map((s, i) => [i, s.name])]);
    if (
      !confirm(
        "Send city and stop names to approved free AI services to suggest a new order? Your hotel and pin coordinates stay on this device.",
      )
    )
      return;
    wait(true);
    try {
      const a = JSON.parse(await api("order", { text, consent: true }));
      if (
        !Array.isArray(a) ||
        a.length !== stops.length ||
        new Set(a).size !== a.length ||
        a.some((i) => !Number.isInteger(i) || !stops[i])
      )
        throw Error("No valid order returned. Your stops are unchanged.");
      if (
        confirm("Apply this order?\n" + a.map((i) => stops[i].name).join(" → "))
      )
        update(a.map((i) => stops[i]));
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="dayView">
      <h1>{t.city}</h1>
      <div className="mapTools">
        <select
          aria-label="Day"
          value={day.date}
          onChange={(e) =>
            index(days.findIndex((d) => d.date === e.target.value))
          }
        >
          {days.map((d, i) => (
            <option value={d.date} key={d.date}>
              Day {i + 1} · {d.date.slice(5)}
            </option>
          ))}
        </select>
        <RouteTabs map setMap={setMap} />
      </div>
      <div className="routeLayout">
        <Atlas
          rows={
            edit
              ? [
                  ...rows.slice(0, -1),
                  ...(edit.point
                    ? [{ name: "Your pin", point: edit.point }]
                    : []),
                ]
              : rows
          }
          city={t.city}
          selected={edit?.point ? rows.length - 1 : pos}
          route={!edit}
          onSelect={(i) => {
            if (!edit) select(i);
          }}
          onPin={edit ? (p) => setEdit({ ...edit, point: p }) : null}
        />
        <section className="routeList">
          {edit ? (
            <form
              className="pinForm"
              onSubmit={(e) => {
                e.preventDefault();
                const name = edit.name.trim();
                if (!name) return;
                const row = { name, point: edit.point || known(t.city, name) };
                if (edit.i === 0) {
                  patch({ hotel: name, hotelPoint: row.point });
                  setEdit(null);
                } else {
                  const arr = [...stops];
                  arr[edit.i - 1] = row;
                  update(arr);
                  select(edit.i);
                }
              }}
            >
              <h2>
                {edit.i === 0 ? "Hotel or starting point" : "Plan a stop"}
              </h2>
              <label>
                Place or address
                <input
                  required
                  autoFocus
                  maxLength={120}
                  value={edit.name}
                  onChange={(e) =>
                    setEdit({ ...edit, name: e.target.value, point: null })
                  }
                />
              </label>
              <select
                aria-label="Use a suggestion"
                defaultValue=""
                onChange={(e) => {
                  const p = choices.find((x) => x.id === e.target.value);
                  if (p)
                    setEdit({ ...edit, name: p.name, point: p.point || null });
                }}
              >
                <option value="">Choose a place in {t.city}</option>
                {choices.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.sample ? " · sample" : ""}
                  </option>
                ))}
              </select>
              <small>
                {edit.point
                  ? "Pinned · " + edit.point.join(", ")
                  : "Tap the map to set a pin. You can also save just the name."}
              </small>
              <div className="line">
                <button type="button" onClick={() => setEdit(null)}>
                  Cancel
                </button>
                <button className="primary">
                  <Check />
                  Save stop
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="line">
                <h2>Day route</h2>
                <strong>
                  {complete ? "≈ " + total + " min in transit" : "Missing pins"}
                </strong>
              </div>
              <div className="transport">
                {Object.entries(modes).map(([v, name]) => (
                  <button
                    key={v}
                    aria-pressed={v === mode}
                    onClick={() => setMode(v)}
                  >
                    {name}
                    {complete
                      ? " · " + legs(rows, v).reduce((s, x) => s + x, 0) + "m"
                      : ""}
                  </button>
                ))}
              </div>
              {rows.map((r, i) => (
                <div key={i} className={"leg " + (pos === i ? "chosen" : "")}>
                  <button
                    className="legName"
                    onClick={() => {
                      select(i);
                      expand(pos !== i || !tools);
                    }}
                  >
                    <span>
                      {i === rows.length - 1 ? <ArrowUUpLeft /> : i + 1}
                    </span>
                    {i === rows.length - 1 ? "Back to hotel" : r.name}
                  </button>
                  <small>
                    {i === 0
                      ? ""
                      : times[i] === null
                        ? "Pin needed"
                        : "≈ " + times[i] + " min"}
                  </small>
                  {i < rows.length - 1 && (
                    <button
                      aria-label={"Edit " + r.name}
                      onClick={() => begin(i)}
                    >
                      <PencilSimple />
                    </button>
                  )}
                  {tools && pos === i && i > 0 && i < rows.length - 1 && (
                    <div className="legOps">
                      <button
                        disabled={i === 1}
                        onClick={() => change(i - 1, -1)}
                      >
                        <ArrowUp /> Earlier
                      </button>
                      <button
                        disabled={i === stops.length}
                        onClick={() => change(i - 1, 1)}
                      >
                        <ArrowDown /> Later
                      </button>
                      <button
                        onClick={() => {
                          update(stops.filter((_, k) => k !== i - 1));
                          select(1);
                        }}
                      >
                        <Trash /> Remove
                      </button>
                    </div>
                  )}
                </div>
              ))}
              <div className="mapActions">
                <button
                  className="plain"
                  disabled={stops.length >= 16}
                  onClick={() => begin(rows.length - 1)}
                >
                  <Plus />
                  Add stop
                </button>
                <a
                  className="primary"
                  target="_blank"
                  rel="noreferrer"
                  href={
                    isAsiaCity(t.city)
                      ? googleMapsUrl(
                          t.city,
                          selected.name.replace(/^Back to /, ""),
                        )
                      : real?.href ||
                        directions(
                          t.city,
                          selected.name.replace(/^Back to /, ""),
                          mode,
                        ).AMap
                  }
                  onClick={(e) => {
                    if ((pos === 0 || pos === rows.length - 1) && !t.hotel) {
                      e.preventDefault();
                      begin(0);
                    }
                  }}
                >
                  <NavigationArrow />
                  Go to{" "}
                  {pos === 1
                    ? "next stop"
                    : "stop " + (pos === rows.length - 1 ? 1 : pos + 1)}
                </a>
              </div>
              {!isAsiaCity(t.city) &&
                features.amap &&
                pos > 0 &&
                times[pos] > 0 &&
                (real ? (
                  <p>
                    AMap · {mode === "metro" ? "Transit" : modes[mode]} ·{" "}
                    {real.km} km · {real.minutes} min
                  </p>
                ) : (
                  <button disabled={thinking} onClick={routeCheck}>
                    Check this leg with AMap
                  </button>
                ))}
              <Directions
                city={t.city}
                name={selected.name.replace(/^Back to /, "")}
                mode={mode}
              />
              <small>
                Hotel loop · Tap a stop to edit the order or get directions.
                Dashes show straight connections. Times use rough distances and
                assumed speeds, including the return. Check actual routes in
                your map app. Airport transfers stay on Timeline.
              </small>
              {(over || day.warning) && (
                <p role="alert">
                  {day.warning ||
                    "Allowing an hour per stop, you may miss your return or departure."}
                </p>
              )}
              <div className="extras">
                {complete && stops.length > 1 && (
                  <button onClick={() => update(orderStops(rows).slice(1, -1))}>
                    Nearest first
                  </button>
                )}
                {features.ai && stops.length > 1 && (
                  <button disabled={thinking} onClick={optimize}>
                    {thinking ? "Thinking…" : "Suggest order with AI"}
                  </button>
                )}
                {t.city === "Shanghai" && (
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          "Use the sample Shanghai loop for this day and a sample hotel for this trip?",
                        )
                      ) {
                        update(
                          [
                            demo("Shanghai")[0],
                            ...guides("Shanghai").filter((x) =>
                              ["zoo", "park"].includes(x.type),
                            ),
                          ].map((x) => ({ name: x.name, point: x.point })),
                          {
                            hotel: "Garden Lane Stay (sample)",
                            hotelPoint: demo("Shanghai")[1].point,
                          },
                        );
                        select(1);
                      }
                    }}
                  >
                    Try sample loop
                  </button>
                )}
                <button disabled={busy} onClick={() => manage("save")}>
                  <FloppyDisk />
                  Save trip
                </button>
              </div>
            </>
          )}
          {msg && <p role="status">{msg}</p>}
        </section>
      </div>
    </div>
  );
}
