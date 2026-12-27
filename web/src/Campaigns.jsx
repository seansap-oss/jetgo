import { labelFor } from "./hybrid";
import React, { useState, useEffect, useRef } from "react";
import {
  SquaresFour,
  ForkKnife,
  Storefront,
  Bed,
  MapTrifold,
  ArrowRight,
} from "@phosphor-icons/react";
import { examples, distribute } from "../../modules/nearby/campaigns.mjs";
import { api } from "./shared";
import { Scene } from "./Hero";
import { Atlas } from "./Atlas";
import "./campaigns.css";

const defaults = {
  videos: [],
  ticker: true,
  speed: 5,
  background: "#073f35",
  color: "#ffffff",
  emoji: "🔔",
  hidden: [],
  style: "Square",
};
export function campaigns(city, config) {
  const options = { ...defaults, ...config?.options };
  const target = config?.target;
  const pinned =
    options.ticker && target?.city === city
      ? {
          ...target,
          text: options.headline || target.text || target.name,
          href: target.sample ? "#listing/" + target.id : "#businesses",
        }
      : null;

  return {
    ...distribute(
      examples.filter((p) => !options.hidden.includes(p.id)),
      { city, ticker: options.ticker, includeSamples: true },
    ),
    options,
    pinned,
  };
}
export function Ticker({ feed, visit }) {
  const { options, pinned } = feed;
  const ticker = pinned
    ? [pinned, ...feed.ticker.filter((p) => p.id !== pinned.id)]
    : feed.ticker;
  const [i, set] = useState(0),
    [stop, pause] = useState(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  useEffect(() => {
    if (stop || ticker.length < 2) return;
    const timer = setInterval(() => set((n) => n + 1), 1000 * options.speed);
    return () => clearInterval(timer);
  }, [stop, ticker.length, options.speed]);
  if (!ticker.length) return null;
  const ad = ticker[i % ticker.length];
  return (
    <div
      className="jgTicker"
      style={{
        background: options.background,
        color: options.color,
        borderRadius: options.style === "Rounded" ? 14 : 0,
      }}
    >
      <a
        href={ad.href}
        onClick={(e) => {
          if (!ad.sample) {
            e.preventDefault();
            visit(ad.id);
          }
        }}
        onFocus={() => pause(true)}
      >
        {options.emoji} {ad.text}
        {ad.price ? " ¥" + ad.price : ""} · {ad.sample ? "Sample" : "Featured"}{" "}
        ›
      </a>
      {ticker.length > 1 && (
        <button
          aria-label={stop ? "Play ticker" : "Pause ticker"}
          onClick={() => pause(!stop)}
        >
          {stop ? "▶" : "Ⅱ"}
        </button>
      )}
    </div>
  );
}
export function Filters({ value, change }) {
  return (
    <div className="jgFilters">
      {[
        ["All", SquaresFour],
        ["Food", ForkKnife],
        ["Markets", Storefront],
        ["Stays", Bed],
        ["Parks", MapTrifold],
        ["Classes", SquaresFour],
        ["Tours", MapTrifold],
        ["Sights", MapTrifold],
        ["Community", SquaresFour],
      ].map(([name, Icon]) => (
        <button
          key={name}
          aria-pressed={value === name}
          onClick={() => change(name)}
        >
          <Icon />
          {name}
        </button>
      ))}
    </div>
  );
}
export function Listing({ ad, back, langs }) {
  const [photo, set] = useState(0),
    [map, show] = useState(false),
    [lang, choose] = useState("Profile");
  const pictures = [ad.index, ...[9, 10, 11].filter((n) => n !== ad.index)];
  const label =
    lang === "Profile"
      ? labelFor(ad, langs)
      : lang === "English"
        ? ad.name
        : lang === "中文"
          ? ad.zh
          : ad.name + " · " + ad.zh;
  return (
    <main className="jgListing">
      <div className="jgLine">
        <button onClick={() => (map ? show(false) : back())}>
          ‹ {map ? "Back to listing" : ad.city + " · " + ad.category}
        </button>
        <small>Sample offer</small>
      </div>
      {map ? (
        <>
          <label>
            Pin language
            <select value={lang} onChange={(e) => choose(e.target.value)}>
              {["Profile", "English + 中文", "English", "中文"].map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <div className="jgInline">
            <Atlas
              city={ad.city}
              rows={[{ ...ad, name: label }]}
              selected={0}
            />
          </div>
          <h2>{label}</h2>
          <p>
            Illustrative pin only. Street labels use the original map language.
          </p>
        </>
      ) : (
        <>
          <button
            className="jgPhoto"
            aria-label="Next photo"
            onClick={() => set((photo + 1) % pictures.length)}
          >
            <Scene index={pictures[photo]} />
            <span>
              {photo + 1} / {pictures.length} ›
            </span>
          </button>
          <h1>{labelFor(ad, langs)}</h1>
          <h2>
            {ad.text} · ¥{ad.price}
          </h2>
          <p>{ad.description}</p>
          <b>{ad.range}</b>
          <button className="primary" onClick={() => show(true)}>
            <MapTrifold /> View on map
          </button>
          <small>
            Illustrative listing and images. No real discount, booking or
            address.
          </small>
        </>
      )}
    </main>
  );
}
export function Copyright({ open }) {
  const timer = useRef();
  const cancel = () => clearTimeout(timer.current);
  useEffect(() => cancel, []);
  return (
    <span
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        cancel();
        timer.current = setTimeout(() => open("Sign in"), 6000);
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      style={{ userSelect: "none", WebkitTouchCallout: "none" }}
    >
      © Jetgo
    </span>
  );
}
export function CampaignEditor() {
  const [options, set] = useState(defaults),
    [ready, enable] = useState(false),
    [filter, find] = useState({ text: "", category: "", type: "" }),
    [results, list] = useState(null),
    [selected, select] = useState(null),
    [message, say] = useState("");
  useEffect(() => {
    api("ticker", { action: "public" })
      .then((data) => {
        set({ ...defaults, ...data.options });
        select(data.target);
        enable(true);
      })
      .catch((e) => say(e.message));
  }, []);
  useEffect(() => {
    let live = true;
    const timer = setTimeout(
      () =>
        api("ticker", { action: "search", ...filter })
          .then((data) => {
            if (live) list(data);
          })
          .catch((e) => {
            if (live) say(e.message);
          }),
      220,
    );
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [filter]);
  function patch(data) {
    set({ ...options, ...data });
    say("");
  }
  return (
    <section className="panel">
      <h2>Ticker editor</h2>
      <p>
        Feature a listing in its city. Other cities keep their own rotation.
      </p>
      <fieldset disabled={!ready} className="jgSettings">
        <legend>Link to listing</legend>
        <label>
          Category
          <select
            value={filter.category}
            onChange={(e) =>
              find({ ...filter, category: e.target.value, type: "" })
            }
          >
            <option value="">All categories</option>
            {results?.categories.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Subcategory
          <select
            value={filter.type}
            onChange={(e) => find({ ...filter, type: e.target.value })}
          >
            <option value="">All subcategories</option>
            {results?.types.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Search published listings
          <input
            type="search"
            placeholder="Lantern, 灯笼, Beijing…"
            value={filter.text}
            onChange={(e) => find({ ...filter, text: e.target.value })}
          />
        </label>
        <small aria-live="polite">
          {results ? results.count + " matches · up to 20 shown" : "Searching…"}
        </small>
        <div className="jgResults">
          {results?.rows.map((r) => (
            <button
              key={r.id}
              aria-pressed={options.target === r.id}
              onClick={() => {
                select(r);
                patch({
                  target: r.id,
                  headline: "",
                  hidden: options.hidden.filter((id) => id !== r.id),
                });
              }}
            >
              <b>{r.name}</b>
              <small>
                {r.city} · {r.sub}
                {r.sample ? " · Sample" : ""}
              </small>
            </button>
          ))}
        </div>
        {selected && (
          <>
            <b>
              Linked to {selected.name} · {selected.city}
            </b>
            <button
              onClick={() => {
                select(null);
                patch({ target: "", headline: "" });
              }}
            >
              Clear link
            </button>
            <label>
              Headline
              <input
                maxLength={110}
                value={options.headline || ""}
                placeholder={selected.name}
                onChange={(e) => patch({ headline: e.target.value })}
              />
            </label>
          </>
        )}
      </fieldset>
      <label>
        <input
          type="checkbox"
          checked={options.ticker}
          onChange={() => patch({ ticker: !options.ticker })}
        />{" "}
        Show ticker
      </label>
      {["emoji", "background", "color", "speed"].map((k) => (
        <label key={k}>
          {
            {
              emoji: "Emoji",
              background: "Background",
              color: "Text colour",
              speed: "Seconds per offer · " + options.speed,
            }[k]
          }
          <input
            type={k === "speed" ? "range" : k === "emoji" ? "text" : "color"}
            min={3}
            max={20}
            maxLength={12}
            value={options[k]}
            onChange={(e) => patch({ [k]: e.target.value })}
          />
        </label>
      ))}
      <label>
        Shape
        <select
          value={options.style}
          onChange={(e) => patch({ style: e.target.value })}
        >
          <option>Rounded</option>
          <option>Square</option>
        </select>
      </label>
      <div
        className="jgTicker"
        style={{
          background: options.background,
          color: options.color,
          borderRadius: options.style === "Rounded" ? 14 : 0,
        }}
      >
        {options.emoji} {options.headline || selected?.name || "City rotation"}{" "}
        ›
      </div>
      <button
        className="primary"
        disabled={!ready}
        onClick={async () => {
          enable(false);
          try {
            await api("ticker", { action: "save", copy: options });
            say("Published. Reopen Explore to see the changes.");
          } catch (e) {
            say(e.message);
          } finally {
            enable(true);
          }
        }}
      >
        Publish changes
      </button>
      {message}
      <details>
        <summary>Help videos · {options.videos.length}</summary>
        <p>
          Use HTTPS links from YouTube, Bilibili, Vimeo or Cloudinary. These
          appear in How to use Jetgo.
        </p>
        {options.videos.map((v, i) => (
          <div className="jgVideo" key={i}>
            {["name", "url"].map((k) => (
              <label key={k}>
                {k === "name" ? "Video title" : "Video URL"}
                <input
                  maxLength={k === "name" ? 70 : 350}
                  value={v[k]}
                  onChange={(e) =>
                    patch({
                      videos: options.videos.map((old, index) =>
                        index === i ? { ...old, [k]: e.target.value } : old,
                      ),
                    })
                  }
                />
              </label>
            ))}
            <button
              onClick={() =>
                patch({ videos: options.videos.filter((_, n) => n !== i) })
              }
            >
              Remove video
            </button>
          </div>
        ))}
        <button
          disabled={options.videos.length >= 12}
          onClick={() =>
            patch({ videos: [...options.videos, { name: "", url: "" }] })
          }
        >
          ＋ Add help video
        </button>
      </details>
      <details>
        <summary>Sample listings</summary>
        {examples.map((p) => (
          <label key={p.id}>
            <input
              type="checkbox"
              checked={!options.hidden.includes(p.id)}
              onChange={(e) =>
                patch({
                  hidden: e.target.checked
                    ? options.hidden.filter((id) => id !== p.id)
                    : [...options.hidden, p.id],
                })
              }
            />{" "}
            {p.city} · {p.name} · {p.plan}
          </label>
        ))}
      </details>
    </section>
  );
}
export function Expand({ expanded, change }) {
  return (
    <button className="jgExpand" onClick={() => change(!expanded)}>
      {expanded ? "Show less" : "See all"} <ArrowRight />
    </button>
  );
}
