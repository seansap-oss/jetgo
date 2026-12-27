import React from "react";
import { entry } from "../../modules/journey/landing.mjs";
import {
  sources,
  borders,
  airportUrl,
  airportLinks,
} from "../../modules/journey/gateways.mjs";
import { guides } from "./samples";
import { guideFor } from "../../modules/journey/markets.mjs";
import { areaOf } from "../../modules/journey/regions.mjs";
import "./regions.css";
const names = {
  CN: "China",
  HK: "Hong Kong",
  JP: "Japan",
  VN: "Vietnam",
  TH: "Thailand",
  LA: "Laos",
  KH: "Cambodia",
};
function Entry({ code }) {
  if (!entry[code]) return null;
  const [title, , arrival, visa] = entry[code];
  return (
    <div>
      <b>{names[code]}</b> <a href={visa}>Visa and entry rules</a> ·{" "}
      <a href={arrival}>{title}</a>
      {code === "KH" && (
        <div>
          <a href="https://www.embassyofcambodiadc.org/">
            Cambodian embassy · United States
          </a>
        </div>
      )}
    </div>
  );
}
export function Gateway({ port }) {
  const c = port.country;
  return (
    <details className="jgRegion" key={port.code}>
      <summary>
        <span translate="no">{port.code} · </span>
        <span>Airports and entry rules</span>
      </summary>
      <a href={airportUrl(port)}>
        {airportLinks[port.code]
          ? port.name
          : "Aviation or checkpoint authority"}
      </a>
      {airportLinks[port.code] &&
        airportUrl(port) !== sources[c][0] &&
        c !== "KH" && (
          <div>
            <a href={sources[c][0]}>Aviation or checkpoint authority</a>
          </div>
        )}
      <p>
        Airport listings include regional fields. Confirm passenger service,
        terminal and transport with your airline.
      </p>
      <strong>Planning information only</strong>
      <p>
        Rules can change. Confirm eligibility, passport validity, allowed stay,
        forms and checkpoint status with the authorities before booking and
        again before departure. An arrival card does not grant entry.
      </p>
      <Entry code={c} />
      {c === "JP" ? (
        <p>Japan has no land borders.</p>
      ) : (
        <>
          <h4>Land and rail crossings</h4>
          <p>
            Examples only. Check both sides for current restrictions and visa
            acceptance. A listing does not mean a crossing is open.
          </p>
          {(c === "TH" || c === "VN") && (
            <p>
              Thailand and Vietnam have no shared land border. Check transit
              rules too.
            </p>
          )}
          {borders
            .filter(([a, b]) => a === c || b === c)
            .map(([a, b, rows, urls]) => (
              <details key={a + b}>
                <summary>
                  {names[a]} ↔ {names[b]}
                </summary>
                {rows.length ? (
                  <ul translate="no">
                    {rows.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                ) : (
                  <p>
                    Border closures reported. Check the current advisory before
                    making plans.
                  </p>
                )}
                <Entry code={a === c ? b : a} />
                {urls.map((url) => (
                  <div key={url}>
                    <a href={url}>{new URL(url).hostname} ↗</a>
                  </div>
                ))}
              </details>
            ))}
        </>
      )}
    </details>
  );
}
export function RegionalSights({ city, visit }) {
  const area = areaOf(city),
    code = guideFor(city)?.code || "CN",
    items = guides(city);
  if (!area || !items.length) return null;
  return (
    <details className="jgRegion">
      <summary>
        <span translate="no">{area.region}</span> · <span>Regional sights</span>{" "}
        ({items.length})
      </summary>
      <p>
        Some sights are outside the city. Check distance, access and local
        travel advisories before adding a stop.
      </p>
      <div className="jgSightList">
        {items.map((p) => (
          <button type="button" key={p.id} onClick={() => visit(p.id)}>
            <span translate="no">{p.name}</span> ↗
          </button>
        ))}
      </div>
      <a href={sources[code][1]}>More destination guides ↗</a>
    </details>
  );
}
