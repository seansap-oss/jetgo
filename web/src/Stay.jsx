import React, { useState, useEffect, useRef } from "react";
import { api } from "./shared";
import { Language } from "./Talk";
import { ChatCircleDots, Bed, PaperPlaneTilt } from "@phosphor-icons/react";
const day = (n = 0) =>
  new Date(Date.now() + 28800000 + n * 86400000).toISOString().slice(0, 10);
export function RoomEditor({ p, edit }) {
  const rooms = p.rooms || [];
  return (
    <div className="cnRooms">
      <label>
        Staff languages and hours
        <input
          maxLength={120}
          value={p.languages || ""}
          placeholder="English 9–5, Mandarin 24h"
          onChange={(e) => edit({ ...p, languages: e.target.value })}
        />
      </label>
      <label>
        Facilities & services
        <input
          maxLength={220}
          value={p.amenities || ""}
          placeholder="Wi-Fi, luggage storage, pickup…"
          onChange={(e) => edit({ ...p, amenities: e.target.value })}
        />
      </label>
      {(["hotel", "bnb", "hostel"].includes(p.type) || rooms.length > 0) && (
        <>
          <h3>Rooms & beds · 房源</h3>
          <p>
            One unit per request. Include taxes and cancellation rules. Keep
            room order unchanged while stays are active.
          </p>
          {rooms.map((r, i) => (
            <div className="cnRoom" key={i}>
              <strong>Room type {i + 1}</strong>
              {Object.entries({
                name: "Room or bed",
                stock: "Units per night",
                rate: "CNY per night",
                guests: "Max guests",
                start: "First check-in",
                end: "Last checkout",
                terms: "Inclusions & cancellation terms",
              }).map(([k, label]) => {
                const num = ["rate", "stock", "guests"].includes(k);
                return (
                  <label key={k}>
                    {label}
                    <input
                      type={
                        num
                          ? "number"
                          : ["start", "end"].includes(k)
                            ? "date"
                            : "text"
                      }
                      min={num ? 1 : undefined}
                      maxLength={k === "terms" ? 160 : 60}
                      required
                      value={r[k]}
                      onChange={(e) =>
                        edit({
                          ...p,
                          rooms: rooms.map((x, j) =>
                            j === i
                              ? {
                                  ...x,
                                  [k]: num
                                    ? Number(e.target.value)
                                    : e.target.value,
                                }
                              : x,
                          ),
                        })
                      }
                    />
                  </label>
                );
              })}
              <button
                type="button"
                onClick={() =>
                  edit({ ...p, rooms: rooms.filter((_, n) => i !== n) })
                }
              >
                Remove type
              </button>
            </div>
          ))}
          {rooms.length < 6 && (
            <button
              type="button"
              onClick={() =>
                edit({
                  ...p,
                  rooms: [
                    ...rooms,
                    {
                      name: "",
                      rate: 180,
                      stock: 1,
                      guests: 2,
                      start: day(),
                      end: day(90),
                      terms: "",
                    },
                  ],
                })
              }
            >
              + Add a room or hostel bed
            </button>
          )}
        </>
      )}
    </div>
  );
}
export function RoomInfo({ p }) {
  return (
    <>
      {p.languages && <p>Staff languages · {p.languages}</p>}
      {p.amenities && <p>{p.amenities}</p>}
      {p.rooms?.map((r, i) => (
        <p key={i}>
          {r.name} · ¥{r.rate} · {r.guests} guests · {r.stock} units · {r.start}{" "}
          – {r.end} · {r.terms}
        </p>
      ))}
    </>
  );
}
export function Contact({ p, user, open, onThread, seed }) {
  const [notice, say] = useState(""),
    [busy, wait] = useState(false);
  async function start(e, room, slot) {
    e.preventDefault();
    if (!user) return open("Sign in");
    const { start, end, guests, body } = Object.fromEntries(
      new FormData(e.currentTarget),
    );
    wait(true);
    say("");
    try {
      const result = await api("desk", {
        action: "start",
        listing: p.id,
        body,
        stay: room
          ? { ...room, start, end, guests: Number(guests), slot }
          : undefined,
      });
      onThread(result);
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="cnContact">
      {p.languages && <p>Languages · {p.languages} (self-reported)</p>}
      <p>{p.amenities}</p>
      {p.rooms?.map((r, i) => (
        <details key={i}>
          <summary>
            <Bed /> {r.name} · ¥{r.rate} / night
          </summary>
          <p>
            Up to {r.guests} guests · {r.start} – {r.end}
          </p>
          <p>{r.terms}</p>
          <form onSubmit={(e) => start(e, r, i)}>
            <div className="cnPair">
              <label>
                Check-in
                <input
                  name="start"
                  type="date"
                  required
                  min={r.start > day() ? r.start : day()}
                  max={r.end}
                  defaultValue={
                    seed?.date || (r.start > day() ? r.start : day())
                  }
                />
              </label>
              <label>
                Checkout
                <input
                  name="end"
                  type="date"
                  required
                  min={r.start}
                  max={r.end}
                  defaultValue={seed?.end}
                />
              </label>
            </div>
            <label>
              Guests
              <input
                name="guests"
                type="number"
                required
                min={1}
                max={r.guests}
                defaultValue={seed?.adults || 1}
              />
            </label>
            <label>
              Arrival time or question
              <input name="body" maxLength={500} />
            </label>
            <small>
              Test request for one unit. Use fictional details. No charge. Wait
              for host confirmation.
            </small>
            <button className="primary" disabled={busy}>
              Request stay
            </button>
          </form>
        </details>
      ))}
      <details>
        <summary>
          <ChatCircleDots /> Message business
        </summary>
        <form onSubmit={(e) => start(e)}>
          <textarea
            name="body"
            required
            maxLength={600}
            placeholder="Ask about hours, pickup or availability…"
            aria-label="Business question"
          />
          <button className="primary" disabled={busy}>
            Send question
          </button>
        </form>
      </details>
      <p role="status">{notice}</p>
    </section>
  );
}
export function Inbox({ user, open, initial, features, lang, setLang }) {
  const [rows, put] = useState([]),
    [thread, show] = useState(initial || null),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    [draft, set] = useState(""),
    [translation, write] = useState({}),
    [help, ask] = useState(false);
  const seq = useRef(0),
    focus = thread?.id,
    locked = useRef(false);
  locked.current = busy;
  async function run(action, data = {}, quiet = false) {
    const n = ++seq.current;
    if (!quiet) {
      wait(true);
      say("");
    }
    try {
      const r = await api("desk", { action, id: focus, ...data });
      if (seq.current !== n) return;
      if (action === "list") put(r);
      else {
        show(r);
        if (action !== "read") {
          set("");
          ask(false);
        }
      }
    } catch (e) {
      if (seq.current === n) say(e.message);
    } finally {
      if (!quiet) wait(false);
    }
  }
  useEffect(() => {
    if (!user) return;
    const refresh = () => run(focus ? "read" : "list", {}, true);
    refresh();
    const timer = setInterval(() => {
      if (!document.hidden && !locked.current) refresh();
    }, 30000);
    return () => {
      clearInterval(timer);
      seq.current++;
    };
  }, [focus, user?.user?.id]);
  async function translate(text, id, fromMandarin) {
    if (!confirm("Send only this text to approved free AI services for translation?\n" + text))
      return;
    wait(true);
    try {
      const copy = await api("translate", {
        text,
        lang,
        fromMandarin,
        consent: true,
      });
      write((t) => ({ ...t, [id]: copy }));
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  if (!user)
    return (
      <button className="primary" onClick={() => open("Sign in")}>
        Sign in to see private messages
      </button>
    );
  const guest = thread?.as === "Guest",
    stay = thread?.stay;
  const actions = guest
    ? {
        Pending: ["Withdrawn"],
        Confirmed: ["Cancellation requested"],
        Open: ["Closed"],
      }
    : {
        Pending: ["Confirmed", "Declined"],
        "Cancellation requested": ["Cancelled", "Confirmed"],
        Open: ["Closed"],
      };
  return (
    <div className="cnInbox">
      <p role="status">{msg}</p>
      <fieldset disabled={busy}>
        {!thread ? (
          <>
            <div className="cnLine">
              <h2>Messages & stays</h2>
              <button onClick={() => run("list")}>Refresh</button>
            </div>
            <p>
              Private messages refresh every 30 seconds while open. Never share
              passwords, identity documents or payment details.
            </p>
            {rows.map((r) => (
              <button
                key={r.id}
                className="cnTicket"
                onClick={() => run("read", { id: r.id })}
              >
                <span>
                  {r.title} · {r.kind}
                  <small>
                    {r.stay?.start || new Date(r.updated).toLocaleDateString()}{" "}
                    · {r.as} · #{r.id.slice(0, 6)}
                  </small>
                </span>
                <b>{r.status}</b>
              </button>
            ))}
            {!rows.length && <p>No conversations yet.</p>}
            {user.user.role !== "reviewer" && (
              <button onClick={() => ask(!help)}>Contact Jetgo support</button>
            )}
          </>
        ) : (
          <>
            <div className="cnLine">
              <button
                onClick={() => {
                  show(null);
                  set("");
                  write({});
                }}
              >
                ← Inbox
              </button>
              <button onClick={() => run("read")}>Refresh</button>
            </div>
            <h2>{thread.title}</h2>
            <p>
              {thread.kind} · #{focus.slice(0, 6)} · <b>{thread.status}</b>
            </p>
            {stay && (
              <div className="cnRoom">
                {stay.name} · {stay.guests} guests · ¥{stay.total} total
                <p>
                  {stay.start} → {stay.end}
                </p>
                {stay.city} · {stay.address}
                <p>{stay.terms}</p>
                <small>
                  Request recorded in Jetgo. No payment or external reservation.
                </small>
              </div>
            )}
            <div className="cnTools">
              {actions[thread.status]?.map((status) => (
                <button
                  key={status}
                  onClick={() => {
                    if (confirm("Set status to " + status + "?"))
                      run("update", { status });
                  }}
                >
                  {
                    {
                      Confirmed:
                        thread.status === "Pending"
                          ? "Confirm stay"
                          : "Keep confirmed",
                      Declined: "Decline",
                      Withdrawn: "Withdraw request",
                      "Cancellation requested": "Request cancellation",
                      Cancelled: "Accept cancellation",
                      Closed: "Close conversation",
                    }[status]
                  }
                </button>
              ))}
            </div>
            {features.ai && <Language lang={lang} set={setLang} reverse />}
            <div className="cnLog" key={focus}>
              {thread.messages
                .slice()
                .reverse()
                .map((m) => (
                  <article
                    className={m.side === thread.as ? "own" : ""}
                    key={m.id}
                  >
                    <small>
                      {m.side} · {new Date(m.stamp).toLocaleString()}
                    </small>
                    <p>{m.body}</p>
                    {features.ai && (
                      <>
                        <button onClick={() => translate(m.body, m.id, true)}>
                          中文 → {lang}
                        </button>{" "}
                        <button onClick={() => translate(m.body, m.id, false)}>
                          → 中文
                        </button>
                        <p>{translation[m.id]}</p>
                      </>
                    )}
                  </article>
                ))}
            </div>
          </>
        )}
        {(help || (thread && actions[thread.status])) && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(help ? "start" : "post", { body: draft, support: help });
            }}
          >
            <textarea
              required
              maxLength={600}
              value={draft}
              onChange={(e) => set(e.target.value)}
              placeholder={
                help
                  ? "How can we help? Replies may take time."
                  : "Write a reply…"
              }
              aria-label="Your message"
            />
            <button className="primary">
              <PaperPlaneTilt /> Send message
            </button>
          </form>
        )}
      </fieldset>
    </div>
  );
}
