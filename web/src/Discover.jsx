import {
  collection,
  localHour,
  searchUrl,
} from "../../modules/journey/local.mjs";
import { RegionalSights } from "./Regions";
import { speak as speakPhrase } from "./speech";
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

import { directions } from "../../modules/journey/atlas.mjs";
import {
  asiaCities,
  asiaGuides,
  isAsiaCity,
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
  topic: category,
  selectIdea,
  stories,
  offers,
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
  const hour = localHour(city);
  const [expanded, expand] = useState(false),
    [inline, toggle] = useState(false);
  const menu = collection(city);

  const fallback =
    category !== "All" &&
    category !== "Community" &&
    !menu.some((p) => p.category === category);

  const deals = offers
    .filter(
      (o) =>
        category === "All" ||
        {
          breakfast: "Food",
          restaurant: "Food",
          bar: "Food",
          hotel: "Stays",
          attraction: "Sights",
        }[o.category] === category,
    )
    .sort((a, b) =>
      hour < 11
        ? Number(b.category === "breakfast") -
          Number(a.category === "breakfast")
        : 0,
    );
  const places = [
    ...stories.map((p) => ({
      ...p,
      category: "Community",
      externalUrl: p.url,
      name: p.name || p.handle,
    })),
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
    ...menu,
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
              <h2>Near you </h2>
              <button
                onClick={() => (mode === "Map" ? map() : toggle(!inline))}
              >
                Map <ArrowUpRight />
              </button>
            </div>
            <Filters
              value={category}
              change={(v) => {
                selectIdea(v, v);
                pick(-1);
              }}
            />
            {deals.length > 0 && (
              <div className="freshDeals">
                {deals.map((o) => (
                  <button
                    key={o.id}
                    disabled={!o.available}
                    onClick={() => open("Reserve", o)}
                  >
                    <small>
                      {o.category === "breakfast"
                        ? "Breakfast offer"
                        : "Local offer"}{" "}
                      · {o.venue}
                    </small>
                    <b>{o.versions[0].title}</b> {o.versions[0].price}
                  </button>
                ))}
              </div>
            )}
            {(!places.length || fallback) && (
              <a
                className="findNearby"
                href={searchUrl(city, category)}
                target="_blank"
                rel="noreferrer"
              >
                Search for {category.toLowerCase()} in {city} ↗
              </a>
            )}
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
                  {
                    name,
                    index,
                    photo,
                    href,
                    price,
                    listing,
                    id,
                    externalUrl,
                    category: kind,
                    handle,
                    sponsored,
                    text,
                  },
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
                      <img
                        loading="lazy"
                        src={photo}
                        alt=""
                        referrerPolicy="no-referrer"
                        onError={(e) => (e.currentTarget.hidden = true)}
                      />
                    ) : index != null ? (
                      <Scene index={index} />
                    ) : (
                      <span className="placeType">{kind}</span>
                    )}
                    {!href && (
                      <small className="intentTag">
                        {sponsored
                          ? "Sponsored"
                          : handle
                            ? "@" + handle
                            : listing && !id?.startsWith("guide-")
                              ? "Local business"
                              : kind === "Food"
                                ? "Find this dish"
                                : kind}
                      </small>
                    )}
                    {href && <small className="jgSample">Sample</small>}
                    <b>
                      {name}
                      {text?.includes("09:00") && (
                        <span>Sat–Sun · 09:00–18:00</span>
                      )}
                      {href && <span> ¥{price}</span>}
                    </b>
                  </a>
                ),
              )}
            </div>
            <div className="regionalLinks">
              <RegionalSights city={city} visit={visit} />
              <details className="photoNotes">
                <summary>Photo credits</summary>
                {menu
                  .filter((p) => p.credit)
                  .map((v) => (
                    <div key={v.name} translate="no">
                      <a href={v.credit} target="_blank" rel="noreferrer">
                        {v.name} · {v.author}
                      </a>{" "}
                      ·{" "}
                      <a
                        href={v.terms || v.credit}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {v.license}
                      </a>
                    </div>
                  ))}
              </details>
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
