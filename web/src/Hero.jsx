import React, { useState } from "react";
import { CaretLeft, CaretRight, MapPin } from "@phosphor-icons/react";
import { areas } from "./shared";
export function Hero({ profiles, area, open, visit }) {
  const [pos, set] = useState(0);
  const slides = profiles.filter((p) => p.sponsored && (p.photo || p.video));
  const active = slides[pos - 1];
  return (
    <div className="heroGroup">
      {!active ? (
        <section className="hero">
          <div>
            <h1>China</h1>
            <p>Explore cities, plan trips and speak Mandarin.</p>
            <button onClick={() => open("Location")}>
              <MapPin weight="fill" />
              {areas[area]} <span>·</span> <u>Change</u>
            </button>
          </div>
        </section>
      ) : (
        <section className="promotion" key={active.id}>
          <div>
            <small>Sponsored · {active.city}</small>
            <h2>{active.name}</h2>
            <button className="primary" onClick={() => visit(active.id)}>
              View business
            </button>
          </div>
          {active.video ? (
            <video
              src={active.video}
              poster={active.photo}
              controls
              playsInline
              preload="none"
            />
          ) : (
            <img
              src={active.photo}
              referrerPolicy="no-referrer"
              alt={active.name}
            />
          )}
        </section>
      )}
      {slides.length > 0 && (
        <div className="heroArrows">
          <button
            aria-label="Previous feature"
            onClick={() => set((pos + slides.length) % (slides.length + 1))}
          >
            <CaretLeft />
          </button>
          {pos + 1} / {slides.length + 1}
          <button
            aria-label="Next feature"
            onClick={() => set((pos + 1) % (slides.length + 1))}
          >
            <CaretRight />
          </button>
        </div>
      )}
    </div>
  );
}
