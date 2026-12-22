import React, { useState, useEffect, useRef } from "react";
import {
  List,
  AirplaneTilt,
  Globe,
  CaretDown,
  Compass,
  MapTrifold,
  Translate,
  UsersThree,
  BookmarkSimple,
  Storefront,
  Mountains,
  DownloadSimple,
  UserCircle,
  Bell,
  Ticket,
  CloudArrowDown,
  MapPin,
} from "@phosphor-icons/react";
import lantern from "../../art/lantern.png";
import { languages } from "./shared";
import { fmt } from "../../modules/journey/plan.mjs";
const tabs = [
  ["Explore", Compass],
  ["Book", AirplaneTilt],
  ["Trip", MapTrifold],
  ["Translate", Translate],
  ["Community", UsersThree],
];
export function Navigation({
  guide,
  page,
  open,
  langs,
  account,
  sheet,
  updates,
}) {
  const [expand, show] = useState(false),
    ref = useRef();
  useEffect(() => {
    const close = (e) => {
      if (!ref.current?.contains(e.target) || e.key === "Escape") show(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  function link(name) {
    show(false);
    open(name);
  }
  return (
    <header className="jetHeader">
      <div className="bar">
        <button
          className="hamburger"
          aria-label="Menu"
          onClick={() => link("Menu")}
        >
          <List />
        </button>
        <button className="brand" onClick={() => link("Explore")}>
          <img alt="" src={lantern} />
          jetgo
        </button>
        <nav aria-label="Primary">
          {tabs.map(([n, Icon]) => {
            const active =
              !sheet &&
              (n === page ||
                (n === "Explore" && ["Businesses", "Offers"].includes(page)));
            if (n !== "Explore")
              return (
                <button
                  key={n}
                  className={active ? "active" : ""}
                  onClick={() => link(n)}
                >
                  <Icon />
                  {n}
                </button>
              );
            return (
              <div
                key={n}
                className="exploreToggle"
                ref={ref}
                onMouseEnter={() => {
                  if (matchMedia("(hover:hover)").matches) show(true);
                }}
                onMouseLeave={() => show(false)}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) show(false);
                }}
              >
                <button
                  className={active ? "active" : ""}
                  aria-expanded={expand}
                  onClick={(e) =>
                    show(
                      e.detail > 0 && matchMedia("(hover:hover)").matches
                        ? true
                        : !expand,
                    )
                  }
                >
                  <Compass />
                  Explore
                  <CaretDown />
                </button>
                {expand && (
                  <div className="exploreFlyout">
                    <button onClick={() => link("Explore")}>
                      <Mountains />
                      <span>
                        Explore {guide?.name || "China"}
                        <small>Cities, sights & travel guides</small>
                      </span>
                    </button>
                    <button onClick={() => link("China")}>
                      <MapPin />
                      <span>
                        {"Arrivals & borders"}
                        <small>Stays, stations & transfers</small>
                      </span>
                    </button>
                    <button onClick={() => link("Businesses")}>
                      <Storefront />
                      <span>
                        Local businesses<small>Hotels, cafés & more</small>
                      </span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </nav>
        <div className="identity">
          <button translate="no" onClick={() => link("Languages")}>
            <Globe />
            {languages[langs[0]]}
            <CaretDown />
          </button>
          <button
            className="jgIcon"
            aria-label="Updates and saved"
            onClick={() => link("Updates")}
          >
            <Bell />
            {updates > 0 && <b className="jgCount">{updates}</b>}
          </button>
          <button
            className="jgIcon"
            aria-label={account}
            onClick={() => link(account)}
          >
            <UserCircle />
            <span>{account}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
export function Menu({ guide, open, account, admin }) {
  const [tip, say] = useState("");
  return (
    <div className="burgerList">
      {[
        [
          "Explore",
          guide ? <>Explore {guide.name}</> : "Explore China",
          Compass,
        ],
        ["Travel guides", "Travel guides", Globe],
        ["How to use Jetgo", "How to use Jetgo", Globe],
        ["Arrival checklist", "Arrival checklist", AirplaneTilt],
        ["Share a post", "Share a post", UsersThree],
        ["China", "Arrivals & borders", MapPin],
        ["Personal", "Jetgo Personal", UserCircle],
        ["Inbox", "Messages & stays", Bell],
        ["Business", "Jetgo Business", Storefront],
        ...(admin ? [["Admin", "Jetgo Admin", List]] : []),
        ["Library", "Offline Mandarin", CloudArrowDown],
        ["Book", "Travel search & history", AirplaneTilt],
        ["Saved", "Saved places & offers", BookmarkSimple],
        ["Businesses", "Local businesses", Storefront],
        ["Offers", "Local offers", Ticket],
        ["Offer alerts", "Offer alerts", Bell],
        ["Location", "City & location", MapPin],
        ["Business profile", "List or manage a business", Storefront],
        ["Languages", "Languages", Translate],
        ["Offline trip", "Offline trip", CloudArrowDown],
        [account, account, UserCircle],
      ].map(([n, title, I]) => (
        <button key={n} onClick={() => open(n)}>
          <I />
          {title}
        </button>
      ))}
      <button
        onClick={async () => {
          if (window.jetInstall) {
            const req = window.jetInstall;
            window.jetInstall = null;
            await req.prompt();
            return;
          }
          say(
            matchMedia("(display-mode: standalone)").matches
              ? "You’re using the installed app."
              : "On iPhone, open Safari and choose Share → Add to Home Screen. On Android or desktop, choose Install app or Add to Home screen in your browser menu if offered.",
          );
        }}
      >
        <DownloadSimple />
        Install jetgo
      </button>
      {tip && <p role="status">{tip}</p>}
    </div>
  );
}
export function Offline() {
  const [card, set] = useState(() =>
    JSON.parse(localStorage.getItem("jetgo-travel-card") || "null"),
  );
  return card ? (
    <>
      <h3>{card.city}</h3>
      <p>
        {card.airport} · {card.hotel}
      </p>
      {card.days.map((d) => (
        <section key={d.date}>
          <b>{fmt(d.date)}</b>
          {d.items.map((i, k) => (
            <p key={k}>
              {i.time} · {i.label}
            </p>
          ))}
        </section>
      ))}
      <button
        onClick={() => {
          localStorage.removeItem("jetgo-travel-card");
          set(null);
        }}
      >
        Remove from device
      </button>
    </>
  ) : (
    <p>
      In Trip, choose Save offline to keep a copy here, including your hotel and
      airport.
    </p>
  );
}
