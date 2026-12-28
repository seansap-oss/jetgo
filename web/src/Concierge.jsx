import { useJourney } from "./Journey";
import { breakfast } from "../../modules/journey/local.mjs";
import React, { useState, useEffect, useRef } from "react";
import {
  ChatCircleDots,
  X,
  PaperPlaneTilt,
  MapPin,
} from "@phosphor-icons/react";
import {
  collection,
  topicFor,
  searchUrl,
  localHour,
} from "../../modules/journey/local.mjs";
import { api } from "./shared";
import { locate } from "../../modules/journey/arrival.mjs";
import { cityOf } from "../../modules/journey/china.mjs";
import { distance } from "../../modules/journey/atlas.mjs";
export function Concierge({
  city,
  chooseArea,
  open,
  user,
  lang,
  select,
  profiles,
  offers,
  go,
  page,
}) {
  const [shown, show] = useState(false),
    [value, type] = useState(""),
    [messages, set] = useState([]),
    [busy, wait] = useState(false),
    [online, enable] = useState(false),
    [wiki, search] = useState(false),
    [gps, loc] = useState(null),
    [status, say] = useState("");
  const journey = useJourney();
  const bottom = useRef();
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages, busy, shown]);
  useEffect(() => {
    show(false);
  }, [page]);
  const hour = localHour(city);
  function nearby() {
    if (!navigator.geolocation) return say("Location unavailable.");
    say("Checking nearby places…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const xy = [coords.latitude, coords.longitude],
          match = locate(xy, coords.accuracy);
        if (!match) return say("Choose a destination manually.");
        if (cityOf(match.id) !== city) {
          chooseArea(match.id);
          go("Explore");
          return;
        }
        loc(xy);
        say("Sorting by distance. Your coordinates stay on this device.");
      },
      () => say("Location unavailable. Using your selected city."),
      { timeout: 9000 },
    );
  }
  async function send(raw) {
    const q = raw.trim();
    if (!q || busy) return;
    const topic = /завтрак|早餐|อาหารเช้า/.test(q) ? "Food" : topicFor(q),
      items = collection(city);
    const exact = items.find((x) =>
      q.toLowerCase().includes(x.name.toLowerCase()),
    );
    const morning = /breakfast|завтрак|早餐|อาหารเช้า/i.test(q);
    const relevant = exact
      ? [exact]
      : items
          .filter((p) => p.category === topic)
          .sort((a, b) =>
            gps
              ? (distance(gps, a.point) ?? Infinity) -
                (distance(gps, b.point) ?? Infinity)
              : 0,
          );
    const category = morning ? "Food" : exact?.category || topic;
    journey?.record(
      "Search · " +
        city +
        " · " +
        (exact?.name || (morning ? "Breakfast" : category)),
    );
    const partners = profiles
      .filter(
        (p) =>
          (({
            hotel: "Stays",
            hostel: "Stays",
            cafe: "Food",
            food: "Food",
            street: "Food",
            park: "Parks",
          })[p.type] || "Sights") === category,
      )
      .map((p) => ({ ...p, km: gps ? distance(gps, p.point) : null }))
      .sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity));
    const picks = [
      ...partners.map((p) => ({
        name:
          (p.sponsored ? "Sponsored · " : "") +
          p.name +
          (p.km != null ? " · " + p.km.toFixed(1) + " km" : ""),
        url: searchUrl(city, p.name),
      })),
      ...(morning
        ? /western/i.test(q)
          ? [
              {
                name: "Western breakfast · map search",
                url: searchUrl(city, "Western breakfast cafe"),
              },
            ]
          : breakfast(city)
        : relevant.map((p) => ({ name: p.name, url: p.externalUrl }))),
    ].slice(0, 4);
    const deals = offers
      .filter(
        (o) =>
          (category === "Food" &&
            (!morning || o.category === "breakfast") &&
            ["breakfast", "restaurant", "bar"].includes(o.category)) ||
          (category === "Stays" && o.category === "hotel"),
      )
      .slice(0, 2);
    if (category !== "All") select(exact?.name || category, category);
    const row = {
      q,
      picks,
      deals,
      text:
        category === "All"
          ? ""
          : picks.length
            ? "Ideas in " + city + " · Check hours before visiting."
            : "Explore " + category.toLowerCase() + " around " + city + ".",
      category,
    };
    const save = () => set([...messages.slice(-9), { ...row }]);
    type("");
    save();
    if (!online) {
      if (!row.text)
        row.text =
          "Turn on Ask AI for general questions or choose a topic below.";
      save();
      return;
    }
    if (!user) {
      row.text += " Sign in to ask AI.";
      save();
      return;
    }
    wait(true);
    try {
      let reference = "";
      if (wiki) {
        try {
          const response = await fetch(
            "https://en.wikipedia.org/w/api.php?origin=*&action=query&format=json&list=search&srlimit=2&srsearch=" +
              encodeURIComponent(q),
            { credentials: "omit", signal: AbortSignal.timeout(4500) },
          );
          const results = (await response.json()).query.search;
          row.refs = results.map((s) => ({
            name: s.title,
            url: "https://en.wikipedia.org/?curid=" + s.pageid,
          }));
          reference = results
            .map((s) => s.title + " " + s.snippet.replace(/<[^>]+>/g, ""))
            .join(" ")
            .slice(0, 175);
        } catch {
          row.searchError = true;
        }
      }
      const previous = messages.at(-1);
      const context =
        (reference ? "Wikipedia: " + reference + "\n" : "") +
        (previous ? "Previous: " + previous.q + " " + previous.text : "");
      const body = "Question: " + q + "\n";
      row.text = await api("concierge", {
        text: body + context.slice(0, 600 - body.length),
        consent: true,
        city,
        lang,
      });
    } catch (e) {
      row.text = e.message;
    } finally {
      wait(false);
      save();
    }
  }
  return (
    <aside className="tripConcierge">
      {shown ? (
        <div
          className="askPanel"
          role="dialog"
          aria-label="Ask jetgo"
          onKeyDown={(e) => {
            if (e.key === "Escape") show(false);
          }}
        >
          <header>
            <div>
              <b>Ask jetgo</b>
              <br />
              <small>{city}</small>
            </div>
            <button aria-label="Close chat" onClick={() => show(false)}>
              <X />
            </button>
          </header>
          <div className="askLog" aria-live="polite">
            <strong>What are you planning to do today?</strong>
            <button onClick={nearby}>
              <MapPin /> Use my location
            </button>
            <small>{status}</small>
            <div className="jgTools">
              {["Local breakfast", "Western breakfast"].map((v) => (
                <button key={v} disabled={busy} onClick={() => send(v)}>
                  {v}
                </button>
              ))}
              <button onClick={() => journey.launch(5, "food", city)}>
                Food card
              </button>
            </div>
            {messages.map((m, i) => (
              <div key={i}>
                <p className="askMine" dir="auto">
                  {m.q}
                </p>
                <p dir="auto">{m.text}</p>
                {m.deals.map((o) => (
                  <button
                    key={o.id}
                    onClick={() => {
                      show(false);
                      open("Reserve", o);
                    }}
                  >
                    Offer · {o.venue} · {o.versions[0].title}
                  </button>
                ))}
                {m.picks.map((p) => (
                  <a key={p.url} target="_blank" rel="noreferrer" href={p.url}>
                    {p.name} ↗
                  </a>
                ))}
                {m.category !== "All" && (
                  <>
                    <a
                      target="_blank"
                      rel="noreferrer"
                      href={searchUrl(city, m.category)}
                    >
                      Find {m.category.toLowerCase()} on map ↗
                    </a>
                    <button
                      onClick={() => {
                        select(m.category, m.category);
                        go("Explore");
                        show(false);
                      }}
                    >
                      Show in Explore
                    </button>
                  </>
                )}
                {m.refs?.map((r) => (
                  <a key={r.url} target="_blank" rel="noreferrer" href={r.url}>
                    Wikipedia · {r.name}
                  </a>
                ))}
                {m.searchError && (
                  <small>
                    Search unavailable. Answer uses model knowledge.
                  </small>
                )}
              </div>
            ))}
            <div ref={bottom}>{busy && "Thinking…"}</div>
          </div>
          <div className="askChoices">
            {[
              hour < 11 ? "Breakfast" : "I’m hungry",
              "Markets",
              "Parks",
              "Hotels",
            ].map((t) => (
              <button key={t} disabled={busy} onClick={() => send(t)}>
                {t}
              </button>
            ))}
          </div>
          {user ? (
            <label>
              <input
                type="checkbox"
                checked={online}
                onChange={(e) => enable(e.target.checked)}
              />{" "}
              Ask AI · uses free allowance
            </label>
          ) : (
            <button
              onClick={() => {
                show(false);
                open("Sign in");
              }}
            >
              Sign in to ask AI
            </button>
          )}
          {online && (
            <>
              <label>
                <input
                  type="checkbox"
                  checked={wiki}
                  onChange={(e) => search(e.target.checked)}
                />{" "}
                Search Wikipedia too
              </label>
              <small>
                Send question, city and recent context to approved AI. Search
                shares the question with Wikipedia. No live prices or charges.
              </small>
            </>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(value);
            }}
          >
            <input
              dir="auto"
              maxLength={540}
              placeholder={
                online ? "Ask anything…" : "Find food, hotels, parks…"
              }
              value={value}
              onChange={(e) => type(e.target.value)}
            />
            <button aria-label="Send question" disabled={busy || !value.trim()}>
              <PaperPlaneTilt />
            </button>
          </form>
        </div>
      ) : (
        <button
          className="askOrb"
          aria-label="Ask jetgo"
          onClick={() => show(true)}
        >
          <ChatCircleDots weight="fill" />
        </button>
      )}
    </aside>
  );
}
