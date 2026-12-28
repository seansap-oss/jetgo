import { Pack } from "./Pack";
import { Tools } from "./Journey";
import { Gateway } from "./Regions";
import React, { useState, useEffect, useRef } from "react";
import {
  AirplaneLanding,
  WifiHigh,
  IdentificationCard,
  Suitcase,
  Bed,
  Taxi,
  ForkKnife,
  Compass,
  Check,
  CaretDown,
  X,
  ShareNetwork,
  Translate,
  SpeakerHigh,
  MapPin,
  ArrowRight,
} from "@phosphor-icons/react";
import { gateways } from "../../modules/journey/arrival.mjs";
import {
  iso,
  entry,
  phrases,
  rides,
  tastes,
  budgets,
  interests,
  makeTrip,
  sharePath,
} from "../../modules/journey/landing.mjs";
import { guideFor, cityNames } from "../../modules/journey/markets.mjs";
import { localDate } from "../../modules/journey/landing.mjs";
import { directions } from "../../modules/journey/atlas.mjs";
import { api } from "./shared";
import "./landing.css";

const steps = [
  ["Get connected", WifiHigh],
  ["Immigration", IdentificationCard],
  ["Bags & customs", Suitcase],
  ["Your hotel", Bed],
  ["Getting there", Taxi],
  ["Find food", ForkKnife],
  ["Plan your stay", Compass],
];
const regions =
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(
    " ",
  );
