import { inputLanguages } from "../../modules/translation/inputs.mjs";
import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Crosshair, NavigationArrow, MapPin } from "@phosphor-icons/react";
import { centers } from "../../modules/journey/centers.mjs";
import { directions, validPoint } from "../../modules/journey/atlas.mjs";
import { info } from "../../modules/journey/china.mjs";
import {
  asiaCities,
  isAsiaCity,
  googleMapsUrl,
} from "../../modules/journey/asia.mjs";
export function Directions({ city, name, mode, from }) {
  const links = isAsiaCity(city)
    ? { "Google Maps": googleMapsUrl(city, name) }
    : directions(city, name, mode, from);
  const local = info[city]?.zh || asiaCities[city]?.zh || "";
  return (
    <details className="direct">
      <summary>
        <NavigationArrow /> Directions
      </summary>
      <small>
        {local} · {name}
      </small>
      <div>
        {Object.entries(links).map(([key, url]) => (
          <a key={key} target="_blank" rel="noreferrer" href={url}>
            {key} ↗
          </a>
        ))}
      </div>
      <small>Confirm the destination in your maps app.</small>
    </details>
  );
}
export function Atlas({
  city,
  rows = [],
  selected,
  onSelect,
  route = false,
  onPin,
  onLocate,
}) {
  const el = useRef(null),
    mapRef = useRef(),
    events = useRef(),
    markers = useRef([]);
  const [warning, say] = useState("");
  const [mode, select] = useState(
    () => localStorage.getItem("jg-map-style") || "english",
  );
  const [lang, setLang] = useState(
    () =>
      localStorage.getItem("jg-map-lang") ||
      document.documentElement.lang ||
      "en",
  );
  useEffect(() => {
    if (!localStorage.getItem("jg-map-lang")) {
      const update = () => {
        if (!localStorage.getItem("jg-map-lang"))
          setLang(document.documentElement.lang || "en");
      };
      const observer = new MutationObserver(update);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["lang"],
      });
      update();
      return () => observer.disconnect();
    }
  }, []);
  const [large, enlarge] = useState(false),
    [raster, setRaster] = useState(false);
  useEffect(() => {
    if (!large) return;
    const exit = (e) => {
      if (e.key === "Escape") enlarge(false);
    };
    window.addEventListener("keydown", exit);
    return () => window.removeEventListener("keydown", exit);
  }, [large]);
  events.current = { onSelect, onPin };
  const signature = JSON.stringify(
    rows.map((r) => [r.id, r.name, r.point, r.price, r.sample]),
  );
  useEffect(() => {
    const map = L.map(el.current, {
      preferCanvas: true,
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: false,
      maxZoom: 19,
      minZoom: 3,
    });
    mapRef.current = map;
    L.control.zoom({ position: "topright" }).addTo(map);
    map.attributionControl.setPrefix(false);
    const rasterLayer = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,
        referrerPolicy: "strict-origin-when-cross-origin",
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> · <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a>',
      },
    );
    const tile = rasterLayer;
    map.raster = tile;
    let timeout;
    tile.on("loading", () => {
      clearTimeout(timeout);
      timeout = setTimeout(
        () =>
          say(
            "Street tiles unavailable. Use the stop list or directions links.",
          ),
        10000,
      );
    });
    tile.on("load", () => {
      clearTimeout(timeout);
      say(
        el.current?.querySelector(".leaflet-tile:not(.leaflet-tile-loaded)")
          ? "Some streets could not load. Open directions in your map app."
          : "",
      );
    });
    tile.on("tileerror", () =>
      say("Map connection interrupted. Directions are available below."),
    );
    map.on("click", ({ latlng: p }) => {
      if (!events.current.onPin) return;
      const v = [+p.lat.toFixed(6), +p.lng.toFixed(6)];
      if (validPoint(v)) events.current.onPin(v);
      else say("Choose a supported destination.");
    });
    const resize = new ResizeObserver(() => map.invalidateSize());
    resize.observe(el.current);
    return () => {
      resize.disconnect();
      clearTimeout(timeout);
      tile.off();
      map.remove();
      mapRef.current = null;
    };
  }, []);
  useEffect(() => {
    const map = mapRef.current;
    const control = new AbortController();
    const fallback = () => {
      if (control.signal.aborted) return;
      control.abort();
      setRaster(true);
      map.raster.addTo(map);
    };
    say("");
    setRaster(false);
    let timer;
    if (mode === "basic" || !window.WebGL2RenderingContext) fallback();
    else {
      timer = setTimeout(fallback, 14000);
      import("./vector")
        .then(({ vectorMap }) =>
          vectorMap(map, mode, lang, control.signal, fallback),
        )
        .then((gl) => gl?.once("load", () => clearTimeout(timer)))
        .catch(fallback);
    }
    return () => {
      clearTimeout(timer);
      control.abort();
      map.raster.remove();
    };
  }, [mode, lang]);
  useEffect(() => {
    const map = mapRef.current;
    const layer = L.layerGroup().addTo(map);
    const coords = rows.map((r) => r.point).filter(validPoint);
    if (!route && city?.startsWith("Chatuchak") && coords.length > 2)
      map.setView(coords[0], 14);
    else if (coords.length)
      map.fitBounds(coords, {
        padding: [46, 48],
        maxZoom: route ? 15 : 16,
        animate: false,
      });
    else if (centers[city]) map.setView(centers[city], 12);
    else if (asiaCities[city]?.point) map.setView(asiaCities[city].point, 12);
    else map.setView([20, 110], 4);
    const lines = [];
    if (route)
      rows.forEach((r, i) => {
        if (validPoint(r.point) && validPoint(rows[i - 1]?.point))
          lines.push([rows[i - 1].point, r.point]);
      });
    if (lines.length) {
      L.polyline(lines, {
        color: "white",
        weight: 8,
        interactive: false,
      }).addTo(layer);
      L.polyline(lines, {
        color: "#006759",
        weight: 5,
        dashArray: "9 6",
        interactive: false,
      }).addTo(layer);
    }
    markers.current = rows.map((r, i) => {
      if (!validPoint(r.point)) return null;
      if (
        route &&
        i === rows.length - 1 &&
        String(rows[0].point) === String(r.point)
      )
        return null;
      const text = document.createElement("span");
      text.textContent = route
        ? String(i + 1)
        : r.price
          ? "¥" + r.price
          : String(i + 1);
      const marker = L.marker(r.point, {
        title: r.name,
        alt: r.name,
        icon: L.divIcon({
          className: "jetPin" + (route ? " numbered" : ""),
          html: text,
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        }),
      }).addTo(layer);
      const tooltip = document.createElement("b");
      tooltip.textContent = r.name;
      marker.bindTooltip(tooltip, {
        permanent: rows.length === 1 && Boolean(r.sample || r.label),
        direction: "bottom",
        offset: [0, 13],
      });
      marker.on("click", () => events.current.onSelect?.(i));
      return marker;
    });
    function arrange() {
      const used = [];
      markers.current.forEach((m, i) => {
        if (!m) return;
        const q = map.latLngToLayerPoint(m.getLatLng());
        let dx = 0,
          dy = 0;
        for (
          let j = 0;
          j < 32 &&
          used.some(
            ([x, y]) =>
              Math.abs(x - q.x - dx) < (rows[i].price ? 66 : 35) &&
              Math.abs(y - q.y - dy) < 35,
          );
          j++
        ) {
          const offset = 36 * (1 + Math.floor(j / 8)),
            theta = ((j % 8) * Math.PI) / 4;
          dx = Math.round(offset * Math.cos(theta));
          dy = Math.round(offset * Math.sin(theta));
        }
        used.push([q.x + dx, q.y + dy]);
        const el = m.getElement();
        el.style.marginLeft = dx - 18 + "px";
        el.style.marginTop = dy - 18 + "px";
      });
    }
    arrange();
    map.on("zoomend", arrange);
    return () => {
      map.off("zoomend", arrange);
      layer.remove();
    };
  }, [city, signature, route]);
  useEffect(() => {
    markers.current.forEach((m, i) => {
      if (m) {
        m.setZIndexOffset(i === selected ? 500 : 0);
        m.getElement()?.classList.toggle("picked", i === selected);
      }
    });
    const p = rows[selected]?.point;
    if (validPoint(p) && !mapRef.current.getBounds().contains(p))
      mapRef.current.panTo(p);
  }, [selected, signature]);
  function locate() {
    if (!navigator.geolocation)
      return say("Location unavailable. Choose a pin manually.");
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => {
        const map = mapRef.current;
        if (!map) return;
        const point = [c.latitude, c.longitude];
        if (!validPoint(point))
          return say(
            "Outside the supported area. Select a city or place a pin manually.",
          );
        map.setView(point, 16);
        L.circleMarker(point, {
          radius: 7,
          weight: 3,
          color: "white",
          fillColor: "#1669c9",
          fillOpacity: 1,
        }).addTo(map);
      },
      () => say("Location unavailable. Choose a pin manually."),
      { timeout: 9000 },
    );
  }
  return (
    <div className={"atlas" + (large ? " wideAtlas" : "")}>
      <details className="labelMenu">
        <summary>
          🌐{" "}
          {raster
            ? "Basic map"
            : mode === "english"
              ? "English"
              : mode === "local"
                ? "Local"
                : mode === "hybrid"
                  ? "Hybrid"
                  : lang.toUpperCase()}
        </summary>
        <label>
          Map labels
          <select
            value={mode}
            onChange={(e) => {
              select(e.target.value);
              localStorage.setItem("jg-map-style", e.target.value);
            }}
          >
            <option value="english">English</option>
            <option value="preferred">My language</option>
            <option value="hybrid">Hybrid · selected + English + local</option>
            <option value="local">Local names</option>
            <option value="basic">Basic map · local</option>
          </select>
        </label>
        <label>
          Preferred language
          <select
            value={lang}
            onChange={(e) => {
              setLang(e.target.value);
              localStorage.setItem("jg-map-lang", e.target.value);
              select("hybrid");
              localStorage.setItem("jg-map-style", "hybrid");
            }}
          >
            {inputLanguages
              .filter(([k]) => k !== "auto")
              .map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
          </select>
        </label>
        <small>
          Available names vary by street. Missing translations use English or
          local names.
        </small>
      </details>
      <button className="mapSize" type="button" onClick={() => enlarge(!large)}>
        {large ? "Close map" : "Expand map"}
      </button>
      <div
        className="cartography"
        ref={el}
        role="region"
        aria-label={city + " map"}
      />
      <button
        className="locate"
        aria-label="Locate me on map"
        onClick={onLocate || locate}
        type="button"
      >
        <Crosshair />
      </button>
      {(warning ||
        (!centers[city] &&
          !asiaCities[city]?.point &&
          !rows.some((r) => r.point))) && (
        <span className="mapwarning">
          {warning ||
            "Zoom to your area or open the destination in your maps app."}
        </span>
      )}
    </div>
  );
}
