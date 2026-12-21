import { directions } from "../../modules/journey/atlas.mjs";
import React, { useState, useEffect } from "react";
import {
  ArrowUpRight,
  MapTrifold,
  Train,
  Translate,
  Compass,
  CheckCircle,
  Storefront,
} from "@phosphor-icons/react";
import { cities } from "../../modules/journey/plan.mjs";
import {
  cityOf,
  areaLabels,
  cityNames,
  info,
  regions,
  hasHighlights,
} from "../../modules/journey/china.mjs";
import {
  asiaCities,
  asiaCityNames,
  asiaCountryNames,
  asiaGuides,
} from "../../modules/journey/asia.mjs";
import { api } from "./shared";
import "./china.css";
const links = [
  [
    "Entry & visas",
    "https://en.nia.gov.cn/",
    "Check your passport and trip purpose before booking.",
  ],
  [
    "Arrival card",
    "https://s.nia.gov.cn/ArrivalCardFillingPC/",
    "Check whether you need the free official card.",
  ],
  [
    "Rail tickets",
    "https://www.12306.cn/en/index.html",
    "Check your station name, ticket and document details.",
  ],
  [
    "Pay in China",
    "https://english.www.gov.cn/news/202408/22/content_WS66c71b3ec6d0868f4e8ea2b1.html",
    "Compare mobile payments, cash and cards.",
  ],
  [
    "Travel essentials",
    "https://english.www.gov.cn/2025special/bizexpatsinchina2025/",
    "Find phone, hotel registration and transport guidance.",
  ],
  [
    "World Heritage",
    "https://whc.unesco.org/en/statesparties/cn",
    "Browse China’s cultural and natural sites.",
  ],
  [
    "Trip inspiration",
    "https://www.travelchina.org.cn/en/channel/get-inspired",
    "Explore regional ideas from Travel China.",
  ],
  [
    "Hotels & flights",
    "https://www.trip.com/",
    "Check current prices and policies with the booking site.",
  ],
];
export function DestinationPicker({ value, set }) {
  const [filter, search] = useState(""),
    [region, change] = useState(""),
    [country, setCountry] = useState("All");
  const q = filter.trim().toLowerCase().replaceAll("'", "").replaceAll("’", "");
  const asiaRows = asiaCityNames
    .map((k) => ({
      key: k,
      label: k + " · " + asiaCities[k].zh,
      region: asiaCities[k].region,
      country: asiaCities[k].country,
      photo: asiaCities[k].photo,
    }))
    .filter(
      (r) =>
        (country === "All" || country === r.country) &&
        !region &&
        (r.label + " " + r.region + " " + r.country)
          .toLowerCase()
          .replaceAll("’", "")
          .includes(q),
    );
  const chinaRows =
    country === "All" || country === "China"
      ? Object.entries(areaLabels)
          .map(([k, label]) => {
            const loc = info[cityOf(k)];
            return {
              key: k,
              label,
              region: loc?.region || "China",
              country: "China",
              photo: null,
            };
          })
          .filter(
            (r) =>
              (!region || r.region === region) &&
              (r.label + " " + r.region + " china")
                .toLowerCase()
                .replaceAll("’", "")
                .includes(q),
          )
      : [];
  const rows = [...asiaRows, ...chinaRows];
  return (
    <div className="picker">
      <div className="countrybar" role="tablist" aria-label="Filter by country">
        {["All", "China", ...asiaCountryNames].map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={country === c}
            aria-pressed={country === c}
            onClick={() => {
              setCountry(c);
              if (c !== "China") change("");
            }}
          >
            {c}
          </button>
        ))}
      </div>
      {(country === "All" || country === "China") && (
        <label>
          China province or region
          <select value={region} onChange={(e) => change(e.target.value)}>
            <option value="">All 31 mainland regions</option>
            {regions.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
      )}
      {country !== "All" && country !== "China" && asiaGuides[country] && (
        <div className="asiaPickerBanner">
          <img src={asiaGuides[country].photo} alt={country} />
          <div>
            <strong>
              {country} · {asiaGuides[country].local}
            </strong>
            <small>{asiaGuides[country].tagline}</small>
          </div>
        </div>
      )}
      <label>
        Find a destination
        <input
          placeholder="Tokyo, Bangkok, Hanoi, Siem Reap, Chengdu…"
          value={filter}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      <div>
        {!rows.length && <p>No match. Try a country, city, or region.</p>}
        {rows.map((r) => (
          <button
            key={r.key}
            type="button"
            aria-pressed={r.key === value}
            onClick={() => set(r.key)}
          >
            {r.photo && (
              <img
                className="pickerThumb"
                src={r.photo}
                alt=""
                aria-hidden="true"
              />
            )}
            <span>{r.label}</span>
            <small>
              {r.country === "China" ? r.region : r.country + " · " + r.region}
            </small>
          </button>
        ))}
      </div>
    </div>
  );
}
export function ChinaGuide({ city, chooseArea, open, plan }) {
  const d = info[city] || info.Shanghai;
  const highlights = hasHighlights(city);
  return (
    <section className="nation">
      <div className="countrybar">
        <span>
          <Compass weight="duotone" /> Across China
        </span>
        {[
          "Shanghai",
          "Beijing",
          "Chengdu",
          "Xi’an",
          "Guangzhou",
          "Hangzhou",
          "Guilin",
        ].map((n) => (
          <button
            key={n}
            aria-pressed={n === city}
            onClick={() => chooseArea(n)}
          >
            {n}
          </button>
        ))}
        <button onClick={() => open("Location")}>
          All {cityNames.length} <ArrowUpRight />
        </button>
      </div>
      <div className="guide">
        <div>
          <small>
            {d.region.toUpperCase()} · {d.zh}
          </small>
          <h2>{city}</h2>
          <p>
            {highlights
              ? "Ideas for your first day"
              : "Ideas to look up locally"}{" "}
            · Check travel times and opening hours.
          </p>
          <div className="stops">
            {(cities[city] || []).slice(0, 3).map((name) => (
              <a
                target="_blank"
                rel="noreferrer"
                key={name}
                href={directions(city, name).AMap}
              >
                {name}
                <ArrowUpRight />
              </a>
            ))}
          </div>
          {d.region === "Tibet" && (
            <p>
              Check permit and travel requirements with an official source
              before arranging this trip.
            </p>
          )}
        </div>
        <aside>
          <button className="primary" onClick={plan}>
            <MapTrifold />
            Plan my trip
          </button>
          <button onClick={() => open("Translate")}>
            <Translate />
            Speak Mandarin
          </button>
        </aside>
      </div>
      <details>
        <summary>
          China travel desk · Entry, trains, hotels, payments and more
        </summary>
        <div className="sources">
          {links.map(([name, url, note]) => (
            <a target="_blank" rel="noreferrer" key={name} href={url}>
              <b>{name} ↗</b>
              <span>{note}</span>
            </a>
          ))}
        </div>
        <p>
          Confirm entry rules with the authority. Map and booking links open
          external services. Keep the Chinese place name for a local map app.
        </p>
      </details>
    </section>
  );
}
const empty = {
  name: "",
  contact: "",
  category: "Hotel",
  area: "Beijing",
  stage: "Lead",
  consent: "Unknown",
  notes: "",
};
const options = (values) => values.map((v) => <option key={v}>{v}</option>);
export function PartnerDesk() {
  const [model, show] = useState({ contacts: [], usage: [] }),
    [draft, edit] = useState(empty),
    [body, write] = useState(""),
    [reply, type] = useState(""),
    [status, say] = useState(""),
    [busy, wait] = useState(false),
    [filter, search] = useState(""),
    [result, output] = useState("");
  async function run(action, data = {}) {
    wait(true);
    say("");
    try {
      const r = await api("partners", { action, ...data });
      if (action === "draft") write(r);
      else if (action === "reply") output(r);
      else {
        show(r);
        if (action !== "list") {
          edit(empty);
          write("");
          say("Saved. No email sent.");
        }
      }
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    run("list");
  }, []);
  const current = model.contacts.find((x) => x.id === draft.id);
  const allowed =
    current &&
    current === draft &&
    current.consent === "Opted in" &&
    current.stage !== "Do not contact";
  const field = (key, name, opts) => (
    <label>
      {name}
      {opts ? (
        <select
          value={draft[key]}
          onChange={(e) => {
            edit({ ...draft, [key]: e.target.value });
            write("");
          }}
        >
          {options(opts)}
        </select>
      ) : (
        <input
          required={key !== "notes"}
          type={key === "contact" ? "email" : "text"}
          value={draft[key]}
          maxLength={key === "notes" ? 450 : 160}
          onChange={(e) => {
            edit({ ...draft, [key]: e.target.value });
            write("");
          }}
        />
      )}
    </label>
  );
  return (
    <section className="partnerDesk">
      <h3>Partner desk</h3>
      <p>
        Hotels, agencies and local businesses · {model.contacts.length} records
      </p>
      <input
        aria-label="Find partners"
        placeholder="Search city, category or name"
        value={filter}
        onChange={(e) => search(e.target.value)}
      />
      <div className="partnerList">
        {model.contacts
          .filter((p) =>
            Object.values(p)
              .join(" ")
              .toLowerCase()
              .includes(filter.toLowerCase()),
          )
          .map((p) => (
            <button
              disabled={busy}
              key={p.id}
              onClick={() => {
                edit(p);
                write("");
                say("");
              }}
            >
              {p.name} · {p.area} · {p.stage}
            </button>
          ))}
      </div>
      <button
        className="link"
        onClick={() => {
          edit(empty);
          write("");
        }}
      >
        + New partner
      </button>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run("save", draft);
        }}
      >
        {field("name", "Business name")}
        {field("contact", "Business email")}
        {field("category", "Category", [
          "Hotel",
          "Agency",
          "Hostel",
          "SIM",
          "Entertainment",
          "Guide",
          "Wellness",
          "Café",
          "Restaurant",
          "Shopping",
          "Transport",
          "Attraction",
          "Other",
        ])}
        <label>
          Location
          <select
            value={draft.area}
            onChange={(e) => {
              edit({ ...draft, area: e.target.value });
              write("");
            }}
          >
            {Object.entries(areaLabels).map(([k, v]) => (
              <option value={k} key={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        {field("stage", "Status", [
          "Lead",
          "Contacted",
          "Replied",
          "Agreed",
          "Do not contact",
        ])}
        {field("consent", "Email permission", [
          "Unknown",
          "Opted in",
          "Opted out",
        ])}
        {field("notes", "Offer brief · exclude personal details")}
        <button className="primary" disabled={busy}>
          Save record
        </button>
      </form>
      {status && <p role="alert">{status}</p>}
      {allowed ? (
        <>
          <button
            className="plain"
            disabled={busy}
            onClick={() => run("draft", { id: current.id, consent: true })}
          >
            Draft Chinese email with Groq
          </button>
          <small>
            Sends business name, category, city and brief. Review the sender,
            contact details and terms yourself.
          </small>
          <textarea
            placeholder="Edit or write a Chinese invitation"
            value={body}
            onChange={(e) => write(e.target.value)}
          />
          {body.trim() && (
            <a
              href={
                "mailto:" +
                current.contact +
                "?subject=" +
                encodeURIComponent("广告 | jetgo 旅游合作邀请") +
                "&body=" +
                encodeURIComponent(
                  body + "\n\njetgo · 如需退订，请回复“退订”。",
                )
              }
            >
              Review in email app ↗
            </a>
          )}
        </>
      ) : (
        <small>
          Select a saved, opted-in contact to prepare email. Opt-outs are
          locked.
        </small>
      )}
      <details>
        <summary>Translate & classify a reply</summary>
        <textarea
          maxLength={600}
          value={reply}
          placeholder="Paste a reply without private details"
          onChange={(e) => type(e.target.value)}
        />
        <button
          className="plain"
          disabled={busy || !reply.trim()}
          onClick={() => run("reply", { text: reply, consent: true })}
        >
          Review with Groq
        </button>
        <p>{result}</p>
      </details>
      <details>
        <summary>Accounts & plans</summary>
        {[
          "tier",
          ...(allowed && current.stage === "Agreed" ? ["merchant"] : []),
        ].map((action) => (
          <form
            key={action}
            onSubmit={(e) => {
              e.preventDefault();
              if (confirm("Apply this role or tier to the named test account?"))
                run(action, {
                  ...Object.fromEntries(new FormData(e.target)),
                  id: draft.id,
                });
            }}
          >
            <label>
              {action === "tier"
                ? "Traveler tier"
                : "Convert a dedicated traveler login to merchant"}
              <input name="handle" required placeholder="Existing username" />
            </label>
            <select name="tier">
              {options(
                action === "tier"
                  ? ["free", "plus", "premium", "custom"]
                  : ["free", "basic", "plus", "premium", "custom"],
              )}
            </select>
            <button disabled={busy} className="plain">
              Assign {action}
            </button>
          </form>
        ))}
      </details>
      <details>
        <summary>AI usage · last 24 hours</summary>
        <p>
          Rolling limits · 80 Groq and 20 Gemini calls. Per account 15 and 5.
          Both pause at quota. Amounts use published text token rates. No
          payment is collected.
        </p>
        {model.usage.map((r) => (
          <p key={r.provider + r.status}>
            {r.provider} · {r.status} · {r.calls} calls · cost $
            {(r.cost / 1e9).toFixed(6)} · quote ${(r.price / 1e9).toFixed(6)}
          </p>
        ))}
      </details>
    </section>
  );
}