function Pick({ label, value, options, change }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => change(e.target.value)}>
        {options.map((x) => (
          <option value={x} key={x}>
            {x}
          </option>
        ))}
      </select>
    </label>
  );
}
function link(url, label) {
  return (
    <a href={url} target="_blank" rel="noreferrer">
      {label} ↗
    </a>
  );
}
export function Landing({
  city,
  shared,
  owner,
  lang,
  user,
  features,
  speak,
  close,
  change,
  book,
  translate,
  plan,
  onAirport,
  hotel,
  draft,
}) {
  const ref = useRef(),
    body = useRef(),
    guide = guideFor(city),
    country = iso(city);
  const [code, setCode] = useState(
    () => shared?.port || localStorage.getItem("jetgo-port-" + city),
  );
  const ports = gateways(city, code, true),
    port = ports[0],
    key = "jetgo-landing-" + owner + "-" + city + "-" + port.code;
  const [p, set] = useState(() => {
    const base = {
      done: [],
      ride: rides[0],
      taste: tastes[0],
      budget: budgets[0],
      days: 3,
      likes: [],
      to: city,
      start: localDate(city),
      bag: "Waiting for bags",
      hotel: hotel || "",
      idea: "",
    };
    try {
      return {
        ...base,
        ...(shared || JSON.parse(localStorage.getItem(key) || "{}")),
        ...(!shared && draft.current?.key === key ? draft.current.value : {}),
      };
    } catch {
      return base;
    }
  });
  const [passport, setPassport] = useState(""),
    [origin, setOrigin] = useState("");
  const [active, show] = useState(() =>
      steps.findIndex((_, i) => !p.done.includes(i)),
    ),
    [status, say] = useState(""),
    [question, ask] = useState(""),
    [answer, reply] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  useEffect(() => {
    body.current.scrollTop = 0;
    if (typeof active === "number" && active >= 0)
      body.current
        .querySelector("[aria-expanded=true]")
        ?.scrollIntoView({ block: "start" });
  }, [active]);
  function patch(fields) {
    const next = { ...p, ...fields };
    set(next);
    if (!shared)
      try {
        draft.current = { key, value: { hotel: next.hotel, idea: next.idea } };
        const saved = { ...next };
        delete saved.hotel;
        delete saved.idea;
        localStorage.setItem(key, JSON.stringify(saved));
      } catch {
        say("Storage unavailable. Progress stays open here.");
      }
  }
  function finish(i) {
    const done = [...new Set([...p.done, i])];
    patch({ done });
    show(steps.findIndex((_, n) => !done.includes(n)));
  }
  function panel(v) {
    say("");
    show(active === v ? -1 : v);
  }
  function pick(label, field, options) {
    return (
      <Pick
        {...{ label, options }}
        value={p[field]}
        change={(v) => patch({ [field]: v })}
      />
    );
  }
  const [form, tip, url, visa] = entry[country];
  const lookup = (term) =>
    country === "CN"
      ? directions(p.to, term).AMap
      : "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent(term + " " + p.to);
  const route =
    country === "CN"
      ? directions(p.to, p.hotel || p.to, "car").Baidu
      : "https://www.google.com/maps/dir/?api=1&destination=" +
        encodeURIComponent((p.hotel + " " + p.to).trim()) +
        "&dir_action=navigate&travelmode=" +
        (p.ride === rides[0] || p.ride === rides[1] ? "transit" : "driving");
  const share =
    location.origin + location.pathname + sharePath(city, port.code, p);
  const title = "jetgo · " + city + " → " + p.to + " · " + p.days + " days";
  const encoded = encodeURIComponent(title + " " + share);
  const names = new Intl.DisplayNames([lang], { type: "region" });
  function regionField(label, value, select) {
    return (
      <label>
        {label}
        <select value={value} onChange={(e) => select(e.target.value)}>
          <option value="">Choose a country or region</option>
          {regions
            .map((c) => [c, names.of(c)])
            .sort((a, b) => a[1].localeCompare(b[1]))
            .map(([c, n]) => (
              <option key={c} value={c}>
                {n}
              </option>
            ))}
        </select>
      </label>
    );
  }
  const portPicker = (
    <select
      aria-label="Arrival airport"
      value={port.code}
      disabled={!!shared}
      onChange={(e) => {
        const next = e.target.value;
        localStorage.setItem("jetgo-port-" + city, next);
        onAirport();
        setCode(next);
        const base = { ...p, done: [], bag: "Waiting for bags" };
        try {
          Object.assign(
            base,
            JSON.parse(
              localStorage.getItem(
                "jetgo-landing-" + owner + "-" + city + "-" + next,
              ) || "{}",
            ),
          );
        } catch {}
        set(base);
        show(0);
      }}
    >
      {ports.map((a) => (
        <option value={a.code} key={a.code}>
          {a.code} · {a.name}
        </option>
      ))}
    </select>
  );
  function destination() {
    return pick("Next stop", "to", [
      city,
      ...cityNames.filter((c) => c !== city && iso(c) === country).sort(),
    ]);
  }
  function start() {
    if (!p.start || !/^20\d\d-/.test(p.start))
      return say("Choose a valid arrival date.");
    if (plan(makeTrip(city, port, p, p.start), city, port.code)) finish(6);
  }
  function detail(i) {
    switch (i) {
      case 0:
        return (
          <>
            <b>Do you have internet?</b>
            <p>
              {port.code === "BKK"
                ? "Open Wi-Fi settings and look for AOT Airport Free Wi-Fi by NT. Confirm the name on airport signs, then follow the sign-in page."
                : "Check the Wi-Fi name on airport signs. Join in phone settings and open the sign-in page, or ask at the SIM counter."}
            </p>
            <div className="landLinks">
              <button className="landAction" onClick={() => finish(0)}>
                I’m connected <Check />
              </button>
              <button onClick={() => book(city, "eSIM")}>Find an eSIM</button>
            </div>
            <button className="landText" onClick={() => panel("phrases")}>
              Ask for Wi-Fi in {guide?.language || "Mandarin"} →
            </button>
          </>
        );
      case 1:
        return (
          <>
            {regionField("Passport country or region", passport, setPassport)}
            {regionField("Flying from", origin, setOrigin)}
            {passport && (
              <small>
                {names.of(passport)} → {names.of(country)} · {p.days} days{" "}
                {origin && <> · {names.of(origin)}</>}
                <br />
                Use these details on the official site to check your stay.
                Nothing is submitted here.
              </small>
            )}
            <b>{form}</b>
            <p>{tip}</p>
            <p>
              Have your passport, flight and accommodation address ready. Check
              permitted days and visa requirements for your passport and purpose
              with the authorities. An arrival card is separate.
            </p>
            <div className="landLinks">
              {link(url, "Arrival form")}
              {link(visa, "Visa & stay rules")}
            </div>
          </>
        );
      case 2:
        return (
          <>
            {pick("Your luggage", "bag", [
              "Waiting for bags",
              "Collected",
              "Carry-on only",
              "Need storage",
              "Missing bag",
            ])}
            <p>
              {p.bag === "Missing bag"
                ? "Go to the airline baggage desk before leaving the hall. Keep your claim tag."
                : p.bag === "Need storage"
                  ? "Check the storage desk’s closing time, fees and pickup terminal. Keep your passport with you."
                  : "Check the carousel for your flight, keep your bag tag and follow local customs signs."}
            </p>
            {p.bag === "Need storage" &&
              link(lookup(port.name + " luggage storage"), "Find storage")}
          </>
        );
      case 3:
        return (
          <>
            {destination()}
            {pick("Hotel budget", "budget", budgets)}
            <label>
              Hotel name or address
              <input
                maxLength={120}
                value={p.hotel}
                placeholder="Optional · paste your address"
                onChange={(e) => patch({ hotel: e.target.value })}
              />
            </label>
            <div className="landLinks">
              <button onClick={() => book(p.to, "Hotels", undefined, p)}>
                Find hotels
              </button>
              <button
                disabled={!p.hotel.trim()}
                onClick={() => translate(p.hotel)}
              >
                Translate address
              </button>
            </div>
          </>
        );
      case 4:
        return (
          <>
            {destination()}
            {pick("How will you travel?", "ride", rides)}
            {port.code === "BKK" &&
              link(
                "https://suvarnabhumi.airportthai.co.th/service/transportation/detail/316",
                "Airport buses to Pattaya",
              )}
            <p>
              Compare pickup points and fares at the official transport desk.
              For live directions, allow location in your maps app.
            </p>
            <div className="landLinks">
              {link(route, p.hotel ? "Navigate to hotel" : "Directions")}
              {p.ride !== rides[0] && (
                <button
                  onClick={() =>
                    book(
                      p.to,
                      p.ride === rides[1] ? "Buses" : "Transfers",
                      port.code,
                    )
                  }
                >
                  Find a ride
                </button>
              )}
            </div>
          </>
        );
      case 5:
        return (
          <>
            {pick("What sounds good?", "taste", tastes)}
            <div className="landLinks">
              {link(lookup(p.taste + " restaurants"), "Food in " + p.to)}
              {link(lookup(port.name + " food court"), "Airport food")}
            </div>
          </>
        );
      case 6:
        return (
          <>
            {destination()}
            <div className="landPair">
              <label>
                Arrival date
                <input
                  type="date"
                  value={p.start}
                  onChange={(e) => patch({ start: e.target.value })}
                />
              </label>
              <Pick
                label="Days"
                options={Array.from({ length: 31 }, (_, n) => n + 1)}
                value={p.days}
                change={(v) => patch({ days: +v })}
              />
            </div>
            <div className="landLinks">
              {interests.map((x) => (
                <button
                  key={x}
                  aria-pressed={p.likes.includes(x)}
                  onClick={() =>
                    patch({
                      likes: p.likes.includes(x)
                        ? p.likes.filter((y) => y !== x)
                        : [...p.likes, x],
                    })
                  }
                >
                  {x}
                </button>
              ))}
            </div>
            <input
              aria-label="Other interests"
              maxLength={180}
              placeholder="Anything else?"
              value={p.idea}
              onChange={(e) => patch({ idea: e.target.value })}
            />
            <small>
              {p.budget} · {p.taste} · {p.ride}
            </small>
            <button className="landAction" onClick={start}>
              Build my trip <ArrowRight />
            </button>
          </>
        );
    }
  }
  return (
    <dialog
      className="landing"
      ref={ref}
      aria-label="Arrival checklist"
      onCancel={close}
    >
      <header>
        <div className="landTop">
          <span>
            <AirplaneLanding weight="fill" />{" "}
            {shared ? "Shared arrival plan" : "Arrival checklist"}
          </span>
          <button aria-label="Close checklist" onClick={close}>
            <X />
          </button>
        </div>
        <div className="landTop">
          <h2>{city}</h2>
          {!shared && (
            <button onClick={change}>
              <MapPin /> Change
            </button>
          )}
        </div>
        {portPicker}
        <div className="landProgress">
          <progress max={7} value={p.done.length} />
          <strong>{p.done.length} / 7</strong>
        </div>
      </header>
      <div className="landBody" ref={body}>
        <Pack city={city} lang={lang} />
        <Gateway port={port} />
        {shared && (
          <div className="landDetail">
            <b>
              {p.to} · {p.days} days
            </b>
            {[p.ride, p.budget, p.taste, ...p.likes].join(" · ")}
            <button className="landAction" onClick={start}>
              Use this plan
            </button>
          </div>
        )}
        {active === "share" ? (
          <div className="landDetail">
            <b>Share your arrival plan</b>
            <p>
              Includes airport, destination, duration and preferences. Your
              hotel, dates, notes and location stay private.
            </p>
            <div className="landLinks">
              {link("https://wa.me/?text=" + encoded, "WhatsApp")}
              {link("https://line.me/R/share?text=" + encoded, "LINE")}
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(share);
                    say("Link copied");
                  } catch {
                    say("Select the link below to copy it.");
                  }
                }}
              >
                Copy link
              </button>
              {navigator.share && (
                <button
                  className="landAction"
                  onClick={async () => {
                    try {
                      await navigator.share({ title, url: share });
                    } catch (e) {
                      if (e.name !== "AbortError")
                        say("Copy the link instead.");
                    }
                  }}
                >
                  Share via…
                </button>
              )}
            </div>
            <small>
              Choose Instagram, Messenger or WeChat if offered by your phone, or
              paste the link into a chat.
            </small>
            <input
              readOnly
              value={share}
              onFocus={(e) => e.target.select()}
              aria-label="Share link"
            />
          </div>
        ) : active === "phrases" ? (
          <div className="landDetail">
            <b>{guide?.language || "Mandarin"} · First phrases</b>
            {[
              "Hello",
              "Where can I use Wi-Fi?",
              "Please take me to this address.",
              "Thank you",
            ].map((x, i) => (
              <button
                className="landPhrase"
                key={x}
                onClick={() =>
                  speak(phrases[country][i], guide?.langCode || "zh-CN")
                }
              >
                <span>
                  {x}
                  <strong lang={guide?.langCode || "zh"}>
                    {phrases[country][i]}
                  </strong>
                </span>
                <SpeakerHigh />
              </button>
            ))}
            {p.hotel && <b translate="no">{p.hotel}</b>}
            <button className="landAction" onClick={() => translate(p.hotel)}>
              Open Translate
            </button>
          </div>
        ) : (
          <>
            {steps.map(([name, Icon], i) => (
              <div
                className="landRow"
                key={name}
                data-open={active === i}
                data-done={p.done.includes(i)}
              >
                <button
                  className="landStep"
                  aria-expanded={active === i}
                  onClick={() => panel(i)}
                >
                  <span>
                    {p.done.includes(i) ? <Check weight="bold" /> : <Icon />}
                  </span>
                  {name}
                  <CaretDown />
                </button>
                {active === i && (
                  <div className="landDetail">
                    <Tools compact step={i} place={city} />
                    {detail(i)}
                    <div className="landLinks">
                      {p.done.includes(i) ? (
                        <button
                          onClick={() =>
                            patch({ done: p.done.filter((v) => v !== i) })
                          }
                        >
                          Mark incomplete
                        </button>
                      ) : i > 0 && i < 6 ? (
                        <button
                          className="landAction"
                          onClick={() => finish(i)}
                        >
                          Done <Check />
                        </button>
                      ) : null}
                      {i < 6 && (
                        <button
                          className="landText"
                          onClick={() => show(i + 1)}
                        >
                          Skip for now →
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
            <details className="landDetail">
              <summary>Ask jetgo AI</summary>
              <input
                aria-label="Travel question"
                maxLength={340}
                placeholder="What would you like to know?"
                value={question}
                onChange={(e) => ask(e.target.value)}
              />
              <small>
                Only your question, airport and destination go to approved free
                AI services. Leave out personal details.
              </small>
              <button
                disabled={busy || !question.trim()}
                onClick={async () => {
                  if (!user) return reply("Sign in to use AI.");
                  if (!features.ai) return reply("AI is unavailable offline.");
                  wait(true);
                  try {
                    reply(
                      await api("package", {
                        text:
                          port.code +
                          " to " +
                          p.to +
                          ". Answer this arrival question briefly. Refer entry rules to officials. " +
                          question,
                        consent: true,
                      }),
                    );
                  } catch (e) {
                    reply(e.message);
                  } finally {
                    wait(false);
                  }
                }}
              >
                Send to approved free AI services
              </button>
              <p translate="no">{answer}</p>
            </details>
            <button
              className="landText"
              onClick={() => {
                patch({ done: [] });
                show(0);
              }}
            >
              Reset progress
            </button>
          </>
        )}
        {status && <p role="status">{status}</p>}
      </div>
      <footer>
        <button onClick={() => panel("phrases")}>
          <Translate />
          {active === "phrases" ? "Checklist" : "Phrases"}
        </button>
        <button onClick={() => panel("share")}>
          <ShareNetwork />
          {active === "share" ? "Checklist" : "Share"}
        </button>
        <button className="landAction" onClick={() => panel(6)}>
          Plan trip <ArrowRight />
        </button>
      </footer>
    </dialog>
  );
}
