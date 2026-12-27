import { collection, embedFor } from "../../modules/journey/local.mjs";
import React, { useState, useRef, useEffect } from "react";
import {
  ArrowsDownUp,
  CaretLeft,
  CaretRight,
  BookmarkSimple,
  Heart,
  ChatCircle,
  ShareNetwork,
  Plus,
  EyeSlash,
} from "@phosphor-icons/react";
import { api } from "./shared";

import { cityNames } from "../../modules/journey/markets.mjs";
import {
  asiaCities,
  asiaGuides,
  isAsiaCity,
  googleMapsUrl,
} from "../../modules/journey/asia.mjs";

const scenes = {
  Beijing: 0,
  Shanghai: 3,
  "Xi’an": 4,
  Guangzhou: 5,
  Chengdu: 6,
  Hangzhou: 7,
  Guilin: 8,
};
export function Scene({ index }) {
  return (
    <span aria-hidden="true" className="scene">
      <span
        style={{
          backgroundPosition:
            (index % 3) * 50 + "% " + (Math.floor(index / 3) * 100) / 3 + "%",
        }}
      />
    </span>
  );
}
function media(url = "") {
  try {
    const u = new URL(url);
    if (
      u.hostname === "res.cloudinary.com" &&
      u.pathname.includes("/video/upload/")
    )
      return {
        video: url,
        photo: url
          .replace("/video/upload/", "/video/upload/so_0,f_jpg/")
          .replace(/\.mp4($|\?)/, ".jpg$1"),
      };
    if (["res.cloudinary.com", "images.unsplash.com"].includes(u.hostname))
      return { photo: url };
  } catch {
    /* Draft not yet valid */
  }
  return {};
}
function remember(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  return value;
}
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function Panel({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} className="jgPanel" onCancel={close}>
      <div className="jgLine">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}
