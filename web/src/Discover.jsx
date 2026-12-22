import { labelFor } from "./hybrid";
import { Filters, Expand } from "./Campaigns";
import { AirportGuide } from "./Location";
import { Atlas } from "./Atlas";
import { places as pins } from "../../modules/journey/atlas.mjs";
import React, { useState } from "react";
import {
  SlidersHorizontal,
  AirplaneLanding,
  ArrowUpRight,
  SpeakerHigh,
  Translate,
} from "@phosphor-icons/react";
import { Scene, Panel } from "./Hero";
import { cities } from "../../modules/journey/plan.mjs";
import { directions } from "../../modules/journey/atlas.mjs";
import {
  asiaCities,
  asiaGuides,
  isAsiaCity,
  googleMapsUrl,
} from "../../modules/journey/asia.mjs";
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
  onAirport,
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
  const asiaCity = isAsiaCity(city) ? asiaCities[city] : null;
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
    ...(asiaCity
      ? asiaCity.highlights.map((h) => ({
          name: h.name,
          category: h.category,
          photo: asiaCity.photo,
          externalUrl: googleMapsUrl(city, h.name),
        }))
      : names.map((name, i) => ({
          name,
          index: city === "Beijing" ? [1, 2, 11][i] : [9, 11, 10][i % 3],
        }))),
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
                      places[selected].externalUrl ||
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
                (
                  { name, index, photo, href, price, listing, id, externalUrl },
                  i,
                ) => (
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
                        : href || externalUrl || directions(city, name).AMap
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
            onAirport={onAirport}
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

export function Arrival({ onAirport, city, open, owner, initial = false }) {
  const asiaCity = isAsiaCity(city) ? asiaCities[city] : null;
  const asiaGuide = asiaCity ? asiaGuides[asiaCity.country] : null;
  const key = "arrival-v1-" + owner + "-" + city;
  const defaultSteps = asiaGuide
    ? asiaGuide.arrival.map((s) => ({ name: s.name, tip: s.tip, done: false }))
    : [
        "Landed",
        "Immigration",
        "Collect luggage",
        "Get connected",
        "Set up payments",
        "Reach your hotel",
      ].map((name) => ({ name, done: false }));
  const [items, set] = useState(
      () => JSON.parse(localStorage.getItem(key) || "null") || defaultSteps,
    ),
    [expanded, show] = useState(initial),
    [showPhrases, togglePhrases] = useState(false),
    [note, say] = useState("");
  function update(rows) {
    localStorage.setItem(key, JSON.stringify(rows));
    set(rows);
  }
  function speakPhrase(text, lang) {
    try {
      if (!("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      u.rate = 0.85;
      window.speechSynthesis.speak(u);
    } catch {
      /* ignore speech synthesis errors */
    }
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
          Arrival guide{asiaCity && <> · {asiaCity.country}</>}
          <small>
            {count ? (
              count + " of " + items.length + " complete"
            ) : asiaCity ? (
              <>
                {asiaCity.airport} → {city} · <span>SIM, money & phrases</span>
              </>
            ) : (
              <>
                Airport to {city} · <span>Transport, SIM and money</span>
              </>
            )}
          </small>
        </span>
        {expanded ? "−" : "+"}
      </button>
      {expanded && (
        <div className="jgSteps">
          <button className="quiet" onClick={() => open("Arrival checklist")}>
            Arrival checklist
          </button>
          <AirportGuide city={city} onAirport={onAirport} />
          {asiaGuide && (
            <div className="asiaArrivalMeta">
              <img src={asiaGuide.photo} alt={asiaGuide.name} />
              <div>
                <strong>
                  {city} · {asiaCity.zh} ({asiaGuide.name})
                </strong>
                <small>
                  {asiaCity.airport} · {asiaGuide.currency}
                </small>
              </div>
            </div>
          )}
          <progress value={count} max={items.length} />
          {items.map((item, i) => (
            <div key={i} style={{ marginLeft: item.child ? 22 : 0 }}>
              <div className="jgLine">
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
                  <button
                    onClick={() => update(items.filter((_, n) => i !== n))}
                  >
                    Remove
                  </button>
                )}
              </div>
              {item.tip && <p className="asiaStepTip">{item.tip}</p>}
            </div>
          ))}
          {asiaGuide && (
            <div className="asiaPhraseWrap">
              <button
                type="button"
                className="asiaPhraseToggle"
                aria-expanded={showPhrases}
                onClick={() => togglePhrases(!showPhrases)}
              >
                <Translate />
                <span>
                  Essential {asiaGuide.language} phrases (
                  {asiaGuide.phrases.length})
                </span>
                {showPhrases ? "−" : "+"}
              </button>
              {showPhrases && (
                <div className="asiaPhraseList">
                  {asiaGuide.phrases.map((ph, idx) => (
                    <div className="asiaPhraseRow" key={idx}>
                      <div>
                        <small>{ph.situation}</small>
                        <strong lang={asiaGuide.langCode}>{ph.local}</strong>
                        <span translate="no">{ph.roman}</span>
                        <em>{ph.en}</em>
                      </div>
                      <button
                        type="button"
                        aria-label={"Speak " + ph.en}
                        onClick={() =>
                          speakPhrase(ph.local, asiaGuide.langCode)
                        }
                      >
                        <SpeakerHigh />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          <small>Saved on this device</small>
          <div className="jgLine">
            {asiaGuide ? (
              <>
                <a
                  href={asiaGuide.entryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="asiaGuideLink"
                >
                  {asiaGuide.entryLabel} ↗
                </a>
                <a
                  href={asiaGuide.railUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="asiaGuideLink"
                >
                  {asiaGuide.railLabel} ↗
                </a>
              </>
            ) : (
              <button onClick={() => open("China")}>
                Airport & border guides
              </button>
            )}
            <button
              onClick={async () => {
                const text = [
                  city + (asiaCity ? " (" + asiaCity.country + ")" : ""),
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
