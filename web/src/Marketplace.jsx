import { JourneyProvider, Tools } from "./Journey";
import { Concierge } from "./Concierge";
import "./explore26.css";
import { GuideHost, GuideLinks } from "./Guide";
import { speak } from "./speech";
import { Landing } from "./Landing";
import { readShare } from "../../modules/journey/landing.mjs";
import { gateways } from "../../modules/journey/arrival.mjs";
import { useLanguage, prepareLanguage } from "./localize";
import { release } from "./release";
import { Help } from "./Help";
import "./release.css";
import { campaigns, Ticker, Copyright, Listing } from "./Campaigns";
import { examples } from "../../modules/nearby/campaigns.mjs";
import AccountSecurity from "./AccountSecurity";
import { DestinationPicker } from "./Location";
import { guideFor } from "../../modules/journey/markets.mjs";
import { Discover } from "./Discover";
import { Hero, SavedStories } from "./Hero";
import { Navigation, Menu, Offline } from "./Navigation";
import { Directory } from "./Directory";
import { ProfileEditor, ProfileReviews } from "./Profiles";
import { cityOf } from "../../modules/journey/china.mjs";
import { ChinaGuide, PartnerDesk } from "./China";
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
import { defaults, plus } from "../../modules/journey/plan.mjs";
import "./journey.css";
const Book = React.lazy(() => import("./Book"));
const Earnings = React.lazy(() => import("./Earnings"));
const Portal = React.lazy(() => import("./Portal"));
const pages = [
  "China",
  "Business",
  "Personal",
  "Admin",
  "Library",
  "Inbox",
  "Book",
  "Trip",
  "Translate",
  "Explore",
  "Community",
  "Businesses",
  "Offers",
];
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
function Login({ run, done, langs, business }) {
  const [signup, swap] = useState(business),
    [submitted, notice] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.target));
        run(async () => {
          const user = await api(signup ? "register" : "login", data);
          if (signup) {
            notice(data.lang);
            swap(false);
            return;
          }
          if (submitted && !business && user.role === "traveler")
            await api("preferences", {
              languages: [...new Set([submitted, ...langs])].slice(0, 3),
              enabled: false,
            });
          await done(user);
        });
      }}
    >
      {submitted && !signup && (
        <p role="status">
          Registration processed. Sign in with your username and passphrase.
        </p>
      )}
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
      {!signup && (
        <label>
          Authenticator or recovery code (if enabled)
          <input name="otp" maxLength={20} autoComplete="one-time-code" />
        </label>
      )}
      {signup && (
        <label>
          First offer language
          <select name="lang" defaultValue={langs[0]}>
            {choices(languages)}
          </select>
        </label>
      )}
      <button className="primary">
        {signup
          ? business
            ? "Create free business profile login"
            : "Create free account"
          : "Sign in"}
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
function savedAirport(city) {
  const code = localStorage.getItem("jetgo-port-" + city);
  const port = code && gateways(city, code).find((p) => p.code === code);
  return port
    ? port.code + " · " + port.name
    : city === "Shanghai"
      ? defaults().airport
      : "";
}
export function App() {
  const [booking, setBooking] = useState(null),
    [conversation, thread] = useState(null);
  const onThread = (r) => {
    thread({ ...r, owner: user.user.id });
    go("Inbox");
  };
  const bookChina = (city, product = "Hotels", from) => {
    setBooking({ city, product, from });
    go("Book");
  };
  const [page, setPage] = useState(currentPage),
    [state, setState] = useState(() => ({
      trip: {
        ...defaults(),
        city: cityOf(read("destination", "Shanghai")),
        airport: savedAirport(cityOf(read("destination", "Shanghai"))),
        checklist: [0, 1, 2, 3, 4, 5].filter((i) => read("step" + i, false)),
      },
    }));
  const [lang, setInput] = useState(
      () => read("languages", [read("voice", "en")])[0],
    ),
    [features, flags] = useState({});
  const setLang = (v) => setInput(remember("voice", v));
  useEffect(() => {
    let version = 0;
    function syncProviders() {
      const id = ++version;
      api("capabilities")
        .then((data) => {
          if (id === version) flags(data);
        })
        .catch(() => {});
    }
    syncProviders();
    window.addEventListener("jetgo:providers", syncProviders);
    function back() {
      setPage(currentPage());
      viewPlace(history.state?.place || null);
      show(history.state?.sheet || "");
      tell("");
    }
    window.addEventListener("popstate", back);
    return () => {
      version++;
      window.removeEventListener("jetgo:providers", syncProviders);
      window.removeEventListener("popstate", back);
    };
  }, []);
  function go(p) {
    if (history.state?.sheet)
      history.replaceState({}, "", location.pathname + location.hash);
    if (page === p && history.state?.place)
      history.replaceState({}, "", "#" + p.toLowerCase());
    if (page === p && location.hash.startsWith("#listing/")) {
      history.replaceState({}, "", "#explore");
      routeTo("#explore");
    }
    if (page !== p) history.pushState({}, "", "#" + p.toLowerCase());
    setPage(p);
    viewPlace(null);
    show("");
    tell("");
    window.scrollTo(0, 0);
  }
  const [view, setView] = useState("Map"),
    [category, setCategory] = useState(0),
    [detail, viewPlace] = useState(null),
    [profiles, showProfiles] = useState([]),
    [loading, loadingProfiles] = useState(true);
  function inspect(id) {
    if (id) {
      history.pushState({ place: id }, "", "#businesses");
      viewPlace(id);
    } else if (history.state?.place) history.back();
    else viewPlace(null);
    window.scrollTo(0, 0);
  }
  const [user, setUser] = useState(null),
    [offers, setOffers] = useState([]),
    [sheet, show] = useState(""),
    [selected, select] = useState(null);
  const [area, setArea] = useState(() => read("destination", "Shanghai")),
    [filter, setFilter] = useState(0);
  const [langs, setLangs] = useState(() => read("languages", ["en"])),
    [saved, setSaved] = useState(() => read("saved", []));
  const [readerLang, readIn] = useState("");
  useLanguage(readerLang || langs[0] || "en", features.translate);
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
    if (me?.preferences) {
      setLangs(me.preferences.languages);
      if (me.preferences.languages[0] !== langs[0])
        setInput(me.preferences.languages[0]);
    }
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
        navigator.onLine &&
        !document.hidden &&
        refresh().catch((e) => {
          if (
            e.message === "Access denied" ||
            e.message === "Sign in required"
          ) {
            setUser(null);
            show("");
          }
        }),
      120000,
    );
    return () => clearInterval(timer);
  }, [traveler]);
  const [full, mode] = useState(() => read("full", false)),
    [requestShare, request] = useState(false);
  function open(name, o) {
    if (name === "Arrival checklist") {
      if (sheet) open("");
      setLanding(true);
      return;
    }
    if (name === "Share a post") {
      go("Explore");
      request(true);
      return;
    }
    if (name === "Business profile" && !user) {
      open("Sign in");
      resume(name);
      return;
    }
    if (pages.includes(name)) {
      if (name === "Inbox") thread(null);
      if (name === "Book" && page !== "Book") setBooking(null);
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
      if (sheet) history.replaceState({ sheet: dialogName, place: detail }, "");
      else history.pushState({ sheet: dialogName, place: detail }, "");
    }
    tell("");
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
  function toggle(id) {
    setSaved(
      remember(
        "saved",
        saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id],
      ),
    );
  }
  function onAirport() {
    setState((prev) =>
      prev.dirty || prev.id || prev.trip.id || prev.trip.city !== city
        ? prev
        : { ...prev, trip: { ...prev.trip, airport: savedAirport(city) } },
    );
  }
  const [focus, focusOn] = useState(""),
    [topic, selectTopic] = useState("All"),
    [stories, publishPosts] = useState([]);
  function selectIdea(value, category) {
    focusOn(value);
    selectTopic(category);
  }
  function chooseArea(value, port, sight) {
    selectIdea(sight || "", "All");
    publishPosts([]);
    if (typeof port === "string" && /^[A-Z]{3}$/.test(port))
      localStorage.setItem("jetgo-port-" + cityOf(value), port);
    setArea(remember("destination", value));
    if (
      !state.dirty &&
      !state.id &&
      !state.trip.id &&
      (cityOf(value) !== city || port)
    )
      setState({
        ...state,
        trip: {
          ...state.trip,
          city: cityOf(value),
          airport: savedAirport(cityOf(value)),
        },
      });
    open("");
  }
  const city = cityOf(area),
    guide = guideFor(city);
  const [ticker, configure] = useState(null);
  useEffect(() => {
    let current = true;
    if (page === "Explore" || sheet === "How to use Jetgo")
      api("ticker", { action: "public" })
        .then((v) => {
          if (current) configure(v);
        })
        .catch(() => {});
    return () => {
      current = false;
    };
  }, [page, city, sheet === "How to use Jetgo"]);
  const feed = campaigns(city, ticker);
  const [route, routeTo] = useState(location.hash);
  useEffect(() => {
    const sync = () => {
      routeTo(location.hash);
      if (location.hash.startsWith("#listing/")) window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const example = examples.find(
    (p) =>
      "#listing/" + p.id === route &&
      route === location.hash &&
      !feed.options.hidden.includes(p.id),
  );

  useEffect(() => {
    let live = true;
    loadingProfiles(true);
    api("profiles", { action: "public", city })
      .then((rows) => {
        if (live) showProfiles(rows);
      })
      .catch(() => {
        if (live) showProfiles([]);
      })
      .finally(() => {
        if (live) loadingProfiles(false);
      });
    return () => {
      live = false;
    };
  }, [city, page, user?.user?.id]);
  const localProfiles = profiles.filter((p) => p.city === city);
  if (
    feed.pinned &&
    !feed.pinned.sample &&
    !localProfiles.some((p) => p.id === feed.pinned.id)
  )
    localProfiles.unshift(feed.pinned);
  const localOffers = offers.filter(
    (o) => o.area === area || (area === city && cityOf(o.area) === city),
  );
  const [shared, setShared] = useState(() => readShare(location.hash));
  const [landing, setLanding] = useState(
    () =>
      ["", "#explore", "#trip"].includes(location.hash) ||
      !!readShare(location.hash),
  );
  const [address, setAddress] = useState(null);
  const fromLanding = useRef(false),
    landingDraft = useRef(null);
  useEffect(() => {
    function receive() {
      const link = readShare(location.hash);
      setShared(link);
      setLanding(!!link);
    }
    window.addEventListener("hashchange", receive);
    return () => window.removeEventListener("hashchange", receive);
  }, []);
  function dismiss() {
    setLanding(false);
    if (shared) {
      history.replaceState({}, "", "#explore");
      routeTo("#explore");
      setShared(null);
    }
  }
  const loginDraft = useRef(null);
  useEffect(() => {
    if (page !== "Translate") {
      loginDraft.current = null;
      setAddress(null);
    }
  }, [page]);
  const account = user ? "Account" : "Sign in";
  return (
    <JourneyProvider
      trip={state.trip}
      {...{ user, features, city, page, lang }}
    >
      {landing && !sheet && !example && (
        <Landing
          draft={landingDraft}
          key={(shared?.city || city) + (user?.user?.id || "guest")}
          city={shared?.city || city}
          shared={shared}
          owner={user?.user?.id || "guest"}
          lang={langs[0] || "en"}
          hotel={!shared && state.trip.city === city ? state.trip.hotel : ""}
          {...{ user, features, speak, onAirport }}
          close={dismiss}
          change={() => {
            dismiss();
            fromLanding.current = true;
            open("Location");
          }}
          book={(to, product, from, p) => {
            dismiss();
            setBooking({
              city: to,
              product,
              from,
              ...(p?.start
                ? {
                    budget: p.budget,
                    start: p.start,
                    end: plus(p.start, p.days),
                  }
                : {}),
            });
            go("Book");
          }}
          translate={(text) => {
            setAddress({ text, city: shared?.city || city });
            dismiss();
            go("Translate");
          }}
          plan={(trip, origin, port) => {
            if (
              (state.dirty || state.id) &&
              !confirm(
                "Replace the current trip draft? Save any changes first.",
              )
            )
              return false;
            localStorage.setItem("jetgo-port-" + origin, port);
            setArea(remember("destination", origin));
            setState({ trip, dirty: true });
            dismiss();
            go("Trip");
            return true;
          }}
        />
      )}
      <GuideHost
        user={user}
        onLanguage={readIn}
        language={readerLang || langs[0] || "en"}
        clearSheet={() => {
          show("");
          setLanding(false);
        }}
        addTrip={(title, url) => {
          const t = state.trip;
          const note = [t.notes[t.start], title, url]
            .filter(Boolean)
            .join("\n");
          if (note.length > 400) return false;
          setState({
            ...state,
            dirty: true,
            trip: { ...t, notes: { ...t.notes, [t.start]: note } },
          });
          return true;
        }}
      />
      {["Explore", "Translate", "Trip", "Book", "Community"].includes(page) &&
        !landing &&
        !sheet &&
        !example && (
          <Concierge
            key={city + (user?.user?.id || "guest")}
            {...{ city, chooseArea, open, user, go, page }}
            lang={langs[0] || "en"}
            select={selectIdea}
            profiles={localProfiles}
            offers={localOffers.filter((o) => o.available)}
          />
        )}
      <Navigation
        guide={guide}
        updates={user?.inbox?.length}
        {...{ page, open, langs, account, sheet }}
      />
      {["China", "Business", "Personal", "Admin", "Library", "Inbox"].includes(
        page,
      ) && (
        <React.Suspense fallback={<main>Loading…</main>}>
          <Portal
            onAirport={onAirport}
            key={page + (user?.user?.id || "guest")}
            initial={
              conversation?.owner === user?.user?.id ? conversation : null
            }
            {...{
              page,
              open,
              city,
              chooseArea,
              bookChina,
              profiles: localProfiles,
              user,
              features,
              lang,
              setLang,
              langs,
              onThread,
            }}
          />
        </React.Suspense>
      )}
      {page === "Businesses" && (
        <Directory
          langs={langs}
          onThread={onThread}
          {...{
            city,
            chooseArea,
            view,
            setView,
            category,
            setCategory,
            open,
            detail,
            inspect,
            saved,
            toggle,
            user,
            state,
            setState,
            go,
            offers,
          }}
          profiles={localProfiles}
          loading={loading}
        />
      )}
      {page === "Businesses" && !detail && (
        <div className="quickLinks">
          <button onClick={() => open("Offers")}>
            <Tag />
            Deals & reservations
          </button>
          <button onClick={() => open("Offer alerts")}>
            <Bell />
            Offer alerts
          </button>
        </div>
      )}
      {page !== "Explore" && !sheet && msg && <p role="alert">{msg}</p>}
      {page === "Book" && (
        <React.Suspense fallback={<main>Loading travel search…</main>}>
          <Book {...{ user, open, features, booking, langs, city, onThread }} />
        </React.Suspense>
      )}
      {page === "Trip" && (
        <Planner
          onBook={(t) => {
            setBooking(t);
            go("Book");
          }}
          {...{ state, setState, user, go, open, features, lang, setLang }}
        />
      )}
      {page === "Translate" && (
        <Talk
          seed={address?.text}
          guide={address ? guideFor(address.city) : guide}
          profiles={localProfiles}
          onThread={onThread}
          refresh={refresh}
          loginDraft={loginDraft}
          key={(user?.user?.id || "guest") + city}
          {...{ user, open, features, lang, setLang, speak }}
        />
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
      {page === "Explore" && example && (
        <Listing
          langs={langs}
          key={example.id}
          ad={example}
          back={() => {
            history.replaceState({}, "", "#explore");
            routeTo("#explore");
          }}
        />
      )}
      {page === "Explore" && !example && (
        <>
          <Ticker
            key={"ticker-" + city}
            feed={feed}
            visit={(id) => {
              go("Businesses");
              inspect(id);
            }}
          />
          <Hero
            focus={focus}
            publishPosts={publishPosts}
            campaigns={feed.hero}
            key={area}
            profiles={localProfiles}
            {...{ city, user, open, chooseArea, requestShare }}
            addTrip={(item) => {
              const t = state.trip;
              const note = [t.notes[t.start], item.name, item.url]
                .filter(Boolean)
                .join("\n");
              if (note.length > 400) return false;
              setState({
                ...state,
                dirty: true,
                trip: { ...t, notes: { ...t.notes, [t.start]: note } },
              });
              go("Trip");
              return true;
            }}
            consume={() => request(false)}
            visit={(id) => {
              go("Businesses");
              inspect(id);
            }}
          />
          <main>
            <Discover
              topic={topic}
              selectIdea={selectIdea}
              stories={stories}
              offers={localOffers}
              onAirport={onAirport}
              visit={(id) => {
                go("Businesses");
                inspect(id);
              }}
              langs={langs}
              key={city}
              campaigns={feed.near}
              {...{ city, chooseArea, open, full, user }}
              change={(v) => mode(remember("full", v))}
              profiles={localProfiles}
              map={() => {
                setView("Map");
                go("Businesses");
              }}
            />
            <details open={full} key={String(full)} className="jgMore">
              <summary>More across {guide?.name || "China"}</summary>
              <div className="cnShort">
                {guide ? (
                  <a href={guide.entryUrl} target="_blank" rel="noreferrer">
                    {guide.entryLabel} ↗
                  </a>
                ) : (
                  <button onClick={() => open("China")}>
                    China arrivals & borders →
                  </button>
                )}
                <button onClick={() => bookChina(city)}>Stay in {city}</button>
                <button onClick={() => open("Library")}>
                  Offline Mandarin
                </button>
              </div>
              {!guide && (
                <ChinaGuide
                  {...{ city, chooseArea, open }}
                  plan={() => {
                    if (
                      state.dirty &&
                      !confirm(
                        "Replace the unsaved draft with a new itinerary?",
                      )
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
              )}
              {!sheet && msg && <p role="alert">{msg}</p>}
              {localProfiles.filter((x) => x.video).length > 0 && (
                <section className="highlights">
                  <h2>Local videos</h2>
                  {localProfiles
                    .filter((x) => x.video)
                    .slice(0, 6)
                    .map((p) => (
                      <div key={p.id}>
                        <video
                          controls
                          preload="none"
                          playsInline
                          poster={p.photo}
                          src={p.video}
                        />
                        <button
                          onClick={() => {
                            go("Businesses");
                            inspect(p.id);
                          }}
                        >
                          {p.name}
                        </button>
                      </div>
                    ))}
                </section>
              )}
            </details>
          </main>
        </>
      )}
      {page === "Offers" && (
        <>
          <main>
            <button className="link" onClick={() => go("Businesses")}>
              Local businesses
            </button>
            <button className="link" onClick={() => open("Location")}>
              <MapPin />
              {areas[area]}
            </button>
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
              No live bookings or charges.
              <button onClick={() => open(user ? "Account" : "Sign in")}>
                <Storefront />
                Partner & admin sign in
              </button>
            </footer>
          </main>
        </>
      )}
      <footer className="jgRelease">
        <div>
          <img src={lantern} width="26" height="32" alt="" />
          <Copyright
            open={(name) => {
              open(name);
              resume("Admin");
            }}
          />{" "}
          <b>v{release.version}</b>
        </div>
        {import.meta.env.VITE_JETGO_RELEASE_NOTES !== "off" && (
          <small>{release.note}</small>
        )}
      </footer>
      {sheet && (
        <Sheet
          key={sheet}
          title={sheet}
          close={() => {
            fromLanding.current = false;
            open("");
          }}
        >
          {sheet === "How to use Jetgo" && (
            <Help open={open} videos={ticker?.options?.videos} />
          )}
          {sheet === "Updates" && (
            <>
              <div className="cnTools">
                <button onClick={() => open("Inbox")}>Messages & stays</button>
                <button onClick={() => open("Saved")}>Saved</button>
                <button onClick={() => open("Offer alerts")}>
                  Offer alerts {user?.inbox?.length || ""}
                </button>
              </div>
              <SavedStories user={user} />
            </>
          )}
          {sheet === "Menu" && (
            <Menu
              guide={guide}
              admin={user?.user?.role === "reviewer"}
              {...{ open, account }}
            />
          )}
          {sheet === "Offline trip" && <Offline />}
          {sheet === "Business profile" && user && (
            <ProfileEditor {...{ city, features }} />
          )}
          {sheet === "Sign in" && (
            <>
              <Login
                key={next}
                run={run}
                langs={langs}
                business={next === "Business profile"}
                done={async (u) => {
                  await refresh();
                  if (u.security?.required && !u.security.enabled) {
                    show("Account");
                    resume("");
                    return;
                  }
                  if (next === "Admin") {
                    resume("");
                    if (u.role === "reviewer") go("Admin");
                    else show("Account");
                    return;
                  }
                  if (
                    ([
                      "Book",
                      "Inbox",
                      "Translate",
                      "China",
                      "Business",
                      "Admin",
                      "Personal",
                    ].includes(page) ||
                      sessionStorage.getItem("jetgo-incoming")) &&
                    !next
                  )
                    open("");
                  else
                    show(u.role === "traveler" ? next || "Account" : "Account");
                  resume("");
                }}
              />
              {next !== "Business profile" && (
                <button
                  className="plain"
                  onClick={() => open("Business profile")}
                >
                  Sign up as a business · Free
                </button>
              )}
            </>
          )}
          {sheet === "Account" && user && (
            <>
              <p>
                Signed in as <b>{user.user.handle}</b> · {user.user.role}
              </p>
              <div className="cnTools">
                {[
                  "Trip",
                  "Saved",
                  "Languages",
                  "Library",
                  "Share a post",
                  "Updates",
                ].map((v) => (
                  <button key={v} onClick={() => open(v)}>
                    {v}
                  </button>
                ))}
              </div>
              <Tools place={city} />
              <AccountSecurity
                staff={user.user.role === "reviewer"}
                security={user.security}
                refresh={refresh}
              />
              {(!user.security?.required || user.security.enabled) && (
                <>
                  <div className="cnTools">
                    <button onClick={() => open("Personal")}>Personal</button>
                    <button onClick={() => open("Business")}>Business</button>
                    <button onClick={() => open("Inbox")}>
                      Messages & stays
                    </button>
                    {user.user.role === "reviewer" && (
                      <button className="primary" onClick={() => open("Admin")}>
                        Admin workspace
                      </button>
                    )}
                  </div>
                  {user.user.role !== "reviewer" && (
                    <button
                      className="plain"
                      onClick={() => open("Business profile")}
                    >
                      <Storefront />
                      Manage business profile
                    </button>
                  )}
                  {traveler ? (
                    <>
                      <button
                        className="link"
                        onClick={() => open("Offer alerts")}
                      >
                        Manage offer alerts
                      </button>
                      <button onClick={() => open("Saved")}>
                        My reservations
                      </button>
                    </>
                  ) : (
                    <>
                      {user.user.role === "reviewer" && (
                        <>
                          <ProfileReviews />
                          <React.Suspense fallback={null}>
                            <Earnings />
                          </React.Suspense>
                          <PartnerDesk />
                        </>
                      )}
                      <Business
                        me={user}
                        refresh={refresh}
                        run={run}
                        tell={tell}
                      />
                    </>
                  )}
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
              <button
                className="plain"
                onClick={() => run(() => api("logoutAll"))}
              >
                Sign out all devices
              </button>
            </>
          )}
          {sheet === "Location" && (
            <DestinationPicker
              value={area}
              choose={(value, port, sight) => {
                chooseArea(value, port, sight);
                if (fromLanding.current || port) setLanding(true);
                fromLanding.current = false;
              }}
            />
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
                prepareLanguage(languages[0]);
                run(async () => {
                  if (traveler) {
                    await api("preferences", {
                      ...pref,
                      languages,
                      languageOnly: true,
                    });
                    await refresh();
                  } else setLangs(remember("languages", languages));
                  setLang(languages[0]);
                  open("");
                });
              }}
            >
              <p>
                Your first choice sets the app language. Add two more for offers
                and map labels.
              </p>
              <small>
                Missing labels use on-device translation or approved free AI
                services. English is the fallback.
              </small>
              {["First choice", "Second choice", "Third choice"].map(
                (label, i) => (
                  <label key={label}>
                    {label}
                    <select
                      translate="no"
                      name={"lang" + i}
                      defaultValue={langs[i] || ""}
                    >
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
                promotions. At most two offers daily, from 7 am to 9 pm
                destination time. Delivery records expire after eight days.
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
          {sheet === "Travel guides" && <GuideLinks user={user} />}
          {sheet === "Saved" && (
            <>
              <SavedStories user={user} />
              <GuideLinks user={user} onlySaved />
              <h3>Saved places</h3>
              {saved.map((id) => {
                const data = JSON.parse(
                  localStorage.getItem("place-" + id) || "null",
                );
                return (
                  data && (
                    <div className="line" key={id}>
                      <button
                        onClick={() => {
                          setArea(remember("destination", data.city));
                          go("Businesses");
                          inspect(id);
                        }}
                      >
                        {data.name} · {data.city}
                      </button>
                      <button onClick={() => toggle(id)}>Remove</button>
                    </div>
                  )
                );
              })}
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
                        go("Offers");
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
    </JourneyProvider>
  );
}
