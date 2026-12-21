import { Contact } from "./Stay";
import { labelFor } from "./hybrid";
import React, { useEffect, useState, useRef } from "react";
import {
  MapTrifold,
  SquaresFour,
  Rows,
  Heart,
  MagnifyingGlass,
  FadersHorizontal,
  Storefront,
  ArrowLeft,
  MapPin,
  Plus,
  Copy,
  Ticket,
  Bed,
  ForkKnife,
  ShoppingBag,
  Compass,
  Globe,
  InstagramLogo,
  TiktokLogo,
} from "@phosphor-icons/react";
import { Atlas, Directions } from "./Atlas";
import {
  businessTypes,
  networks,
  customStops,
  directions,
} from "../../modules/journey/atlas.mjs";
import { info, cityNames } from "../../modules/journey/china.mjs";
import {
  asiaCities,
  asiaCityNames,
} from "../../modules/journey/asia.mjs";
import { defaults, buildDays } from "../../modules/journey/plan.mjs";
import { demo, guides } from "./samples";
import { api } from "./shared";

const groups = [
  ["All", Compass, []],
  ["Stays", Bed, ["hotel", "hostel", "bnb"]],
  ["Food & Drinks", ForkKnife, ["cafe", "food", "street", "bar"]],
  ["Attractions", Ticket, ["sight", "park", "zoo", "guide", "cinema", "game"]],
  ["Shops", ShoppingBag, ["shop", "fashion"]],
  ["Services", Storefront, ["spa", "transport", "other"]],
];
const norm = (s) => s.trim().toLowerCase().replace(/[’']/g, "");
export function CitySearch({ city, chooseArea, open }) {
  const [query, set] = useState(""),
    [show, flip] = useState(false);
  const allCities = [
    ...asiaCityNames.map((c) => ({
      name: c,
      zh: asiaCities[c].zh,
      region: asiaCities[c].region,
      country: asiaCities[c].country,
      photo: asiaCities[c].photo,
    })),
    ...cityNames.map((c) => ({
      name: c,
      zh: info[c].zh,
      region: info[c].region,
      country: "China",
      photo: null,
    })),
  ];
  const currentLocal = info[city]?.zh || asiaCities[city]?.zh || "";
  const q = norm(query);
  const matches = (
    q
      ? allCities.filter((c) =>
          norm(c.name + " " + c.zh + " " + c.region + " " + c.country).includes(q),
        )
      : [
          ...allCities.filter((c) =>
            ["Shanghai", "Beijing", "Tokyo", "Bangkok", "Hanoi", "Siem Reap", "Luang Prabang"].includes(c.name),
          ),
        ]
  )
    .sort(
      (a, b) =>
        Number(!norm(a.name).startsWith(q)) - Number(!norm(b.name).startsWith(q)),
    )
    .slice(0, 10);
  function choose(c) {
    if (!c) return;
    chooseArea(c);
    set("");
    flip(false);
  }
  return (
    <form
      className="citySearch"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) flip(false);
      }}
      onSubmit={(e) => {
        e.preventDefault();
        if (query) choose(matches[0]?.name);
        else open("Location");
      }}
    >
      <MagnifyingGlass />
      <input
        aria-label="Search location"
        autoComplete="off"
        placeholder={city + (currentLocal ? " · " + currentLocal : "")}
        value={query}
        onFocus={() => flip(true)}
        onChange={(e) => {
          set(e.target.value);
          flip(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") flip(false);
        }}
      />
      <button
        type="button"
        aria-label="All cities and GPS"
        onClick={() => open("Location")}
      >
        <MapPin />
      </button>
      {show && (
        <div className="suggestions">
          {!matches.length && <p>Try a city, country, or region.</p>}
          {matches.map((c) => (
            <button key={c.name} type="button" onClick={() => choose(c.name)}>
              <span>
                {c.name} · {c.zh}
              </span>
              <small style={{ marginLeft: "auto", opacity: 0.65 }}>
                {c.country}
              </small>
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
export function Place({
  langs,
  onThread,
  p,
  onBack,
  save,
  saved,
  state,
  setState,
  go,
  user,
  open,
  offers,
}) {
  const [copy, say] = useState(""),
    [date, pick] = useState("");
  const pictures = [
    ...new Set([p.photo, ...(p.gallery || [])].filter(Boolean)),
  ];
  const [image, choose] = useState(0);
  const matching = state.trip.city === p.city;
  const t = matching
    ? state.trip
    : {
        ...defaults(),
        city: p.city,
        airport: p.city === "Shanghai" ? defaults().airport : "",
      };
  const days = buildDays(t);
  const day = days.find((x) => x.date === date) || days[0];
  function add() {
    if (!day) return say("Fix the dates in Trip first.");
    if (
      !matching &&
      (state.dirty || state.id) &&
      !confirm(
        "Start a new draft in " +
          p.city +
          "? Unsaved trip edits will be replaced.",
      )
    )
      return;
    const stops = customStops(t, day);
    if (stops.length >= 16) return say("Choose another day or remove a stop.");
    const name = p.name + (p.sample ? " (sample)" : "");
    const next = {
      ...t,
      routes: {
        ...t.routes,
        [day.date]: [...stops, { name, point: p.point || null }],
      },
    };
    setState({
      ...(matching ? state : {}),
      trip: next,
      map: true,
      day: days.indexOf(day),
      dirty: true,
    });
    go("Trip");
  }
  const coupon = offers.find((o) => o.id === p.offerId);
  return (
    <main className="placePage">
      <button onClick={onBack}>
        <ArrowLeft />
        Back to results
      </button>
      <div className="placeLayout">
        <div>
          {!!pictures.length && (
            <img
              className="cover"
              src={pictures[image] || pictures[0]}
              referrerPolicy="no-referrer"
              alt={p.name}
            />
          )}
          {pictures.length > 1 && (
            <div className="jgGallery">
              {pictures.map((url, i) => (
                <button
                  key={url}
                  aria-pressed={image === i}
                  onClick={() => choose(i)}
                >
                  <img
                    src={url}
                    referrerPolicy="no-referrer"
                    alt={"Photo " + (i + 1)}
                  />
                </button>
              ))}
            </div>
          )}
          {p.video && (
            <video controls playsInline preload="none" src={p.video} />
          )}
          {(p.point || (!pictures.length && !p.video)) && (
            <div className="jgInline">
              <Atlas
                city={p.city}
                rows={[{ ...p, name: labelFor(p, langs), label: true }]}
                selected={0}
              />
            </div>
          )}
        </div>
        <section>
          <div className="line">
            <h1>{labelFor(p, langs)}</h1>
            <button aria-label="Save place" aria-pressed={saved} onClick={save}>
              <Heart weight={saved ? "fill" : "regular"} />
            </button>
          </div>
          <b>
            {[p.zh, businessTypes[p.type], p.city].filter(Boolean).join(" · ")}
          </b>
          {p.hours && <strong className="hours">{p.hours}</strong>}
          {p.sample && (
            <small>Sample listing · illustrative location and prices</small>
          )}
          <p>{p.description}</p>
          {p.specialty && (
            <p>
              <b>Specialty</b> · {p.specialty}
            </p>
          )}
          {p.range && <p>{p.range}</p>}
          {days.length > 1 && (
            <label>
              Add to{" "}
              <select value={day.date} onChange={(e) => pick(e.target.value)}>
                {days.map((d, i) => (
                  <option value={d.date} key={d.date}>
                    Day {i + 1} · {d.date}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="placeActions">
            <button className="primary" onClick={add}>
              <Plus /> Add to trip
            </button>
            <Directions
              city={p.city}
              name={p.guide ? p.name : p.address + " " + p.name}
            />
          </div>
          {!p.sample && !p.guide && (
            <Contact {...{ p, user, open, onThread }} />
          )}
          {coupon && (
            <button className="coupon" onClick={() => open("Reserve", coupon)}>
              <Ticket />
              {coupon.discount}% off · {coupon.versions[0].title}
            </button>
          )}
          {p.id === "demo-3" && (
            <div className="coupon">
              <Ticket />
              10% off breakfast · Sample offer
            </div>
          )}
          <button
            className="addr"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  [info[p.city].zh, p.zh, p.address].filter(Boolean).join(" "),
                );
                say("Address copied.");
              } catch {
                say("Select the address to copy it.");
              }
            }}
          >
            <MapPin />
            {p.address}
            <Copy />
          </button>
          <small role="status">{copy}</small>
          <div className="socials">
            {Object.keys(networks)
              .filter((k) => p[k])
              .map((k) => (
                <a key={k} href={p[k]} target="_blank" rel="noreferrer">
                  {k === "Instagram" ? (
                    <InstagramLogo />
                  ) : k === "TikTok" ? (
                    <TiktokLogo />
                  ) : (
                    <Globe />
                  )}
                  {k}
                </a>
              ))}
          </div>
        </section>
      </div>
    </main>
  );
}
export function Directory(props) {
  const {
    city,
    open,
    chooseArea,
    view,
    setView,
    category,
    setCategory,
    saved,
    toggle,
    detail,
    inspect,
    user,
    profiles,
    loading,
  } = props;
  const [filter, flip] = useState(false),
    [type, kind] = useState(""),
    [query, find] = useState(""),
    [pins, limit] = useState(false),
    [samples, include] = useState(true),
    [selected, focus] = useState(null),
    [max, more] = useState(20);
  const group = groups[category];
  const listRef = useRef();
  const all = [...profiles, ...(samples ? demo(city) : []), ...guides(city)];
  const rows = all.filter(
    (p) =>
      (!category || group[2].includes(p.type)) &&
      (!type || type === p.type) &&
      (!pins || p.point) &&
      norm(
        [p.name, p.zh, p.address, p.description, businessTypes[p.type]].join(
          " ",
        ),
      ).includes(norm(query)),
  );
  const current = all.find((p) => p.id === detail);
  const sentinel = useRef(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) more((n) => n + 20);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [rows.length, max, detail, view]);
  const mark = (p) => {
    if (!saved.includes(p.id))
      localStorage.setItem(
        "place-" + p.id,
        JSON.stringify({ name: p.name, city: p.city }),
      );
    toggle(p.id);
  };
  useEffect(() => {
    focus(null);
    more(20);
  }, [category, query, type, city]);
  useEffect(() => {
    if (detail && current && !current.guide && !current.sample && user)
      api("profiles", { action: "view", id: detail }).catch(() => {});
  }, [detail]);
  if (current)
    return (
      <Place
        {...props}
        p={current}
        onBack={() => inspect(null)}
        saved={saved.includes(detail)}
        save={() => mark(current)}
      />
    );
  function pick(i) {
    more((n) => Math.max(n, i + 1));
    focus(rows[i]?.id);
    requestAnimationFrame(() =>
      listRef.current
        ?.querySelector('[data-n="' + i + '"]')
        ?.scrollIntoView({ block: "nearest", behavior: "smooth" }),
    );
  }
  return (
    <div className="directory">
      <div className="searchTools">
        <CitySearch {...{ city, chooseArea, open }} />
        <div className="groupPills">
          {groups.map(([n, Icon], i) => (
            <button
              key={n}
              aria-pressed={i === category}
              onClick={() => {
                setCategory(i);
                kind("");
              }}
            >
              <Icon />
              {n}
            </button>
          ))}
        </div>
        <button
          className="adjust"
          aria-expanded={filter}
          onClick={() => flip(!filter)}
        >
          <FadersHorizontal />
          Filter
        </button>
        <div className="switchViews">
          {[
            ["Grid", SquaresFour],
            ["List", Rows],
            ["Map", MapTrifold],
          ].map(([n, Icon]) => (
            <button
              aria-pressed={view === n}
              key={n}
              onClick={() => setView(n)}
            >
              <Icon />
              {n}
            </button>
          ))}
        </div>
      </div>
      {filter && (
        <section className="fineFilter">
          <input
            placeholder="Name or neighborhood"
            aria-label="Filter by name or neighborhood"
            value={query}
            onChange={(e) => find(e.target.value)}
          />
          <select
            aria-label="Subcategory"
            value={type}
            onChange={(e) => kind(e.target.value)}
          >
            <option value="">All subcategories</option>
            {Object.entries(businessTypes)
              .filter(([k]) => !category || group[2].includes(k))
              .map(([k, n]) => (
                <option value={k} key={k}>
                  {n}
                </option>
              ))}
          </select>
          <label>
            <input
              type="checkbox"
              checked={pins}
              onChange={(e) => limit(e.target.checked)}
            />{" "}
            Mapped only
          </label>
          <label>
            <input
              type="checkbox"
              checked={samples}
              onChange={(e) => include(e.target.checked)}
            />{" "}
            Show samples
          </label>
          <button
            onClick={() => {
              limit(false);
              kind("");
              find("");
              setCategory(0);
            }}
          >
            Clear filters
          </button>
        </section>
      )}
      <div className={"results " + view}>
        <section className="localList" ref={listRef}>
          <h1>
            {category === 1
              ? "Stay in "
              : category
                ? group[0] + " in "
                : "Explore "}
            {city}
          </h1>
          <p>
            {loading
              ? "Checking listings…"
              : rows.length +
                " results · " +
                rows.filter((p) => p.point).length +
                " mapped"}{" "}
            ·{" "}
            <button className="link" onClick={() => open("Business profile")}>
              List your business
            </button>
          </p>
          <div className="directoryRows">
            {rows.slice(0, max).map((p, i) => (
              <article
                key={p.id}
                data-n={i}
                className={selected === p.id ? "hit" : ""}
                onMouseEnter={() => focus(p.id)}
                onFocus={() => focus(p.id)}
              >
                <button className="resultLink" onClick={() => inspect(p.id)}>
                  {p.photo ? (
                    <img
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      src={p.photo}
                      alt=""
                    />
                  ) : (
                    <span className="tileIcon">
                      <MapPin />
                      {i + 1}
                    </span>
                  )}
                  <span className="resultText">
                    <strong>{p.name}</strong>
                    <span>
                      <MapPin />
                      {p.address}
                    </span>
                    <span>{p.description}</span>
                    <span className="tagrow">
                      {p.sample ? "Sample" : businessTypes[p.type]}
                      {p.price && (
                        <b>
                          ¥{p.price}{" "}
                          <small>
                            {["hotel", "bnb", "hostel"].includes(p.type)
                              ? "/ night"
                              : "from"}
                          </small>
                        </b>
                      )}
                    </span>
                  </span>
                </button>
                <button
                  className="like"
                  aria-label={"Save " + p.name}
                  aria-pressed={saved.includes(p.id)}
                  onClick={() => mark(p)}
                >
                  <Heart weight={saved.includes(p.id) ? "fill" : "regular"} />
                </button>
              </article>
            ))}
          </div>
          {rows.length > max && (
            <button ref={sentinel} onClick={() => more(max + 20)}>
              Show more
            </button>
          )}
          {!rows.length && !loading && (
            <p>
              No matching listings.{" "}
              <a
                href={
                  directions(
                    city,
                    type ? businessTypes[type] : category ? group[0] : "酒店",
                  ).AMap
                }
                target="_blank"
                rel="noreferrer"
              >
                Search AMap ↗
              </a>
            </p>
          )}
        </section>
        {view === "Map" && (
          <Atlas
            city={city}
            rows={rows.map((p) => ({ ...p, name: labelFor(p, props.langs) }))}
            selected={rows.findIndex((p) => p.id === selected)}
            onSelect={pick}
          />
        )}
      </div>
    </div>
  );
}
