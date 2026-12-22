import { guideFor } from "../../modules/journey/markets.mjs";
import React, { useState, useEffect, useRef } from "react";
import {
  Chats,
  PaperPlaneRight,
  MapPin,
  ShoppingBag,
  UsersThree,
  ShieldCheck,
} from "@phosphor-icons/react";
import { api, time } from "./shared";
import { Mic, Language } from "./Talk";
function Foreground({ share }) {
  const [running, enable] = useState(false),
    [status, update] = useState("");
  useEffect(() => {
    if (!running) return;
    let ended = false,
      last = 0;
    const stop = () => {
      ended = true;
      enable(false);
      update(
        "Updates stopped. The last snapshot remains until expiry or revocation.",
      );
    };
    const hidden = () => {
      if (document.hidden) stop();
    };
    const timeout = setTimeout(
      stop,
      Math.min(3600000, Math.max(0, share.until - Date.now())),
    );
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", stop);
    const watcher = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (
          ended ||
          document.hidden ||
          Date.now() >= share.until ||
          Date.now() - last < 30000
        )
          return;
        last = Date.now();
        api("buddy", {
          action: "update",
          id: share.id,
          point: {
            lat: +coords.latitude.toFixed(3),
            lng: +coords.longitude.toFixed(3),
          },
        })
          .then(() => {
            if (!ended) update("Latest update sent. Coordinates are rounded.");
          })
          .catch(stop);
      },
      stop,
      { maximumAge: 0, timeout: 30000 },
    );
    return () => {
      ended = true;
      navigator.geolocation.clearWatch(watcher);
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", stop);
      clearTimeout(timeout);
    };
  }, [running, share.id, share.until]);
  if (!navigator.geolocation) return null;
  return (
    <div>
      <button
        className="quiet"
        onClick={() => {
          if (running) {
            enable(false);
            update("Paused. The last snapshot stays visible.");
            return;
          }
          if (
            confirm(
              "Update your approximate location for @" +
                share.recipient +
                " while this page is visible? Updates stop when you leave, hide this tab, reach expiry or after one hour. The last snapshot stays visible until you revoke it or it expires.",
            )
          ) {
            enable(true);
            update("Updating location for @" + share.recipient);
          }
        }}
      >
        {running ? "Pause location updates" : "Update while visible"}
      </button>
      <small role="status">{status}</small>
    </div>
  );
}
function Panel({ mode, user, lang, setLang, features, city }) {
  const guide = guideFor(city);
  const [data, show] = useState(null),
    [room, switchRoom] = useState(city),
    [handle, target] = useState(""),
    [contact, setContact] = useState(""),
    [message, type] = useState(""),
    [notice, say] = useState(""),
    [busy, set] = useState(false),
    [point, place] = useState(null),
    [now, tick] = useState(Date.now());
  const active = useRef(0),
    locked = useRef(false),
    name = user.user.handle,
    shop = user.user.role === "merchant";
  async function load(details = {}, silent = false) {
    if (locked.current) return;
    if (!silent) {
      locked.current = true;
      set(true);
      say("");
    }
    const seq = ++active.current;
    try {
      const result = await api(mode, { room, handle, city, ...details });
      if (seq !== active.current) return;
      if (details.action === "block" || details.action === "unblock") {
        show(null);
        switchRoom(city);
        target("");
        show(await api("chat", { room: city, city }));
      } else show(result);
      if (details.action === "report") say("Report recorded for local review.");
      if (details.action === "send") type("");
      if (details.action === "share") {
        place(null);
        say("Shared a single snapshot. No live tracking.");
      }
      return true;
    } catch (e) {
      if (seq === active.current) {
        say(e.message);
        if (!details.action) show(null);
      }
    } finally {
      if (!silent) {
        locked.current = false;
        set(false);
      }
    }
  }
  useEffect(() => {
    show(null);
    say("");
    const read = () => {
      if (!document.hidden && (room !== "Direct" || handle)) load({}, true);
    };
    read();
    document.addEventListener("visibilitychange", read);
    const timer = setInterval(read, 15000),
      second = setInterval(() => tick(Date.now()), 1000);
    return () => {
      active.current++;
      document.removeEventListener("visibilitychange", read);
      clearInterval(timer);
      clearInterval(second);
    };
  }, [room, handle, mode]);
  function locate() {
    if (!navigator.geolocation)
      return say("Location unavailable. Share a message instead.");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        place({
          lat: +coords.latitude.toFixed(3),
          lng: +coords.longitude.toFixed(3),
        }),
      () => say("Location unavailable. You can still send a check-in."),
      { timeout: 10000 },
    );
  }
  return (
    <section className="panel">
      {mode === "chat" && (
        <>
          <div className="switches">
            {[city, "Insiders", "Direct"].map((v) => (
              <button
                key={v}
                aria-pressed={room === v}
                disabled={busy}
                onClick={() => {
                  show(null);
                  switchRoom(v);
                  target("");
                  type("");
                }}
              >
                {v}
              </button>
            ))}
          </div>
          {room === "Direct" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                target(contact.trim());
                type("");
              }}
            >
              <label>
                Other member’s username
                <input
                  required
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                />
              </label>
              <button className="quiet">Open chat</button>
            </form>
          )}
          {data?.contacts?.length > 0 && (
            <div className="chips">
              Replies{" "}
              {data.contacts.map((p) => (
                <button
                  key={p.handle}
                  onClick={() => {
                    switchRoom("Direct");
                    target(p.handle);
                    setContact(p.handle);
                    type("");
                  }}
                >
                  {p.handle}
                </button>
              ))}
            </div>
          )}
          {data && (
            <>
              <div className="row">
                <h3>
                  {handle
                    ? "@" + handle
                    : room === city
                      ? "City chat"
                      : "Premium group"}
                </h3>
                <small>
                  {data.left} of {data.limit} left today
                </small>
              </div>
              <div className="feed">
                {data.list.length === 0 && (
                  <p>No messages yet. Try sharing a breakfast tip.</p>
                )}
                {data.list.map((m) => (
                  <div className={m.handle === name ? "mine" : ""} key={m.id}>
                    <small>
                      @{m.handle} · {time(m.stamp)}
                    </small>
                    <p dir="auto">
                      {m.body.split(/(https:\/\/[^\s]+)/g).map((s, i) =>
                        i % 2 ? (
                          <a key={i} href={s} target="_blank" rel="noreferrer">
                            {s}
                          </a>
                        ) : (
                          s
                        ),
                      )}
                    </p>
                    {m.handle !== name && (
                      <>
                        <button
                          onClick={() => load({ action: "report", id: m.id })}
                        >
                          Report
                        </button>{" "}
                        <button
                          onClick={() =>
                            load({ action: "block", handle: m.handle })
                          }
                        >
                          Block
                        </button>
                      </>
                    )}
                  </div>
                ))}
              </div>
              {(!shop || room === "Direct") && (
                <>
                  <textarea
                    dir="auto"
                    maxLength="500"
                    placeholder="Write a message"
                    value={message}
                    disabled={busy}
                    onChange={(e) => type(e.target.value)}
                  />
                  <details>
                    <summary>Dictate a draft</summary>
                    <Language lang={lang} set={setLang} />
                    <Mic lang={lang} onText={type} />
                  </details>
                  {features.translate && (
                    <button
                      className="quiet"
                      disabled={busy || !message.trim() || message.length > 400}
                      onClick={async () => {
                        if (
                          !confirm(
                            "Send this draft to approved free AI services for translation? You can edit the result before sending to the room.",
                          )
                        )
                          return;
                        set(true);
                        try {
                          const translated = guide
                            ? (
                                await api("interpret", {
                                  text: message,
                                  lang,
                                  target: guide.langCode.split("-")[0],
                                  reference: "",
                                  consent: true,
                                })
                              ).translation
                            : await api("translate", {
                                text: message,
                                lang,
                                consent: true,
                              });
                          type(translated);
                          say("Review the translated draft before sending.");
                        } catch (e) {
                          say(e.message);
                        } finally {
                          set(false);
                        }
                      }}
                    >
                      Translate draft to {guide?.language || "Mandarin"}
                    </button>
                  )}
                  <button
                    className="primary"
                    disabled={busy || !message.trim() || data.left <= 0}
                    onClick={() => load({ action: "send", text: message })}
                  >
                    <PaperPlaneRight />
                    Send to {handle || room}
                  </button>
                </>
              )}
              {data.blocked.map((p) => (
                <button
                  key={p.handle}
                  className="quiet"
                  onClick={() => load({ action: "unblock", handle: p.handle })}
                >
                  Unblock {p.handle}
                </button>
              ))}
            </>
          )}
        </>
      )}
      {mode === "buddy" && (
        <>
          <h2>Send a check-in</h2>
          <p>
            Send a snapshot to one traveler. You can separately enable updates
            while this page is visible. Phone activity is never shared.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.target,
                d = Object.fromEntries(new FormData(form));
              if (
                !confirm(
                  "Share " +
                    (point
                      ? "your approximate location and message"
                      : "your message") +
                    " with @" +
                    d.handle +
                    " for " +
                    d.minutes +
                    " minutes?",
                )
              )
                return;
              if (
                await load({
                  action: "share",
                  ...d,
                  minutes: +d.minutes,
                  point,
                })
              )
                form.reset();
            }}
          >
            <label>
              Traveler username
              <input name="handle" required maxLength="40" />
            </label>
            <label>
              Message
              <input
                name="note"
                required
                maxLength="140"
                defaultValue="I’ve arrived safely."
              />
            </label>
            <label>
              Visible for
              <select name="minutes" defaultValue="5">
                {[
                  [1, "1 minute"],
                  [5, "5 minutes"],
                  [60, "1 hour"],
                  [1440, "24 hours"],
                  [43200, "30 days"],
                  [525600, "365 days"],
                ].map(([n, text]) => (
                  <option key={n} value={n}>
                    {text}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="quiet"
              type="button"
              onClick={() => (point ? place(null) : locate())}
            >
              <MapPin />
              {point ? "Remove coordinates" : "Attach approximate location"}
            </button>
            {point && (
              <p>
                Preview · {point.lat}, {point.lng} · rounded to three decimals
              </p>
            )}
            <p>
              Recipients may copy the snapshot before you revoke it. A new
              update replaces the previous one for this person.
            </p>
            <button disabled={busy} className="primary">
              Review & share
            </button>
          </form>
          <h3>Active check-ins</h3>
          {!(data || []).some((x) => x.until > now) && (
            <p>No current check-ins.</p>
          )}
          {(data || [])
            .filter((x) => x.until > now)
            .map((s) => (
              <div className="notice" key={s.id}>
                <b>
                  {s.sender === name
                    ? "To @" + s.recipient
                    : "From @" + s.sender}
                </b>
                <p>{s.note}</p>
                {s.lat !== null && (
                  <>
                    <a
                      href={
                        "https://api.map.baidu.com/marker?" +
                        new URLSearchParams({
                          location: s.lat + "," + s.lng,
                          coord_type: "wgs84",
                          title: "jetgo",
                          content: "Shared location",
                          output: "html",
                          src: "webapp.jetgo.travel",
                        })
                      }
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open in Baidu Maps ↗
                    </a>
                    <a
                      href={
                        "https://www.google.com/maps/search/?api=1&query=" +
                        s.lat +
                        "," +
                        s.lng
                      }
                      target="_blank"
                      rel="noreferrer"
                    >
                      {s.lat}, {s.lng} · Open in Google Maps ↗
                    </a>
                  </>
                )}
                <p>
                  Last update {time(s.stamp)} · expires {time(s.until)}{" "}
                  (Shanghai)
                </p>
                {s.sender === name && s.lat !== null && (
                  <Foreground share={s} />
                )}
                <button
                  className="danger"
                  onClick={() => load({ action: "stop", id: s.id })}
                >
                  {s.sender === name ? "Stop sharing" : "Dismiss"}
                </button>
              </div>
            ))}
        </>
      )}
      {mode === "board" && (
        <>
          <h2>Traveler exchange</h2>
          <p>
            {city} only · List useful secondhand travel items for seven days.
            Demo listings only. No payments, tickets, documents or regulated
            goods.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = e.target,
                d = Object.fromEntries(new FormData(f));
              if (
                await load({ action: "post", name: d.title, price: +d.price })
              )
                f.reset();
            }}
          >
            <label>
              Item and condition
              <input
                required
                name="title"
                maxLength="100"
                placeholder="Folding umbrella · used once"
              />
            </label>
            <label>
              Price in CNY · 0 for free
              <input name="price" type="number" min="0" max="5000" required />
            </label>
            <button disabled={busy} className="primary">
              List item
            </button>
          </form>
          {(data || []).map((o) => (
            <div className="notice" key={o.id}>
              <b>
                {o.name} · {o.price ? "¥" + o.price : "Free"}
              </b>
              <p>
                @{o.handle} · {time(o.stamp)}
              </p>
              {o.handle === name ? (
                <button onClick={() => load({ action: "remove", id: o.id })}>
                  Remove listing
                </button>
              ) : (
                <small>Ask the seller in city chat or use Direct.</small>
              )}
            </div>
          ))}
        </>
      )}
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
    </section>
  );
}
export function Community({
  user,
  open,
  lang,
  setLang,
  features,
  city,
  changeCity,
}) {
  const [mode, choose] = useState("chat");
  return (
    <div className="workspace">
      <button className="link" onClick={() => open("Businesses")}>
        Find local businesses in {city} ↗
      </button>
      <div className="pageTitle">
        <div>
          <small>
            {city} · {guideFor(city)?.name || "China"}
          </small>
          <h1>Travel together</h1>
          <button className="link" onClick={changeCity}>
            Change city
          </button>
        </div>
      </div>
      <div className="split">
        <aside>
          <section className="panel routes">
            {[
              [Chats, "chat", "Group & direct chat"],
              [ShieldCheck, "buddy", "Travel buddy"],
              [ShoppingBag, "board", "Traveler exchange"],
            ].map(([Icon, id, label]) => (
              <button
                key={id}
                aria-pressed={mode === id}
                disabled={user?.user.role === "merchant" && id !== "chat"}
                onClick={() => choose(id)}
              >
                <Icon />
                {label}
              </button>
            ))}
          </section>
          <section className="panel">
            <button className="quiet" onClick={() => open("Share a post")}>
              Share a post
            </button>
            <h3>Traveler plans</h3>
            <p>Free · 10 city or direct messages daily</p>
            <p>Plus · 50 and direct messaging</p>
            <p>Premium · 200 and the Insiders group</p>
            <p>Custom · 500 daily</p>
            <small>
              No charges. Plans are assigned by a local operator. Daily limits
              reset at midnight in China. Block unwanted contacts in chat.
            </small>
          </section>
        </aside>
        {user && user.user.role !== "reviewer" ? (
          <Panel
            key={user.user.id + mode + city}
            {...{ user, mode, lang, setLang, features, city }}
          />
        ) : (
          <section className="panel">
            <h2>Meet other travelers</h2>
            <p>
              Use a traveler account to join the {city} conversation. Keep
              personal information out of public rooms. Messages are stored for
              up to 30 days.
            </p>
            {!user && (
              <button className="primary" onClick={() => open("Sign in")}>
                Sign in to continue
              </button>
            )}
          </section>
        )}
      </div>
      <p>
        Local demo only. Use fictional data. Chat is not encrypted end to end.
        This is not an emergency monitoring service.
      </p>
    </div>
  );
}
