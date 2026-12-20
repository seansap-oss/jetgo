import { cityOf, areaLabels, info } from "../../modules/journey/china.mjs";
import { ChinaGuide, DestinationPicker, PartnerDesk } from "./China";
import React, { useEffect, useRef, useState } from "react";
import "@fontsource-variable/dm-sans";
import {
  Bell,
  BookmarkSimple,
  Bed,
  ForkKnife,
  Ticket,
  Tag,
  Sparkle,
  PersonSimpleWalk,
  MapPin,
  CaretDown,
  SpeakerHigh,
  PlayCircle,
  X,
  NavigationArrow,
  Storefront,
} from "@phosphor-icons/react";
import buns from "../../art/buns.png";
import lantern from "../../art/lantern.png";
import { Business } from "./Business";
import { api, areas, languages, types, time } from "./shared";
import "./market.css";
import { Planner } from "./Planner";
import { Talk } from "./Talk";
import { Community } from "./Community";
import { defaults } from "../../modules/journey/plan.mjs";
import "./journey.css";
const pages = ["Trip", "Translate", "Explore", "Community"];
const currentPage = () =>
  pages.find((p) => location.hash === "#" + p.toLowerCase()) || "Explore";

const filters = [
  ["Food & Drinks", ForkKnife, ["breakfast", "restaurant", "bar"]],
  ["Stays", Bed, ["hotel"]],
  ["Attractions", Ticket, ["attraction", "cinema"]],
  ["Deals", Tag, Object.keys(types)],
  ["Local Experiences", Sparkle, ["shopping", "wellness", "gaming"]],
  ["Walking Routes", PersonSimpleWalk, ["walk"]],
];
function nearby(setArea, setMessage) {
  if (!navigator.geolocation)
    return setMessage("Choose a neighborhood manually.");
  navigator.geolocation.getCurrentPosition(
    ({ coords: c }) => {
      const places = {
        jingan: [31.224, 121.446],
        huangpu: [31.23, 121.475],
        pudong: [31.239, 121.5],
      };
      const distances = Object.entries(places)
        .map(([a, [y, x]]) => [
          a,
          Math.hypot((c.latitude - y) * 111, (c.longitude - x) * 95),
        ])
        .sort((a, b) => a[1] - b[1]);
      if (distances[0][1] > 2 || c.accuracy > 1500)
        return setMessage(
          "Outside our three pilot centers or low accuracy. Select an area manually.",
        );
      setArea(distances[0][0]);
      setMessage("Approximate match. Confirm the area below.");
    },
    () => setMessage("Location unavailable. Choose an area below."),
    { timeout: 8000 },
  );
}
function Sheet({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-label={title}>
      <div className="line">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X size={24} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function Login({ run, done, langs }) {
  const [signup, swap] = useState(false);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.target));
        run(async () => {
          const user = await api(signup ? "register" : "login", data);
          if (signup)
            await api("preferences", {
              languages: [...new Set([data.lang, ...langs])].slice(0, 3),
              enabled: false,
            });
          done(user);
        });
      }}
    >
      <p>Testing release · use fictional details and a unique passphrase.</p>
      <label>
        Username
        <input
          name="handle"
          pattern="[a-zA-Z0-9_\-]{3,40}"
          required
          autoComplete="username"
        />
      </label>
      <label>
        Passphrase · 15 characters minimum
        <input
          name="password"
          type="password"
          minLength={15}
          maxLength={256}
          required
          autoComplete={signup ? "new-password" : "current-password"}
        />
      </label>
      {signup && (
        <label>
          First offer language
          <select name="lang" defaultValue={langs[0]}>
            {choices(languages)}
          </select>
        </label>
      )}
      <button className="primary">
        {signup ? "Create free account" : "Sign in"}
      </button>
      <button type="button" className="link" onClick={() => swap(!signup)}>
        {signup
          ? "Already registered? Sign in"
          : "Create a free traveler account"}
      </button>
    </form>
  );
}
const choices = (obj) =>
  Object.entries(obj).map(([key, value]) => (
    <option key={key} value={key}>
      {value}
    </option>
  ));
const read = (key, fallback) =>
  JSON.parse(localStorage.getItem("lh-" + key) || "null") ?? fallback;
