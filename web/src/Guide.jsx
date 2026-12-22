import { inputLanguages } from "../../modules/translation/inputs.mjs";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowSquareOut,
  DotsThree,
  BookmarkSimple,
  X,
  MapTrifold,
  ShareNetwork,
} from "@phosphor-icons/react";
import { asiaGuides } from "../../modules/journey/asia.mjs";
import { api } from "./shared";
import "./guide.css";

const coords = {
  Japan: [35.681, 139.767],
  China: [39.904, 116.407],
  Thailand: [13.756, 100.502],
  Vietnam: [21.028, 105.854],
  Laos: [17.975, 102.633],
  Cambodia: [11.556, 104.928],
};
const japan = [
  [
    "Choose your station",
    "Start with the exact station name. Check which company runs your first train and whether you need to change operators on the way.",
  ],
  [
    "Local trains",
    "Look for the line colour, direction and final stop. Local trains stop more often. Check that an express train stops at your destination before boarding.",
  ],
  [
    "Long-distance trains",
    "For the Shinkansen, check the departure time, train name and number. If you have a reserved seat, match the car number on your ticket to the markings on the platform.",
  ],
  [
    "At the gate",
    "Keep your ticket until you leave the station. If a gate rejects your ticket or card, ask at the staffed counter.",
  ],
  [
    "On arrival",
    "Check the exit number nearest your hotel. Large stations can have exits several blocks apart.",
  ],
];
const china = "https://www.travelchina.org.cn/en/channel/get-inspired";
const guides = Object.fromEntries(
  Object.entries(asiaGuides).map(([name, g]) => [
    name.toLowerCase(),
    {
      name,
      title: name === "Japan" ? "Japan rail guide" : name + " · Getting around",
      url: g.railUrl,
      photo: g.photo,
      sections:
        name === "Japan" ? japan : g.arrival.map((a) => [a.name, a.tip]),
    },
  ]),
);
guides.china = {
  title: "Explore China",
  name: "China",
  url: china,
  sections: [
    [
      "Plan your route",
      "Save your hotel address in Chinese. Check the station name and district before you choose a train.",
    ],
    [
      "At the station",
      "Match your ticket to the station, departure time and train number. Keep your travel document ready.",
    ],
    [
      "After arrival",
      "Use the exit closest to your destination. Show your saved address at the taxi stand.",
    ],
  ],
};
guides.heritage = {
  ...guides.china,
  title: "World Heritage in China",
  url: "https://whc.unesco.org/en/statesparties/cn",
  sections: [
    [
      "Choose a site",
      "Use the UNESCO list to check the official name and location. Some sites span several districts.",
    ],
    [
      "Before you go",
      "Check the visitor entrance, opening times and reservation requirements with the site operator.",
    ],
    [
      "Getting back",
      "Save the nearest stop and check the last return service before leaving.",
    ],
  ],
};
guides.payments = {
  ...guides.china,
  title: "Pay in China",
  url: "https://english.www.gov.cn/news/202408/22/content_WS66c71b3ec6d0868f4e8ea2b1.html",
  sections: [
    [
      "Before you pay",
      "Confirm which cards or payment apps the business accepts. Check the amount and currency on your own screen.",
    ],
    [
      "Keep a backup",
      "Carry a second payment method and keep your receipt. Open the government guide for payment options.",
    ],
  ],
};
guides.essentials = {
  ...guides.china,
  title: "Travel essentials",
  url: "https://english.www.gov.cn/2025special/bizexpatsinchina2025/",
  sections: [
    [
      "Stay connected",
      "Confirm roaming or SIM coverage and save the address of your accommodation offline.",
    ],
    [
      "Check in",
      "Ask your host about registration and keep the local contact number handy. Consult the government guide for current requirements.",
    ],
  ],
};
guides.shanghai = {
  ...guides.china,
  title: "Shanghai airport trains, buses and taxis",
  url: "https://english.shanghai.gov.cn/en-Individuals-Transportation-PublicTransport/20260813/7366238930024ac8b22e5adf82217bd8.html",
  sections: [
    [
      "Check the airport",
      "Match your airport and terminal to the signs before choosing a route. Save your hotel name in Chinese.",
    ],
    [
      "Compare connections",
      "Check the last departure and the number of transfers. If you have large bags, check for lifts or follow signs for the official taxi queue.",
    ],
  ],
};
guides.storage = {
  ...guides.china,
  title: "Shanghai luggage storage guide",
  url: "https://english.shanghai.gov.cn/en-EditorsPick-ShopinShanghai/20240621/1790b4e1dac24ec08849f07ebd91b5b3.html",
  sections: [
    [
      "Before leaving your bag",
      "Confirm the collection time, size limit and full price. Keep your passport, valuables and travel documents with you.",
    ],
    [
      "Finding your way back",
      "Save the entrance, nearest station exit and collection receipt before you leave.",
    ],
  ],
};
const keys = Object.keys(guides);
function fromHash() {
  return keys.find((k) => location.hash === "#guide/" + k);
}
function saved(key) {
  try {
    return keys.filter((k) =>
      JSON.parse(localStorage.getItem(key) || "[]").includes(k),
    );
  } catch {
    return [];
  }
}
export function GuideLinks({ user, onlySaved = false }) {
  const list = onlySaved
    ? saved("jg-guides-" + (user?.user.id || "guest"))
    : keys;
  return list.length ? (
    <section className="guideLinks">
      <h3>{onlySaved ? "Saved guides" : "Travel guides"}</h3>
      {list.map((k) => (
        <a key={k} href={"#guide/" + k}>
          {guides[k].title} →
        </a>
      ))}
    </section>
  ) : null;
}
export function GuideHost({ user, addTrip, clearSheet, onLanguage, language }) {
  const [id, set] = useState(fromHash);
  const sheet = useRef(clearSheet);
  sheet.current = clearSheet;
  function dismiss(back = true) {
    set(null);
    if (history.state?.reader && back) history.back();
    else if (fromHash() || history.state?.reader)
      history.replaceState(
        {},
        "",
        location.pathname +
          location.search +
          (history.state?.before || "#explore"),
      );
  }
  useEffect(() => {
    function click(e) {
      if (
        e.defaultPrevented ||
        e.button ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.altKey
      )
        return;
      if (e.target.closest(".jetHeader") && id) {
        dismiss(false);
        return;
      }
      const a = e.target.closest("a[href]");
      if (!a || a.closest(".guideViewer") || a.hasAttribute("download")) return;
      const key = keys.find(
        (k) =>
          a.getAttribute("href") === "#guide/" + k ||
          (!["thailand", "vietnam"].includes(k) && guides[k].url === a.href),
      );
      if (!key) return;
      e.preventDefault();
      const before = location.hash;
      if (history.state?.sheet)
        history.replaceState({ reader: true, before }, "", "#guide/" + key);
      else history.pushState({ reader: true, before }, "", "#guide/" + key);
      sheet.current();
      set(key);
    }
    function back() {
      set(fromHash());
    }
    function esc(e) {
      if (id && e.key === "Escape") {
        e.preventDefault();
        dismiss();
      }
    }
    document.addEventListener("click", click, true);
    window.addEventListener("popstate", back);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("click", click, true);
      window.removeEventListener("popstate", back);
      document.removeEventListener("keydown", esc);
    };
  }, [id]);
  return id ? (
    <Reader
      key={id}
      {...{ id, user, addTrip, language, onLanguage }}
      close={() => dismiss()}
    />
  ) : null;
}
const positions = new Map();
function Reader({ id, user, addTrip, language, onLanguage, close }) {
  const g = guides[id],
    storage = "jg-guides-" + (user?.user.id || "guest");
  const [pinned, pin] = useState(() => saved(storage).includes(id)),
    [more, menu] = useState(false),
    [large, zoom] = useState(false),
    [quiet, fade] = useState(false),
    [left, move] = useState(false),
    [msg, tell] = useState(""),
    [answer, reply] = useState(""),
    [busy, wait] = useState(false);
  const scroll = useRef(),
    timer = useRef(),
    drag = useRef(),
    [lat, lon] = coords[g.name];
  const share = location.origin + location.pathname + "#guide/" + id;
  useLayoutEffect(() => {
    const panel = scroll.current,
      prev = document.activeElement;
    const hidden = [
      ...document.querySelectorAll(
        "#root > :not(.jetHeader,.guideViewer,script)",
      ),
    ].filter((el) => !el.inert);
    hidden.forEach((el) => (el.inert = true));
    document.body.classList.add("readingGuide");
    panel.focus({ preventScroll: true });
    panel.scrollTop = positions.get(id) || 0;
    return () => {
      clearTimeout(timer.current);
      positions.set(id, panel.scrollTop);
      hidden.forEach((el) => (el.inert = false));
      document.body.classList.remove("readingGuide");
      onLanguage("");
      prev?.focus?.({ preventScroll: true });
    };
  }, []);
  function toggle() {
    try {
      const list = saved(storage);
      localStorage.setItem(
        storage,
        JSON.stringify(
          pinned ? list.filter((x) => x !== id) : [...new Set([...list, id])],
        ),
      );
      pin(!pinned);
      tell(pinned ? "Removed from saved guides" : "Saved on this device");
    } catch {
      tell("Storage unavailable.");
    }
  }
  async function send() {
    try {
      if (navigator.share)
        await navigator.share({ title: g.title, url: share });
      else {
        await navigator.clipboard.writeText(share);
        tell("Link copied");
      }
    } catch (e) {
      if (e.name !== "AbortError") tell(share);
    }
  }
  return (
    <section className="guideViewer" aria-label="Travel guide">
      <div className="guideTop">
        <button aria-label="Back to Jetgo" onClick={close}>
          <ArrowLeft />
        </button>
        <strong>{g.title}</strong>
        <button aria-label="Save guide" aria-pressed={pinned} onClick={toggle}>
          <BookmarkSimple weight={pinned ? "fill" : "regular"} />
        </button>
        <a
          aria-label="Open original website"
          target="_blank"
          rel="noopener noreferrer"
          href={g.url}
        >
          <ArrowSquareOut />
        </a>
        <button
          aria-label="Guide options"
          aria-expanded={more}
          onClick={() => menu(!more)}
        >
          <DotsThree weight="bold" />
        </button>
      </div>
      {more && (
        <div className="guideOptions">
          <button onClick={() => zoom(!large)}>
            {large ? "Standard text" : "Larger text"}
          </button>
          <button onClick={send}>
            <ShareNetwork /> Share
          </button>
          <button
            onClick={() =>
              tell(
                addTrip(g.title, share)
                  ? "Added to trip notes"
                  : "Trip notes are full",
              )
            }
          >
            Add to Trip
          </button>
          <button onClick={() => move(!left)}>
            {left ? "Close on right" : "Close on left"}
          </button>
          <label>
            Reading language
            <select
              defaultValue={language}
              onChange={(e) => onLanguage(e.target.value)}
            >
              {inputLanguages
                .filter(([code]) => code !== "auto")
                .map(([k, label]) => (
                  <option key={k} value={k} translate="no">
                    {label}
                  </option>
                ))}
            </select>
          </label>
          <small>
            Translation depends on availability. Saved guide text is part of the
            offline app. External sites and maps require internet.
          </small>
        </div>
      )}
      {msg && (
        <button className="guideStatus" role="status" onClick={() => tell("")}>
          {msg} ×
        </button>
      )}
      <article
        tabIndex={-1}
        ref={scroll}
        className={large ? "largeText" : ""}
        onScroll={() => {
          fade(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => fade(false), 1400);
        }}
        onPointerDown={() => {
          menu(false);
          fade(false);
        }}
      >
        {g.photo && <img src={g.photo} alt="" />}
        <div className="guideStory">
          <small>JETGO / {g.name}</small>
          <h1>{g.title}</h1>
          {g.sections.map(([head, text], i) => (
            <section key={i}>
              <h2>{head}</h2>
              <p>{text}</p>
            </section>
          ))}
          <a
            href={g.url}
            target="_blank"
            rel="noopener noreferrer"
            translate="no"
          >
            {new URL(g.url).hostname} ↗
          </a>
          <details>
            <summary>
              <MapTrifold />{" "}
              {id === "japan" ? "Tokyo Station" : "Capital city map"}
            </summary>
            <iframe
              title="OpenStreetMap"
              loading="lazy"
              referrerPolicy="no-referrer"
              sandbox="allow-scripts allow-same-origin"
              src={
                "https://www.openstreetmap.org/export/embed.html?bbox=" +
                [lon - 0.012, lat - 0.008, lon + 0.012, lat + 0.008].join(",") +
                "&layer=mapnik&marker=" +
                lat +
                "," +
                lon
              }
            />
            <a
              target="_blank"
              rel="noreferrer"
              href={
                "https://www.openstreetmap.org/?mlat=" + lat + "&mlon=" + lon
              }
            >
              Open map ↗
            </a>
          </details>
          <details>
            <summary>Ask jetgo AI</summary>
            {user ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (busy) return;
                  wait(true);
                  try {
                    reply(
                      await api("package", {
                        text:
                          g.title +
                          ". Answer briefly in " +
                          language +
                          ". " +
                          e.target.elements.question.value,
                        consent: true,
                      }),
                    );
                  } catch (err) {
                    reply(err.message);
                  } finally {
                    wait(false);
                  }
                }}
              >
                <textarea
                  required
                  name="question"
                  maxLength={440}
                  placeholder="Your travel question"
                />
                <small>
                  Your question and guide title go to the AI provider.
                </small>
                <button className="primary" disabled={busy}>
                  Ask jetgo AI
                </button>
                <p translate="no">{answer}</p>
              </form>
            ) : (
              <p>Sign in to ask a question.</p>
            )}
          </details>
        </div>
      </article>
      <button
        className={
          "guideClose" + (left ? " left" : "") + (quiet ? " quietMode" : "")
        }
        aria-label="Close guide"
        onPointerDown={(e) => {
          drag.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={(e) => {
          if (Math.abs(e.clientX - drag.current) > 30) {
            move(e.clientX < innerWidth / 2);
            drag.current = null;
          }
        }}
        onClick={(e) => {
          if (e.detail && drag.current === null) return;
          close();
        }}
      >
        <X />
        <span>Close guide</span>
      </button>
    </section>
  );
}