const saveKey = (user) => "jetgo-links-" + (user?.user.id || "guest");
export function SavedStories({ user }) {
  const key = saveKey(user),
    [items, set] = useState(() => read(key, []));
  return (
    <>
      <h3>Saved links on this device</h3>
      {!items.length && <p>Save a post from the vertical viewer.</p>}
      {items.map((p) => (
        <div className="jgLine" key={p.url}>
          <a target="_blank" rel="noreferrer" href={p.url}>
            {p.name}
          </a>
          <button
            onClick={() =>
              set(
                remember(
                  key,
                  items.filter((i) => i.url !== p.url),
                ),
              )
            }
          >
            Remove
          </button>
        </div>
      ))}
    </>
  );
}
function incoming() {
  const params = new URLSearchParams(
    sessionStorage.getItem("jetgo-incoming") || "",
  );
  const text = [
    params.get("url"),
    params.get("text") || "",
    params.get("title"),
  ].join(" ");
  return {
    url: text.match(/https:\/\/[^\s]+/)?.[0] || "",
    name: (params.get("title") || "")
      .replace(/https:\/\/\S+/g, "")
      .slice(0, 90),
    text: params.has("photo") ? params.get("text") : "",
    photo: params.get("photo") || "",
  };
}
export function Hero({
  focus,
  publishPosts,
  campaigns = [],
  city,
  profiles,
  open,
  visit,
  user,
  chooseArea,
  addTrip,
  requestShare,
  consume,
}) {
  const [posts, set] = useState([]),
    [pos, move] = useState(0),
    [vertical, flip] = useState(false),
    [panel, display] = useState(() =>
      sessionStorage.getItem("jetgo-incoming") ? "post" : "",
    ),
    [menu, expand] = useState(false),
    [left, dock] = useState(() => read("jg-left", false)),
    [opacity, fade] = useState(1),
    [error, say] = useState(""),
    [draft, edit] = useState(incoming),
    [recipient, to] = useState(""),
    [busy, wait] = useState(false),
    [saved, keep] = useState([]),
    [end, finish] = useState(false);
  const start = useRef(),
    timer = useRef(),
    wheel = useRef(0),
    surface = useRef();
  const key = saveKey(user);
  useEffect(() => keep(read(key, [])), [key]);
  useEffect(() => {
    if (requestShare) {
      display("post");
      consume();
    }
  }, [requestShare]);
  useEffect(() => {
    let live = true;
    api("stories", { action: "read", city })
      .then((r) => {
        if (live) {
          set(r);
          finish(r.length < 24);
        }
      })
      .catch(() => {
        if (live) say("Community posts unavailable");
      });
    return () => {
      live = false;
    };
  }, [city, key]);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!vertical) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    surface.current.focus();
    const back = () => flip(false);
    window.addEventListener("popstate", back);
    return () => {
      document.body.style.overflow = old;
      window.removeEventListener("popstate", back);
    };
  }, [vertical]);
  const asiaCity = isAsiaCity(city) ? asiaCities[city] : null;
  const asiaGuide = asiaCity ? asiaGuides[asiaCity.country] : null;
  useEffect(
    () =>
      publishPosts(
        posts
          .filter((p) => p.photo || media(p.url).photo)
          .map((p) => ({ ...p, photo: p.photo || media(p.url).photo })),
      ),
    [posts, publishPosts],
  );
  const [playing, play] = useState("");
  const featured = collection(city)
    .filter((v) => v.photo)
    .map((v) => ({ ...v, url: v.externalUrl, feature: true }));
  const first =
    featured.find((v) => v.name === focus) ||
    featured.find((v) => v.category === focus) ||
    featured[0];
  useEffect(() => {
    move(0);
    play("");
  }, [focus]);
  const slides = [
    first
      ? {
          ...first,
          text:
            first.name === "Chatuchak Weekend Market"
              ? first.text
              : first.category === "Food"
                ? first.text
                : city + " · " + first.category,
        }
      : asiaCity
        ? {
            name: asiaCity.country + " · " + asiaCity.region,
            text: "Explore " + city + " · " + asiaCity.zh,
            photo: asiaCity.photo,
            url: googleMapsUrl(city, city),
          }
        : { name: "China", text: "Explore " + city, index: scenes[city] ?? 11 },
    ...posts.map((p) => ({
      ...p,
      ...media(p.url),
      photo: p.photo || media(p.url).photo,
    })),
    ...campaigns,
    ...profiles
      .filter((p) => p.sponsored && (p.photo || p.video))
      .map((p) => ({ ...p, ad: true })),
    ...featured.filter((v) => v !== first),
    asiaGuide
      ? {
          name: "Arrival guide · " + asiaCity.airport,
          text: asiaGuide.currency + " · " + asiaGuide.language + " phrases",
          photo: asiaGuide.photo,
          url: asiaGuide.entryUrl,
        }
      : { name: "Arrival guide", video: "/arrivals-v1.mp4", guide: true },
  ];
  const index = pos % slides.length,
    p = slides[index],
    url = p.url || location.origin + "/#explore",
    marked = saved.some((x) => x.url === url);
  useEffect(() => {
    if (
      end ||
      !posts.length ||
      index < posts.length - 3 ||
      index > posts.length ||
      busy
    )
      return;
    let current = true;
    const last = posts.at(-1);
    api("stories", {
      action: "read",
      city,
      updated: last.stamp,
      cursor: last.id,
    })
      .then((rows) => {
        if (current) {
          set([...posts, ...rows]);
          finish(rows.length < 24);
        }
      })
      .catch(() => {
        if (current) say("Could not load more posts");
      });
    return () => {
      current = false;
    };
  }, [index, posts, busy, city, end]);
  function wake() {
    clearTimeout(timer.current);
    fade(1);
    timer.current = setTimeout(() => fade(0.36), 2300);
  }
  function step(dir) {
    play("");
    move((index + dir + slides.length) % slides.length);
    expand(false);
    wake();
    say("");
  }
  function modal(name) {
    expand(false);
    surface.current?.querySelector("video")?.pause();
    display(name);
    say("");
  }
  function close() {
    if (panel === "post") sessionStorage.removeItem("jetgo-incoming");
    modal("");
    if (panel === "post") edit({ url: "", name: "", photo: "", text: "" });
  }
  function save(item) {
    const next = [
      { url: item.url, name: item.name || item.url },
      ...saved.filter((i) => i.url !== item.url),
    ].slice(0, 100);
    keep(remember(key, next));
  }
  async function act(action, fields = {}) {
    if (busy) return;
    if (!user) {
      if (action === "publish")
        sessionStorage.setItem(
          "jetgo-incoming",
          new URLSearchParams({ ...draft, title: draft.name }),
        );
      display("");
      flip(false);
      open("Sign in");
      return;
    }
    wait(true);
    say("");
    try {
      const rows = await api("stories", {
        action,
        city,
        ...fields,
        ...(fields.id ? { updated: p.stamp + 1 } : {}),
      });
      if (action === "publish") {
        set(rows);
        finish(rows.length < 24);
      } else {
        const fresh = rows.find((r) => r.id === fields.id);
        set(
          posts.flatMap((r) =>
            r.id !== fields.id ? [r] : fresh ? [fresh] : [],
          ),
        );
        if (!fresh) close();
      }
      if (action === "publish") {
        close();
        edit({ url: "", name: "", photo: "", text: "" });
        move(1);
      }
      if (action === "remove") {
        close();
        move(0);
      }
      if (action === "report") say("Reported for review");
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (user && sessionStorage.getItem("jetgo-incoming")) display("post");
  }, [key]);
  useEffect(() => {
    wake();
  }, []);
  const dockSide = left ? "left" : "right";
  return (
    <>
      <section
        ref={surface}
        aria-label="City stories"
        tabIndex={0}
        className={"jgHero " + (vertical ? "jgVertical" : "")}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            flip(false);
            expand(false);
          } else if (e.key === (vertical ? "ArrowDown" : "ArrowRight")) step(1);
          else if (e.key === (vertical ? "ArrowUp" : "ArrowLeft")) step(-1);
        }}
        onWheel={(e) => {
          if (
            vertical &&
            Math.abs(e.deltaY) > 18 &&
            Date.now() - wheel.current > 650
          ) {
            wheel.current = Date.now();
            step(Math.sign(e.deltaY));
          }
        }}
        onPointerDown={(e) => {
          if (e.target.closest("button,a")) return;
          start.current = [e.clientX, e.clientY];
          if (e.target.tagName !== "VIDEO")
            e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (
            start.current &&
            Math.abs(e.clientX - start.current[0]) +
              Math.abs(e.clientY - start.current[1]) >
              12
          )
            fade(0);
        }}
        onPointerCancel={() => {
          start.current = null;
          wake();
        }}
        onPointerUp={(e) => {
          if (!start.current) return;
          const [x, y] = start.current;
          start.current = null;
          const dx = x - e.clientX,
            dy = y - e.clientY;
          wake();
          expand(false);
          if (
            Math.abs(vertical ? dy : dx) > 38 &&
            Math.abs(vertical ? dy : dx) > Math.abs(vertical ? dx : dy)
          )
            step(Math.sign(vertical ? dy : dx));
        }}
      >
        {!p.photo && !p.feature && <Scene index={p.index ?? 9} />}
        {p.photo && (
          <img
            draggable={false}
            key={p.photo}
            onError={(e) => (e.target.hidden = true)}
            src={p.photo}
            alt=""
            referrerPolicy="no-referrer"
          />
        )}
        {p.video && (
          <video
            key={p.video}
            src={p.video}
            poster={p.guide ? "/lane.webp" : p.photo}
            controls
            playsInline
            preload="metadata"
            onPlay={wake}
            onPointerDown={wake}
          />
        )}
        {playing === url && embedFor(url) && (
          <div className="jgPlayback">
            <iframe
              title={p.name || "Shared video"}
              allowFullScreen
              allow="fullscreen; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              src={embedFor(url)}
            />
            <button type="button" onClick={() => play("")}>
              Close ×
            </button>
          </div>
        )}
        {p.credit && (
          <a
            className="jgCredit"
            translate="no"
            href={p.credit}
            target="_blank"
            rel="noreferrer"
            title={p.license}
          >
            © {p.author} · {p.license}
          </a>
        )}
        <div className="jgCopy">
          <small>
            {p.sample
              ? "Sample offer · " + city
              : p.ad
                ? "Sponsored · " + city
                : p.handle
                  ? "@" + p.handle
                  : ""}
          </small>
          {!p.video && (
            <>
              <h1 className={index || p.feature ? "smallTitle" : ""}>
                {!index &&
                asiaCity &&
                p.name === asiaCity.country + " · " + asiaCity.region ? (
                  <>
                    {asiaCity.country} · {asiaCity.region}
                  </>
                ) : (
                  p.name
                )}
              </h1>
              <strong>{p.text}</strong>
            </>
          )}
          {embedFor(p.url) && (
            <button onClick={() => play(url)}>▶ Play here</button>
          )}
          {p.feature && p.listing ? (
            <button onClick={() => visit(p.id)}>Details ↗</button>
          ) : (
            p.source && (
              <a href={p.source} target="_blank" rel="noreferrer">
                Details ↗
              </a>
            )
          )}
          {p.sample && <a href={p.href}>View sample · ¥{p.price}</a>}
          {p.url && (
            <a href={p.url} rel="noreferrer" target="_blank">
              {p.handle
                ? "Open original ↗"
                : p.category === "Food"
                  ? "Find nearby ↗"
                  : "Directions ↗"}
            </a>
          )}
          {p.ad && <button onClick={() => visit(p.id)}>View business</button>}
        </div>
        {vertical && (
          <>
            <button className="jgBack" onClick={() => flip(false)}>
              × Back to {city}
            </button>
            <aside>
              {p.handle && (
                <>
                  <button
                    aria-label="Like"
                    aria-pressed={p.liked}
                    onClick={() => act("like", { id: p.id })}
                  >
                    <Heart weight={p.liked ? "fill" : "regular"} />
                    {p.likes}
                  </button>
                  <button
                    aria-label="Comments"
                    onClick={() => modal("comments")}
                  >
                    <ChatCircle />
                    {p.comments.length}
                  </button>
                </>
              )}
              {p.url && (
                <button
                  aria-label="Save link"
                  onClick={() =>
                    marked
                      ? keep(
                          remember(
                            key,
                            saved.filter((i) => i.url !== url),
                          ),
                        )
                      : save(p)
                  }
                >
                  <BookmarkSimple weight={marked ? "fill" : "regular"} />
                </button>
              )}
              <button
                aria-label="Share"
                onClick={async () => {
                  try {
                    if (navigator.share)
                      await navigator.share({ title: p.name, url });
                    else {
                      await navigator.clipboard.writeText(url);
                      say("Link copied");
                    }
                  } catch {
                    say("Sharing cancelled");
                  }
                }}
              >
                <ShareNetwork />
              </button>
            </aside>
          </>
        )}
        <div className="jgPager">
          <button aria-label="Previous feature" onClick={() => step(-1)}>
            <CaretLeft />
          </button>
          <span
            className="jgDots"
            aria-label={index + 1 + " / " + slides.length}
          >
            {Array.from({ length: Math.min(5, slides.length) }, (_, i) => (
              <i key={i} data-active={i === index % 5} />
            ))}
          </span>
          <button aria-label="Next feature" onClick={() => step(1)}>
            <CaretRight />
          </button>
        </div>
        {!vertical && (
          <div className="jgDock" style={{ [dockSide]: 12 }}>
            {menu && (
              <div style={{ [dockSide]: 0 }}>
                <button
                  onClick={() => {
                    flip(true);
                    expand(false);
                  }}
                >
                  <ArrowsDownUp />
                  View vertically
                </button>
                <button onClick={() => modal("post")}>
                  <Plus />
                  Share a post
                </button>
                <button
                  onClick={() => {
                    dock(remember("jg-left", !left));
                    expand(false);
                  }}
                >
                  Move to {left ? "right" : "left"}
                </button>
                <button
                  onClick={() => {
                    clearTimeout(timer.current);
                    fade(0);
                    expand(false);
                  }}
                >
                  <EyeSlash />
                  Hide controls
                </button>
              </div>
            )}
            <button
              className="jgKnob"
              style={{
                opacity: menu ? 1 : opacity,
                pointerEvents: opacity ? "auto" : "none",
              }}
              aria-label="Story controls"
              aria-expanded={menu}
              onFocus={wake}
              onPointerEnter={wake}
              onPointerDown={(e) => {
                e.currentTarget.dataset.x = e.clientX;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onClick={(e) => {
                wake();
                if (
                  e.detail &&
                  Math.abs(e.clientX - Number(e.currentTarget.dataset.x)) > 32
                ) {
                  dock(
                    remember(
                      "jg-left",
                      e.clientX < Number(e.currentTarget.dataset.x),
                    ),
                  );
                  expand(false);
                } else expand(!menu);
              }}
            >
              <ArrowsDownUp />
            </button>
          </div>
        )}
        {error && !panel && <span role="status">{error}</span>}
      </section>
      {panel === "post" && (
        <Panel title="Share a post" close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              act("publish", draft);
            }}
          >
            <label>
              Public city feed
              <select
                value={city}
                onChange={(e) => {
                  sessionStorage.setItem(
                    "jetgo-incoming",
                    new URLSearchParams({ ...draft, title: draft.name }),
                  );
                  chooseArea(e.target.value);
                }}
              >
                {cityNames.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            {["url", "name", "text", "photo"].map((k, i) => (
              <label key={k}>
                {
                  [
                    "Social or Cloudinary link",
                    "Title",
                    "Caption",
                    "Cover URL · Cloudinary or Unsplash",
                  ][i]
                }
                <input
                  type={i === 0 || i === 3 ? "url" : "text"}
                  required={i < 2}
                  maxLength={[500, 90, 350, 500][i]}
                  value={draft[k]}
                  onChange={(e) => edit({ ...draft, [k]: e.target.value })}
                />
              </label>
            ))}
            {media(draft.photo || draft.url).photo && (
              <img
                alt="Cover preview"
                src={media(draft.photo || draft.url).photo}
                referrerPolicy="no-referrer"
              />
            )}
            <p>
              Five public posts per day · 30 days in the feed. External reels
              open on their original site. Share only links intended for
              everyone.
            </p>
            <button className="primary" disabled={busy}>
              {user ? "Share to " + city : "Sign in to publish"}
            </button>
            <button
              type="button"
              className="plain"
              disabled={!/^https:\/\/[^\s]+$/i.test(draft.url)}
              onClick={() => {
                save(draft);
                close();
              }}
            >
              Save privately on this device
            </button>
            <button
              type="button"
              className="plain"
              disabled={!/^https:\/\/[^\s]+$/i.test(draft.url)}
              onClick={() => {
                if (addTrip(draft)) sessionStorage.removeItem("jetgo-incoming");
                else say("First-day notes are limited to 400 characters");
              }}
            >
              Add to trip draft
            </button>
            {user && (
              <details>
                <summary>Send privately to a friend</summary>
                <label>
                  Username
                  <input
                    value={recipient}
                    onChange={(e) => to(e.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className="plain"
                  disabled={
                    !recipient || busy || !/^https:\/\/[^\s]+$/i.test(draft.url)
                  }
                  onClick={async () => {
                    wait(true);
                    try {
                      await api("chat", {
                        room: "Direct",
                        action: "send",
                        handle: recipient.trim(),
                        city,
                        text: [draft.name, draft.url].filter(Boolean).join(" "),
                      });
                      close();
                      say("Message sent");
                    } catch (e) {
                      say(e.message);
                    } finally {
                      wait(false);
                    }
                  }}
                >
                  Send message
                </button>
              </details>
            )}
            {error && <p role="alert">{error}</p>}
          </form>
        </Panel>
      )}
      {panel === "comments" && p.handle && (
        <Panel title="Comments" close={close}>
          {p.comments.map((c, i) => (
            <p key={i}>
              <b>@{c.handle}</b> {c.body}
            </p>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              act("comment", { id: p.id, text: e.target.reply.value });
              e.target.reset();
            }}
          >
            <input
              name="reply"
              placeholder="Add a public comment"
              required
              maxLength={240}
            />
            <button className="primary">Reply</button>
          </form>
          <button onClick={() => act("report", { id: p.id })}>
            Report post
          </button>
          {(user?.user.handle === p.handle ||
            user?.user.role === "reviewer") && (
            <button onClick={() => act("remove", { id: p.id })}>
              Remove post
            </button>
          )}
          {error && <p>{error}</p>}
        </Panel>
      )}
    </>
  );
}
