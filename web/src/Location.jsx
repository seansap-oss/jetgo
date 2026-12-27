import { matchingSight } from "../../modules/journey/arrival.mjs";
import { Gateway } from "./Regions";
import React, { useState, useRef, useEffect } from "react";
import { NavigationArrow } from "@phosphor-icons/react";
import { Atlas } from "./Atlas";
import {
  countries,
  places,
  cityPoint,
  guideFor,
} from "../../modules/journey/markets.mjs";
import {
  locate,
  searchPlaces,
  gateways,
  matchedAirport,
} from "../../modules/journey/arrival.mjs";
import { getCountryForCity } from "../../modules/journey/asia.mjs";
import { cityOf } from "../../modules/journey/china.mjs";
import { directions } from "../../modules/journey/atlas.mjs";

export function DestinationPicker({ value, choose }) {
  const [country, setCountry] = useState(getCountryForCity(cityOf(value))),
    [region, setRegion] = useState(""),
    [query, search] = useState(""),
    [selected, pick] = useState(value),
    [status, say] = useState(""),
    [code, airport] = useState("");
  const revision = useRef(0);
  useEffect(
    () => () => {
      revision.current++;
    },
    [],
  );
  const regions = [
    ...new Set(
      places.filter((p) => p.country === country).map((p) => p.region),
    ),
  ].sort();
  const rows = searchPlaces(country, region, query);
  const current = rows.find((p) => p.id === selected) || rows[0];
  const confirm = () =>
    current &&
    choose(
      current.id,
      code || matchedAirport(query, current.id),
      matchingSight(current.city, query),
    );
  function change(id, port = "") {
    revision.current++;
    say("");
    pick(id);
    airport(port);
  }
  function pin(point, accuracy) {
    const match = locate(point, accuracy);
    if (!match) return say("No close match. Choose a destination below.");
    change(match.id, match.code);
    const row = places.find((p) => p.id === match.id);
    setCountry(row.country);
    setRegion(row.region);
    search("");
    say((match.code ? match.code + " · " : "") + row.label);
  }
  function gps() {
    if (!navigator.geolocation)
      return say("Location unavailable. Choose a destination below.");
    const token = ++revision.current;
    say("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => {
        if (token === revision.current)
          pin([c.latitude, c.longitude], c.accuracy);
      },
      () => {
        if (token === revision.current)
          say("Location unavailable. Choose a destination below.");
      },
      { timeout: 9000 },
    );
  }
  return (
    <section className="destinationSheet">
      <button className="plain gpsCompact" onClick={gps}>
        <NavigationArrow /> Use my location
      </button>
      <small>Tap the map or use GPS, then confirm.</small>
      {status && <small role="status">{status}</small>}
      <div className="locationFields">
        <label>
          Country
          <select
            value={country}
            onChange={(e) => {
              setCountry(e.target.value);
              setRegion("");
              search("");
              change("");
            }}
          >
            <option value="">All countries</option>
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label>
          Province or region
          <select
            disabled={!country}
            value={region}
            onChange={(e) => {
              setRegion(e.target.value);
              search("");
              change("");
            }}
          >
            <option value="">All regions</option>
            {regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Find a destination
        <input
          type="search"
          value={query}
          placeholder="Tokyo, Angkor Wat, BKK…"
          onChange={(e) => {
            search(e.target.value);
            change("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && current && !e.nativeEvent.isComposing)
              confirm();
          }}
        />
      </label>
      {current && (
        <>
          {matchingSight(current.city, query) && (
            <p>
              Regional sight ·{" "}
              <b translate="no">{matchingSight(current.city, query)}</b>
              <br />
              Map shows the destination city. Open Regional sights to find the
              attraction.
            </p>
          )}
          <Atlas
            city={current.city}
            rows={[
              {
                id: current.id,
                name: current.label,
                point: current.point,
                label: true,
              },
            ]}
            onPin={(p) => pin(p)}
            onLocate={gps}
          />
          <button className="primary" onClick={confirm}>
            Use {current.label}
          </button>
        </>
      )}
      <div className="picker">
        <div key={country + region + query}>
          {!current && <p>No match. Try another region or country.</p>}
          {rows.map((p) => (
            <button
              type="button"
              key={p.id}
              aria-pressed={current === p}
              onClick={() => change(p.id)}
            >
              {p.label}
              <small>
                {[p.region, matchingSight(p.city, query)]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
            </button>
          ))}
        </div>
      </div>
      <small>
        ©{" "}
        <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">
          GeoNames
        </a>{" "}
        · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
      </small>
    </section>
  );
}

export function AirportGuide({ city, onAirport }) {
  const [code, set] = useState(
    () => localStorage.getItem("jetgo-port-" + city) || "",
  );
  const ports = gateways(city, code, true);
  const port = ports[0];
  if (!port) return null;
  const route = guideFor(city)
    ? {
        "Google Maps":
          "https://www.google.com/maps/dir/?api=1&origin=" +
          port.point.join(",") +
          "&destination=" +
          cityPoint(city).join(","),
      }
    : directions(city, city, "metro", port.name);
  return (
    <section className="airportGuide">
      <label>
        Arrival airport
        <select
          value={port.code}
          onChange={(e) => {
            set(e.target.value);
            localStorage.setItem("jetgo-port-" + city, e.target.value);
            onAirport?.();
          }}
        >
          {ports.map((a) => (
            <option key={a.code} value={a.code}>
              {a.code} · {a.name}
            </option>
          ))}
        </select>
      </label>
      <small>
        {port.code} → {city} · {Math.round(port.km)} km{" "}
        <span>straight line</span>
      </small>
      <p>
        Check your ticket and terminal. Compare public transport and official
        taxis at arrivals. Confirm the last departure before leaving.
      </p>
      <Gateway port={port} />
      <Atlas
        city={city}
        rows={[port, { name: city, point: cityPoint(city) }]}
      />
      {Object.entries(route).map(([k, url]) => (
        <a key={k} href={url} target="_blank" rel="noreferrer">
          {k} ↗{" "}
        </a>
      ))}
    </section>
  );
}
