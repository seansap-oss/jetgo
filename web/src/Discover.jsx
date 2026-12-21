import { labelFor } from "./hybrid";
import { Filters, Expand } from "./Campaigns";
import { Atlas } from "./Atlas";
import { places as pins } from "../../modules/journey/atlas.mjs";
import React, { useState } from "react";
import {
  SlidersHorizontal,
  AirplaneLanding,
  ArrowUpRight,
} from "@phosphor-icons/react";
import { Scene, Panel } from "./Hero";
import { cities } from "../../modules/journey/plan.mjs";
import { directions } from "../../modules/journey/atlas.mjs";
import { CitySearch } from "./Directory";
const sections = [
  "Nearby places",
  "Arrival guide",
  "Community",
  "Local offers",
  "Travel alerts",
  "Local businesses",
];
const defaults = { order: sections, hidden: [], mode: "Grid" };
export function Discover({
  visit,
  langs,
  campaigns = [],
  city,
  chooseArea,
  open,
  full,
  change,
  map,
  profiles,
  user,
}) {
  const [layout, set] = useState(
      () => JSON.parse(localStorage.getItem("jg-layout") || "null") || defaults,
    ),
    [edit, show] = useState(null);
  const [selected, pick] = useState(-1);
  const names =
    city === "Beijing"
      ? ["Summer Palace", "Beihai Park", "Temple of Heaven"]
      : cities[city] || [];
  const [category, filter] = useState("All"),
    [expanded, expand] = useState(false),
    [inline, toggle] = useState(false);
  const places = [
    ...campaigns,
    ...profiles
      .filter((p) => p.photo || p.gallery?.length)
      .map((p) => ({
        name: p.name,
        category:
          {
            cafe: "Food",
            food: "Food",
            street: "Food",
            hotel: "Stays",
            hostel: "Stays",
            park: "Parks",
            guide: "Tours",
          }[p.type] || "Sights",
        ...p,
        listing: true,
        photo: p.photo || p.gallery?.[0],
        point: p.point,
      })),
    ...names.map((name, i) => ({
      name,
      index: city === "Beijing" ? [1, 2, 11][i] : [9, 11, 10][i % 3],
    })),
  ].filter((p) => category === "All" || (p.category || "Sights") === category);
  const mode = full ? layout.mode : "Grid";
  return (
    <div className="jgHome">
      <div className="jgSearch">
        <CitySearch {...{ city, chooseArea, open }} />
        <button
          role="switch"
          aria-checked={full}
          aria-label="Full layout"
          onClick={() => change(!full)}
        >
          Simple <i /> Full
        </button>
      </div>
      {full && (
        <div className="jgLine">
          <h2>Explore {city}</h2>
          <button onClick={() => show(layout)}>
            <SlidersHorizontal />
            Layout
          </button>
        </div>
      )}
      {(full
        ? layout.order.filter((s) => !layout.hidden.includes(s))
        : sections.slice(0, 2)
      ).map((s) =>
        s === sections[0] ? (
          <section key={s}>
            <div className="jgLine">
              <h2>Near you</h2>
              <button
                onClick={() => (mode === "Map" ? map() : toggle(!inline))}
              >
                Map <ArrowUpRight />
              </button>
            </div>
            <Filters
              value={category}
              change={(v) => {
                filter(v);
                pick(-1);
              }}
            />
            {!places.length && <p>No matching listings in {city} yet.</p>}
            {(mode === "Map" || inline) && (
              <div className="jgInline">
                <Atlas
                  city={city}
                  rows={places.map((p, i) => ({
                    ...p,
                    name: labelFor(p, langs),
                    id: String(i),
                    point: p.point || pins[city]?.[p.name],
                  }))}
                  selected={selected}
                  onSelect={pick}
                />
                {places[selected] && (
                  <a
                    onClick={
                      places[selected].listing
                        ? (e) => {
                            e.preventDefault();
                            visit(places[selected].id);
                          }
                        : undefined
                    }
                    href={
                      places[selected].href ||
                      directions(city, places[selected].name).AMap
                    }
                    target={places[selected].href ? "_self" : "_blank"}
                    rel="noreferrer"
                  >
                    {places[selected].name} ↗
                  </a>
                )}
              </div>
            )}
            <div className={"jgPlaces " + (expanded ? "jgExpanded" : mode)}>
              {places.map(
                ({ name, index, photo, href, price, listing, id }, i) => (
                  <a
                    key={i}
                    onClick={
                      listing
                        ? (e) => {
                            e.preventDefault();
                            visit(id);
                          }
                        : undefined
                    }
                    href={
                      listing
                        ? "#businesses"
                        : href || directions(city, name).AMap
                    }
                    target={href ? "_self" : "_blank"}
                    rel="noreferrer"
                  >
                    {photo ? (
                      <img src={photo} alt="" referrerPolicy="no-referrer" />
                    ) : (
                      <Scene index={index ?? 11} />
                    )}
                    {href && <small className="jgSample">Sample</small>}
                    <b>
                      {name}
                      {href && <span> ¥{price}</span>}
                    </b>
                  </a>
                ),
              )}
            </div>
            {places.length > 1 && (
              <Expand expanded={expanded} change={expand} />
            )}
            <button className="jgShortcut" onClick={map}>
              Business map ↗
            </button>
          </section>
        ) : s === sections[1] ? (
          <Arrival
            key={city + (user?.user.id || "guest")}
            city={city}
            open={open}
            owner={user?.user.id || "guest"}
          />
        ) : (
          <button
            className="jgShortcut"
            key={s}
            onClick={() =>
              open(
                {
                  "Local offers": "Offers",
                  "Travel alerts": "Offer alerts",
                  "Local businesses": "Businesses",
                }[s] || s,
              )
            }
          >
            {s} ↗
          </button>
        ),
      )}
      {edit && (
        <Panel title="Customize layout" close={() => show(null)}>
          <div className="jgLine">
            {["Grid", "List", "Map"].map((m) => (
              <button
                key={m}
                className={edit.mode === m ? "primary" : "plain"}
                onClick={() => show({ ...edit, mode: m })}
              >
                {m}
              </button>
            ))}
          </div>
          {edit.order.map((s, i) => (
            <div className="jgLine" key={s}>
              <label>
                <input
                  type="checkbox"
                  checked={!edit.hidden.includes(s)}
                  onChange={(e) =>
                    show({
                      ...edit,
                      hidden: e.target.checked
                        ? edit.hidden.filter((k) => k !== s)
                        : [...edit.hidden, s],
                    })
                  }
                />{" "}
                {s}
              </label>
              <button
                aria-label={"Move up " + s}
                disabled={!i}
                onClick={() => {
                  const order = [...edit.order];
                  order.splice(i, 1);
                  order.splice(i - 1, 0, s);
                  show({ ...edit, order });
                }}
              >
                ↑
              </button>
            </div>
          ))}
          <div className="jgLine">
            <button onClick={() => show(defaults)}>Reset</button>
            <button
              className="primary"
              onClick={() => {
                localStorage.setItem("jg-layout", JSON.stringify(edit));
                set(edit);
                show(null);
              }}
            >
              Save layout
            </button>
          </div>
        </Panel>
      )}
    </div>
  );
}