function remember(key, value) {
  localStorage.setItem("lh-" + key, JSON.stringify(value));
  return value;
}
function Offer({ o, open, speak, save, saved, booked }) {
  const [first] = o.versions,
    cn = o.versions.at(-1).title;
  const [active, set] = useState(0),
    v = o.versions[active] || first;
  const illustrated = cn === "生煎包" && o.venue === "Lane 28 Kitchen";
  return (
    <article className={illustrated ? "deal" : "deal simple"}>
      {illustrated && (
        <img
          src={buns}
          alt="A street vendor serving golden pan-fried Shanghai buns"
        />
      )}
      <div className="content">
        <strong className="discount">
          {v.lang === "en" ? o.discount + "% OFF" : v.benefit}
        </strong>
        <h3 lang={v.lang}>{v.title}</h3>
        <div className="han">
          {v.lang !== "zh" && <span lang="zh">{cn}</span>}
          <button aria-label="Play Mandarin" onClick={() => speak(cn)}>
            <PlayCircle weight="fill" />
            <SpeakerHigh weight="fill" />
          </button>
        </div>
        {o.versions.length > 2 && (
          <div className="versions">
            {o.versions.map((a, i) => (
              <button
                key={a.lang}
                aria-pressed={i === active}
                onClick={() => set(i)}
              >
                {languages[a.lang]}
              </button>
            ))}
          </div>
        )}
        {o.fallback && (
          <small>
            Preferred translation unavailable. Showing the next available
            language.
          </small>
        )}
        <div className="venue">
          <MapPin />
          {o.venue} · {areas[o.area]}
        </div>
        <div className="price">
          {v.price.replace(/CN¥/, "¥").replace(/\.00$/, "")}{" "}
          <del>¥{o.priceFen / 100}</del>
        </div>
        {o.video && (
          <a href={o.video} rel="noopener noreferrer" target="_blank">
            Watch merchant video ↗
          </a>
        )}
        <div className="actions">
          <button
            className="primary"
            disabled={!o.available && !booked}
            onClick={() => open(booked ? "Saved" : "Reserve", o)}
          >
            {booked
              ? "View reservation"
              : !o.available
                ? "Fully booked"
                : o.service === "pickup"
                  ? "Reserve pickup"
                  : "Reserve a spot"}
          </button>
          <button
            className="save"
            aria-label="Save offer"
            aria-pressed={saved}
            onClick={() => save(o.id)}
          >
            <BookmarkSimple weight={saved ? "fill" : "regular"} />
          </button>
        </div>
      </div>
    </article>
  );
}
export function App() {
  const [page, setPage] = useState(currentPage),
    [state, setState] = useState(() => ({
      trip: {
        ...defaults(),
        checklist: [0, 1, 2, 3, 4, 5].filter((i) => read("step" + i, false)),
      },
    }));
  const [lang, setInput] = useState(() => read("voice", "en")),
    [features, flags] = useState({});
  const setLang = (v) => setInput(remember("voice", v));
  useEffect(() => {
    api("capabilities")
      .then(flags)
      .catch(() => {});
    function back() {
      setPage(currentPage());
      show(history.state?.sheet || "");
      tell("");
    }
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  function go(p) {
    if (history.state?.sheet)
      history.replaceState({}, "", location.pathname + location.hash);
    if (page !== p) history.pushState({}, "", "#" + p.toLowerCase());
    setPage(p);
    show("");
    tell("");
    window.scrollTo(0, 0);
  }
  const [user, setUser] = useState(null),
    [offers, setOffers] = useState([]),
    [sheet, show] = useState(""),
    [selected, select] = useState(null);
  const [area, setArea] = useState(() => read("destination", "Shanghai")),
    [draft, setDraft] = useState(area),
    [filter, setFilter] = useState(0);
  const [langs, setLangs] = useState(() => read("languages", ["en"])),
    [saved, setSaved] = useState(() => read("saved", []));
  const [msg, tell] = useState(""),
    [busy, wait] = useState(false),
    [ready, loaded] = useState(false);
  const [next, resume] = useState(""),
    [amount, setAmount] = useState(1);
  const traveler = user?.user.role === "traveler",
    pref = user?.preferences,
    bookings = user?.bookings || [];
  const visible = offers.filter((o) => filters[filter][2].includes(o.category));
  async function refresh() {
    const me = await api("me");
    setUser(me);
    if (me?.preferences) setLangs(me.preferences.languages);
  }
  async function run(fn) {
    if (busy) return;
    wait(true);
    tell("");
    try {
      await fn();
    } catch (e) {
      tell(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (sheet && history.state?.sheet && sheet !== history.state.sheet)
      history.replaceState({ sheet }, "");
  }, [sheet]);
  useEffect(() => {
    refresh().catch((e) => tell(e.message));
  }, []);
  useEffect(() => {
    let current = true;
    function update() {
      api("browse", { languages: langs })
        .then((rows) => {
          if (current) {
            setOffers(rows);
            loaded(true);
          }
        })
        .catch((e) => tell(e.message));
    }
    update();
    const timer = setInterval(update, 120000);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [langs, user]);
  useEffect(() => {
    if (!traveler) return;
    const timer = setInterval(
      () =>
        refresh().catch(() => {
          setUser(null);
          setState({ trip: defaults() });
          show("");
        }),
      120000,
    );
    return () => clearInterval(timer);
  }, [traveler]);
  function open(name, o) {
    if (pages.includes(name)) {
      go(name);
      return;
    }
    if (!name && history.state?.sheet) {
      history.back();
      return;
    }
    const dialogName =
      ["Reserve", "Offer alerts"].includes(name) && !traveler && !user
        ? "Sign in"
        : name;
    if (
      name &&
      !(user && !traveler && ["Reserve", "Offer alerts"].includes(name))
    ) {
      if (sheet) history.replaceState({ sheet: dialogName }, "");
      else history.pushState({ sheet: dialogName }, "");
    }
    tell("");
    setDraft(area);
    setAmount(1);
    if (o) select(o);
    if (["Reserve", "Offer alerts"].includes(name) && !traveler) {
      if (user)
        return tell("Sign out and use a traveler account to try this feature.");
      resume(name);
      show("Sign in");
      return;
    }
    resume("");
    show(name);
  }
  function speak(value, language = "zh-CN") {
    if (!window.speechSynthesis)
      return tell(
          "Speech is unavailable on this device. Show the text instead.",
      );
    const audio = new SpeechSynthesisUtterance(value);
    audio.lang = language === "tl" ? "fil" : language;
    audio.onerror = () =>
      tell("No voice available for this language. Show the text instead.");
    speechSynthesis.cancel();
    speechSynthesis.speak(audio);
  }
  function toggle(id) {
    setSaved(
      remember(
        "saved",
        saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id],
      ),
    );
  }
  function chooseArea(value) {
    setArea(remember("destination", value));
    open("");
  }
  const city = cityOf(area);
  const account = user ? "Account" : "Sign in";
  return (
    <>
      <header>
        <div className="bar">
          <button
            className="brand"
            onClick={() => {
              setFilter(0);
              go("Explore");
              setArea("Shanghai");
            }}
          >
            <img src={lantern} alt="" />
            jetgo
          </button>
          <nav>
            {[...pages, "Saved"].map((n) => (
              <button
                key={n}
                className={n === page ? "active" : ""}
                onClick={() => open(n)}
              >
                {n}
              </button>
            ))}
          </nav>
          <div className="identity">
            <button onClick={() => open("Languages")}>
              {languages[langs[0]]}
              <CaretDown />
            </button>
            <button onClick={() => open(user ? "Account" : "Sign in")}>
              {account}
            </button>
          </div>
        </div>
      </header>
      {page !== "Explore" && !sheet && msg && <p role="alert">{msg}</p>}
      {page === "Trip" && (
        <Planner
          {...{ state, setState, user, go, open, features, lang, setLang }}
        />
      )}
      {page === "Translate" && (
        <Talk {...{ user, open, features, lang, setLang, speak }} />
      )}
      {page === "Community" && (
        <Community
          {...{
            user,
            open,
            lang,
            setLang,
            features,
            city,
            changeCity: () => open("Location"),
          }}
        />
      )}
      {page === "Explore" && (
        <>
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
          <main>
            <ChinaGuide
              {...{ city, chooseArea, open }}
              plan={() => {
                if (
                  state.dirty &&
                  !confirm("Replace the unsaved draft with a new itinerary?")
                )
                  return;
                setState({
                  trip: {
                    ...defaults(),
                    city,
                    airport:
                      city === "Shanghai"
                        ? "Shanghai Pudong International Airport"
                        : "",
                  },
                });
                go("Trip");
              }}
            />
            <div className="line">
              <h2>Offers in {city}</h2>
              <button
                className="primary alerts"
                onClick={() => open("Offer alerts")}
              >
                <Bell /> Offer alerts{" "}
                {user?.inbox?.length > 0 && "(" + user.inbox.length + ")"}
              </button>
            </div>
            <div className="filters">
              {filters.map(([name, Icon], i) => (
                <button
                  key={name}
                  aria-pressed={filter === i}
                  onClick={() => setFilter(i)}
                >
                  <Icon />
                  {name}
                </button>
              ))}
            </div>
            {!sheet && msg && <p role="alert">{msg}</p>}
            {visible
              .filter(
                (o) =>
                  o.area === area || (area === city && cityOf(o.area) === city),
              )
              .map((o) => (
                <Offer
                  key={o.id + langs.join()}
                  o={o}
                  open={open}
                  speak={speak}
                  save={toggle}
                  saved={saved.includes(o.id)}
                  booked={bookings.some((b) => b.id === o.id)}
                />
              ))}
            {!ready ? (
              <p>Loading offers…</p>
            ) : (
              !visible.some(
                (o) =>
                  o.area === area || (area === city && cityOf(o.area) === city),
              ) && (
                <section className="empty">
                  <h3>No active offers here</h3>
                  <p>
                    Only reviewed local offers appear here. Try another
                    destination or plan your visit above.
                  </p>
                  <button className="link" onClick={() => open("Location")}>
                    Choose another city
                  </button>
                </section>
              )
            )}
            <footer>
              jetgo · China test release. No live bookings or charges.
              <button onClick={() => open(user ? "Account" : "Sign in")}>
                <Storefront />
                Partner & admin sign in
              </button>
            </footer>
          </main>
        </>
      )}
      {sheet && (
        <Sheet key={sheet} title={sheet} close={() => open("")}>
          {sheet === "Sign in" && (
            <Login
              run={run}
              langs={langs}
              done={async (u) => {
                await refresh();
                show(u.role === "traveler" ? next || "Account" : "Account");
              }}
            />
          )}
          {sheet === "Account" && user && (
            <>
              <p>
                Signed in as <b>{user.user.handle}</b> · {user.user.role}
              </p>
              {traveler ? (
                <>
                  <button className="link" onClick={() => open("Offer alerts")}>
                    Manage offer alerts
                  </button>
                  <button onClick={() => open("Saved")}>My reservations</button>
                </>
              ) : (
                <>
                  {user.user.role === "reviewer" && <PartnerDesk />}
                  <Business me={user} refresh={refresh} run={run} tell={tell} />
                </>
              )}
              <button
                className="plain"
                onClick={() =>
                  run(async () => {
                    await api("logout");
                    setUser(null);
                    setState({ trip: defaults() });
                    setLangs(read("languages", ["en"]));
                    open("");
                  })
                }
              >
                Sign out
              </button>
            </>
          )}
          {sheet === "Location" && (
            <>
              <p>
                GPS suggests a neighborhood near three Shanghai centers. For the
                rest of China, choose a city below. Your coordinates stay on
                this device. Changes Explore and Community. Alerts are a
                separate choice.
              </p>
              <button className="plain" onClick={() => nearby(setDraft, tell)}>
                <NavigationArrow />
                Use my location
              </button>
              <DestinationPicker value={draft} set={setDraft} />
              <button className="primary" onClick={() => chooseArea(draft)}>
                Use {areas[draft]}
              </button>
            </>
          )}
          {sheet === "Languages" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const languages = [...new FormData(e.target).values()].filter(
                  Boolean,
                );
                if (new Set(languages).size !== languages.length)
                  return tell("Choose each language once.");
                run(async () => {
                  if (traveler) {
                    await api("preferences", {
                      ...pref,
                      languages,
                      languageOnly: true,
                    });
                    await refresh();
                  } else setLangs(remember("languages", languages));
                  open("");
                });
              }}
            >
              <p>
                Choose the order for offer translations. The original Chinese
                stays available. App menus remain in English.
              </p>
              {["First choice", "Second choice", "Third choice"].map(
                (label, i) => (
                  <label key={label}>
                    {label}
                    <select name={"lang" + i} defaultValue={langs[i] || ""}>
                      {i > 0 && <option value="">None</option>}
                      {choices(languages)}
                    </select>
                  </label>
                ),
              )}
              <button className="primary">Save languages</button>
            </form>
          )}

          {sheet === "Offer alerts" && traveler && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.target),
                  categories = data.getAll("interest");
                run(async () => {
                  await api("preferences", {
                    enabled: true,
                    categories,
                    area: data.get("scope"),
                    languages: langs,
                  });
                  await refresh();
                  tell("Alerts enabled for four hours.");
                });
              }}
            >
              <p>
                We use your chosen area and interests for four hours of in-app
                promotions. At most two offers daily, from 7 am to 9 pm Shanghai
                time. Delivery records expire after eight days.
              </p>
              <label>
                Campaign area
                <select name="scope" defaultValue={pref.area || area}>
                  {choices(areas)}
                  <option value="shanghai">
                    All Shanghai · citywide campaigns
                  </option>
                </select>
              </label>
              {pref.enabled && (
                <>
                  <p>
                    Active in {areas[pref.area] || "Shanghai"} until{" "}
                    {time(pref.until)}.
                  </p>
                  <button
                    type="button"
                    className="plain"
                    onClick={() =>
                      run(async () => {
                        await api("preferences", {
                          enabled: false,
                          languages: langs,
                        });
                        await refresh();
                        tell("Alerts off. Area removed.");
                      })
                    }
                  >
                    Turn off alerts
                  </button>
                </>
              )}
              <fieldset>
                <legend>Interests</legend>
                {Object.entries(types).map(([k, v]) => (
                  <label key={k}>
                    <input
                      type="checkbox"
                      name="interest"
                      value={k}
                      defaultChecked={
                        pref.enabled
                          ? pref.categories.includes(k)
                          : k === "breakfast"
                      }
                    />
                    {v}
                  </label>
                ))}
              </fieldset>
              <button className="primary">
                {pref.enabled ? "Update and renew" : "Enable for 4 hours"}
              </button>
              <h3>Offer inbox</h3>
              {user.inbox.length === 0 && <p>No new promotions.</p>}
              {user.inbox.map((o) => (
                <button
                  type="button"
                  key={o.id}
                  onClick={() => open("Reserve", o)}
                >
                  Sponsored · {o.versions[0].title} · {o.versions[0].price}
                </button>
              ))}
            </form>
          )}
          {sheet === "Reserve" && selected && (
            <>
              <h3>{selected.versions[0].title}</h3>
              <p>
                {selected.venue} · {areas[selected.area]}
              </p>
              <p>
                Demo {selected.service} reservation · Valid until{" "}
                {time(selected.ends)} in Shanghai. No payment or real order.
              </p>
              <label>
                Quantity
                <select
                  value={amount}
                  onChange={(e) => setAmount(+e.target.value)}
                >
                  {Array.from(
                    { length: Math.min(8, selected.available) },
                    (_, i) => (
                      <option key={i}>{i + 1}</option>
                    ),
                  )}
                </select>
              </label>
              <button
                className="primary"
                disabled={!selected.available || busy}
                onClick={() =>
                  run(async () => {
                    await api("reserve", { id: selected.id, quantity: amount });
                    await refresh();
                    open("Saved");
                  })
                }
              >
                Reserve · ¥{((selected.payableFen * amount) / 100).toFixed(2)}
              </button>
            </>
          )}
          {sheet === "Saved" && (
            <>
              <h3>My reservations</h3>
              {!bookings.length && <p>No reservations yet.</p>}
              {bookings.map((b) => (
                <section key={b.code}>
                  <b>
                    {b.venue} · {b.quantity} × {b.versions[0].title}
                  </b>
                  <p>
                    {b.status === "reserved" && b.ends < Date.now()
                      ? "Expired"
                      : b.status}{" "}
                    · {time(b.ends)}
                  </p>
                  <code>{b.code}</code>
                  {b.status === "reserved" && b.ends > Date.now() && (
                    <button
                      className="plain"
                      onClick={() =>
                        run(async () => {
                          await api("cancel", { code: b.code });
                          await refresh();
                          tell("Reservation cancelled.");
                        })
                      }
                    >
                      Cancel reservation
                    </button>
                  )}
                </section>
              ))}
              <h3>Saved on this device</h3>
              {!offers.some((o) => saved.includes(o.id)) && (
                <p>Bookmark offers to see them here.</p>
              )}
              {offers
                .filter((o) => saved.includes(o.id))
                .map((o) => (
                  <div className="line" key={o.id}>
                    <button
                      onClick={() => {
                        go("Explore");
                        setArea(o.area);
                        setFilter(3);
                      }}
                    >
                      {o.versions[0].title} · {o.versions[0].price}
                    </button>
                    <button className="link" onClick={() => toggle(o.id)}>
                      Remove
                    </button>
                  </div>
                ))}
            </>
          )}
          {msg && <p role="alert">{msg}</p>}
          {busy && <p>Working…</p>}
        </Sheet>
      )}
    </>
  );
}