function Arrival({ city, open, owner }) {
  const key = "arrival-v1-" + owner + "-" + city;
  const [items, set] = useState(
      () =>
        JSON.parse(localStorage.getItem(key) || "null") ||
        [
          "Landed",
          "Immigration",
          "Collect luggage",
          "Get connected",
          "Set up payments",
          "Reach your hotel",
        ].map((name) => ({ name, done: false })),
    ),
    [expanded, show] = useState(false),
    [note, say] = useState("");
  function update(rows) {
    localStorage.setItem(key, JSON.stringify(rows));
    set(rows);
  }
  const count = items.filter((i) => i.done).length;
  return (
    <section>
      <button
        className="jgArrival"
        aria-expanded={expanded}
        onClick={() => show(!expanded)}
      >
        <AirplaneLanding />
        <span>
          Arrival guide
          <small>
            {count
              ? count + " of " + items.length + " complete"
              : "Airport to " + city + ", transport, SIM and money"}
          </small>
        </span>
        {expanded ? "−" : "+"}
      </button>
      {expanded && (
        <div className="jgSteps">
          <progress value={count} max={items.length} />
          {items.map((item, i) => (
            <div
              className="jgLine"
              key={i}
              style={{ marginLeft: item.child ? 22 : 0 }}
            >
              <label>
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() =>
                    update(
                      items.map((v, n) =>
                        i === n ? { ...v, done: !v.done } : v,
                      ),
                    )
                  }
                />{" "}
                {item.child ? "↳ " : ""}
                {item.name}
              </label>
              <button
                aria-label={"Add substep after " + item.name}
                onClick={() => {
                  const name = prompt("Add a substep")?.trim();
                  if (name)
                    update([
                      ...items.slice(0, i + 1),
                      { name: name.slice(0, 120), child: true, done: false },
                      ...items.slice(i + 1),
                    ]);
                }}
              >
                ＋
              </button>
              {item.child && (
                <button onClick={() => update(items.filter((_, n) => i !== n))}>
                  Remove
                </button>
              )}
            </div>
          ))}
          <small>Saved on this device</small>
          <div className="jgLine">
            <button onClick={() => open("China")}>
              Airport & border guides
            </button>
            <button
              onClick={async () => {
                const text = [
                  city,
                  ...items.map(
                    (v) =>
                      (v.child ? "  ↳ " : "") + (v.done ? "✓ " : "○ ") + v.name,
                  ),
                ].join("\n");
                try {
                  if (navigator.share) await navigator.share({ text });
                  else {
                    await navigator.clipboard.writeText(text);
                    say("Checklist copied");
                  }
                } catch {
                  say("Sharing cancelled");
                }
              }}
            >
              Share checklist
            </button>
          </div>
          {note}
        </div>
      )}
    </section>
  );
}
