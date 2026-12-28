import { Tools } from "./Journey";
import NaturalVoice from "./NaturalVoice";
import VoiceOptions from "./VoiceOptions";
import { speechLocale } from "../../modules/translation/travel.mjs";
import mandarin from "../../modules/translation/mandarin.json";
import { deviceTranslation } from "./device.js";
import { stopSpeech } from "./speech";
import { everyday } from "../../modules/translation/travel.mjs";
import { copy } from "./ui-copy";
import "./talk.css";
import { reviewWarnings } from "../../modules/translation/warnings.mjs";
import { inputLanguages } from "../../modules/translation/inputs.mjs";
import React, { useEffect, useRef, useState } from "react";
import {
  Star,
  ArrowsLeftRight,
  Microphone,
  SpeakerHigh,
  StopCircle,
  ArrowsOut,
  ArrowCounterClockwise,
} from "@phosphor-icons/react";
import {
  sources,
  cards,
  match,
  normalize,
  label,
} from "../../modules/translation/cards.mjs";
import { api } from "./shared";

export function Language({ localCode = "zh", lang, set, reverse = false }) {
  return (
    <label>
      {reverse ? "Translate the reply into" : "Speak or type in"}
      <select value={lang} onChange={(e) => set(e.target.value)}>
        {inputLanguages
          .filter(([k]) => !reverse || !["auto", localCode].includes(k))
          .map(([k, s]) => (
            <option key={k} value={k}>
              {s}
            </option>
          ))}
      </select>
    </label>
  );
}
export function Mic({ lang, onText }) {
  const ref = useRef(),
    [live, set] = useState(false),
    [error, fail] = useState("");
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  useEffect(
    () => () => {
      if (ref.current) {
        ref.current.onresult = null;
        ref.current.onend = null;
        ref.current.onerror = null;
        ref.current.abort();
      }
    },
    [lang],
  );
  function start() {
    if (live) {
      ref.current?.stop();
      return;
    }
    fail("");
    try {
      const input = new Speech();
      ref.current = input;
      input.lang = lang === "auto" ? navigator.language : speechLocale(lang);
      input.onresult = (e) => onText(e.results[0][0].transcript);
      input.onend = () => set(false);
      input.onerror = () =>
        fail("Could not hear you. Check microphone access or type instead.");
      if (
        !confirm(
          "Start dictation? Your browser may send audio to its speech provider.",
        )
      )
        return;
      input.start();
      set(true);
    } catch {
      set(false);
      fail("Voice input unavailable. Please type.");
    }
  }
  return (
    <div className="mic">
      {Speech ? (
        <>
          <button className="quiet" type="button" onClick={start}>
            {live ? <StopCircle /> : <Microphone />}
            {live ? "Finish speaking" : "Tap to speak"}
          </button>
          <small>
            Speech may be processed by your browser’s provider. Review before
            sending.
          </small>
        </>
      ) : (
        <small>
          Speech input unavailable in this browser. Use the keyboard or its
          dictation button.
        </small>
      )}
      {error && <small role="alert">{error}</small>}
    </div>
  );
}
const names = new Map(inputLanguages);
names.set("zh", "Mandarin");
const tabs = [
  "Translate",
  "Conversation",
  "Camera",
  "Offline",
  "Practice",
  "Quiz",
  "History",
];
import Attachments, { SendTo } from "./Attachments";
import { Plus, X } from "@phosphor-icons/react";
import "./travel-tools.css";
const Lessons = React.lazy(() => import("./Lessons"));
export function Talk({
  seed,
  guide,
  profiles,
  onThread,
  refresh,
  loginDraft,
  features,
  user,
  open,
  speak,
  lang,
  setLang,
}) {
  const initial = user ? loginDraft?.current : null;
  const destination = guide?.langCode.split("-")[0] || "zh";
  const [manual, selectTarget] = useState(initial?.manual || "");
  const localCode = manual || destination,
    localName =
      localCode === destination
        ? guide?.language || "Mandarin"
        : names.get(localCode);
  const travelPair = localCode === destination;
  useEffect(() => {
    if (loginDraft) loginDraft.current = null;
  }, []);
  const [tab, change] = useState(initial?.tab || "Translate"),
    [text, type] = useState(initial?.text || seed || ""),
    [old, backup] = useState(""),
    [error, warn] = useState(""),
    [pending, wait] = useState(false),
    [premium, upgrade] = useState(false),
    [fromMandarin, reverse] = useState(initial?.fromMandarin || false),
    [result, show] = useState(null),
    [check, confirmMeaning] = useState(""),
    [edit, correct] = useState(null),
    [currency, money] = useState(initial?.currency || ""),
    [rotate, flip] = useState(false),
    [history, log] = useState([]),
    [last, remember] = useState(null);
  const key =
    "jetgo-saved-phrases-" +
    (user?.user.id || "guest") +
    (guide ? "-" + destination : "");
  const [saved, save] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key) || "[]");
    } catch {
      return [];
    }
  });
  const [reference, setReference] = useState(
    () => localStorage.getItem("jetgo-reference") ?? "en",
  );
  const [attached, toggleAttach] = useState(initial?.tab === "Camera");
  const lessons = sources.some((s) => s[0] === lang) ? lang : "en";
  const dialog = useRef(),
    input = useRef(),
    revision = useRef(0);
  const conversation = tab === "Conversation",
    camera = tab === "Camera",
    target = fromMandarin ? lang : localCode,
    source = fromMandarin ? localCode : lang;
  const translated = result?.translation;
  const [audioIssue, showIssue] = useState(null);
  const natural = useRef(null);
  function playResult(speed) {
    if (natural.current) return natural.current(speed);
    showIssue(null);
    speak(translated, voice, speed, (locale) => showIssue({ result, locale }));
  }
  const billing = premium
    ? "Gemini first, then approved free services"
    : "approved free services";
  const ambiguous = /(?<![a-z])\$/i.test(text);
  const refName = names.get(reference);
  const phrase = fromMandarin
    ? cards.findIndex(
        (r) => normalize(r[0]) === normalize(text) && normalize(text),
      )
    : match(lang, text);
  const voice = target === "zh" ? "zh-CN" : target;
  useEffect(() => () => stopSpeech(), []);
  useEffect(() => {
    if (!result || result.lang !== lang) reset();
    if (fromMandarin && ["auto", localCode].includes(lang)) reverse(false);
  }, [lang, localCode]);
  function reset() {
    revision.current++;
    show(null);
    correct(null);
    confirmMeaning("");
    warn("");
    stopSpeech();
  }
  function update(value) {
    reset();
    backup(text);
    type(value);
    money("");
  }
  function direction(v) {
    if (v && ["auto", localCode].includes(lang))
      setLang(localCode === "en" ? "es" : "en");
    reverse(v);
    update("");
    backup("");
  }
  function switchTab(n) {
    if (n === "Offline") return open("Library");
    change(n);
    warn("");
    stopSpeech();
    toggleAttach(n === "Camera");
    if (n === "Conversation" && ["auto", localCode].includes(lang)) {
      setLang(localCode === "en" ? "es" : "en");
      reset();
    }
  }
  function run(fn) {
    if (pending) return;
    wait(true);
    warn("");
    const request = revision.current;
    Promise.resolve()
      .then(() => fn(request))
      .catch((e) => {
        if (request === revision.current) warn(e.message);
      })
      .finally(() => wait(false));
  }
  function prepared() {
    const common = everyday(source, target, reference, text);
    if (common) return common;
    if (!travelPair) return null;
    if (guide) {
      const card = guide.phrases.find(
        (p) =>
          normalize(fromMandarin ? p.local : copy[lang]?.[p.en] || p.en) ===
          normalize(text),
      );
      const meaning = (code) =>
        code === localCode
          ? card.local
          : code === "en"
            ? card.en
            : copy[code]?.[card.en];
      if (!card || !meaning(target) || (reference && !meaning(reference)))
        return null;
      return {
        offline: true,
        translation: meaning(target),
        reference: reference ? meaning(reference) : "",
        pinyin: card.roman,
      };
    }
    if (phrase < 0) {
      const prompt = (row, code) =>
        code === "en" ? row[1] : code === "zh" ? row[2] : copy[code]?.[row[1]];
      const row = mandarin.find((r) => {
        const word = prompt(r, source);
        return word && normalize(word) === normalize(text) && normalize(text);
      });
      if (
        !row ||
        !prompt(row, target) ||
        (reference && !prompt(row, reference))
      )
        return null;
      return {
        offline: true,
        translation: prompt(row, target),
        reference: prompt(row, reference) || "",
        pinyin: row[3],
      };
    }
    function meaning(code) {
      if (code === "zh") return cards[phrase][0];
      if (phrase >= 4 && copy[code]?.[cards[phrase][2]])
        return copy[code][cards[phrase][2]];
      if (code === "en" || (phrase < 4 && sources.some((x) => x[0] === code)))
        return label(code, phrase);
      return "";
    }
    if (!meaning(target) || (reference && !meaning(reference))) return null;
    return {
      translation: meaning(target),
      reference: meaning(reference),
      pinyin: cards[phrase][1],
      offline: true,
    };
  }
  function translate(fix = false) {
    if (pending) return;
    const raw = fix ? edit : text;
    if (!raw?.trim()) return warn("Type or speak a phrase first.");
    if (raw.length > 600)
      return warn("Translate up to 600 characters at a time.");
    if (ambiguous && !currency && !fix)
      return warn("Choose the currency or keep the symbol as written.");
    const value = fix
      ? edit
      : currency && currency !== "keep"
        ? text.replace(/(?<![a-z])\$/gi, currency + " ")
        : text;
    run(async (n) => {
      const local =
        (!fix && prepared()) ||
        (!premium &&
          (await deviceTranslation(
            value,
            fix ? reference : source,
            target,
            reference,
          )));
      if (n !== revision.current) return;
      if (!local && !features.translate)
        return warn(
          "Free online translation is off. Try a phrasebook example or an installed browser model.",
        );
      if (!local && !user) {
        if (loginDraft)
          loginDraft.current = { tab, text, fromMandarin, currency, manual };
        return open("Sign in");
      }
      if (!local && !(premium ? features.gemini : features.translate))
        return warn(
          "Online translation is unavailable. Try Offline for saved phrases.",
        );
      const data =
        local ||
        (await api("interpret", {
          text: value,
          lang: fix ? reference : source,
          target,
          reference,
          premium,
          consent: true,
        }));
      if (n !== revision.current) return;
      const entry = {
        ...data,
        reference: fix ? value : data.reference,
        corrected: fix ? value : null,
        text,
        lang,
        manual,
        fromMandarin,
        base: reference,
        currency,
        id: crypto.randomUUID(),
      };
      show(entry);
      if (matchMedia("(max-width:800px)").matches) {
        input.current?.blur();
        requestAnimationFrame(() =>
          document
            .querySelector(".jtOutput")
            ?.scrollIntoView({ block: "start", behavior: "smooth" }),
        );
      }
      remember(entry);
      confirmMeaning("");
      correct(null);
      log((prev) => [entry, ...prev].slice(0, 30));
    });
  }
  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value);
      warn("Copied.");
    } catch {
      warn("Select the text to copy it.");
    }
  }
  function favorite(r) {
    const next = saved.some((x) => x.id === r.id)
      ? saved.filter((x) => x.id !== r.id)
      : [r, ...saved].slice(0, 50);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      save(next);
    } catch {
      warn("Device storage unavailable.");
    }
  }
  function restore(r) {
    reset();
    selectTarget(r.manual || "");
    setLang(r.lang);
    remember(null);
    reverse(r.fromMandarin);
    type(r.text);
    backup("");
    money(r.currency);
    setReference(r.base);
    show(r);
    change("Translate");
  }
  const problems = result
    ? reviewWarnings(result.corrected || text, translated, result.reference)
    : [];
  const switchSide = (
    <button className="quiet" onClick={() => direction(!fromMandarin)}>
      <ArrowsLeftRight />
      {fromMandarin
        ? "Speak to a local"
        : "Translate a " + localName + " reply"}
    </button>
  );
  const checkLang =
    reference || (!["auto", localCode].includes(source) ? source : "en");
  const review = result && (
    <div className="jtOutput">
      {reference && (
        <section className="jtRef">
          <div className="jtBar">
            <b>
              {refName} · {result.corrected ? "Your correction" : "Meaning"}
            </b>
            {edit === null && (
              <>
                <button onClick={() => speak(result.reference, reference)}>
                  <SpeakerHigh /> Listen
                </button>
                <button onClick={() => correct(result.reference)}>
                  Edit meaning
                </button>
              </>
            )}
          </div>
          {edit === null ? (
            <p dir="auto" lang={reference}>
              {result.reference}
            </p>
          ) : (
            <>
              <textarea
                aria-label="Correct meaning"
                maxLength={600}
                dir="auto"
                value={edit}
                onChange={(e) => correct(e.target.value)}
              />
              <button className="primary" onClick={() => translate(true)}>
                Translate correction with {billing}
              </button>
              <button onClick={() => correct(null)}>Cancel</button>
            </>
          )}
        </section>
      )}
      <div className="jtResult">
        <small>
          {names.get(target)} ·{" "}
          {result.device
            ? "On device"
            : result.offline
              ? "Phrasebook"
              : "AI translation"}{" "}
          {result.provider && <span translate="no"> · {result.provider}</span>}
        </small>
        <h2 dir="auto" lang={target}>
          {translated}
        </h2>
        {result.pinyin && (
          <p className="jtPy">
            {fromMandarin ? localName + " input · " : ""}
            {result.pinyin}
          </p>
        )}
        <div className="jtBar">
          <button onClick={() => playResult(1)}>
            <SpeakerHigh />
            Listen
          </button>
          <button onClick={() => playResult(0.68)}>Slow</button>
          <button onClick={() => dialog.current.showModal()}>
            <ArrowsOut />
            Show large
          </button>
          <button onClick={() => copyText(translated)}>Copy</button>
        </div>
        <NaturalVoice
          key={JSON.stringify([translated, target])}
          controls={natural}
          text={translated}
          target={target}
          clearError={() => showIssue(null)}
        />
        {audioIssue && audioIssue.result === result && (
          <div role="status" className="jtAudioHelp">
            <strong>Audio unavailable · {audioIssue.locale}</strong>
            <p>Try another voice under Voice options, or use Show large.</p>
            {translated.length <= 1500 && (
              <>
                <p>
                  Opening Google Translate shares this translation with Google.
                  Tap the speaker under the original text there.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const url = new URL("https://translate.google.com/");
                    url.search = new URLSearchParams({
                      sl: target,
                      tl: target === "en" ? "es" : "en",
                      text: translated,
                      op: "translate",
                    }).toString();
                    window.open(url.href, "_blank", "noopener,noreferrer");
                  }}
                >
                  Open Google Translate ↗
                </button>
              </>
            )}
          </div>
        )}
        <VoiceOptions
          key={result.id + target}
          text={translated}
          target={target}
          cloud={features.speech && user?.canUpgrade}
        />
      </div>
      <SendTo
        key={result.id}
        {...{ user, features, open, onThread, profiles }}
        value={translated}
      />
      {problems.map((s) => (
        <p className="jtWarning" key={s}>
          {s}
        </p>
      ))}
      <div className="jtBar">
        <button
          onClick={() => {
            if (!user) return open("Sign in");
            run(async (n) => {
              const v = await api("meaning", {
                text: translated,
                source: target,
                reference: checkLang,
                consent: true,
                premium,
              });
              if (n === revision.current) confirmMeaning(v);
            });
          }}
        >
          Check meaning
        </button>
        <button onClick={() => favorite(result)}>
          <Star
            weight={saved.some((x) => x.id === result.id) ? "fill" : "regular"}
          />
          {saved.some((x) => x.id === result.id) ? "Saved" : "Save on device"}
        </button>
        <button onClick={() => input.current?.focus()}>Edit original</button>
      </div>
      <small>
        Check meaning sends only the result to {billing} for another translation
        into {names.get(checkLang)}. It can still make mistakes.
      </small>
      {check && (
        <section className="jtRef">
          <b>What the result says · {names.get(checkLang)}</b>
          <p dir="auto">{check}</p>
        </section>
      )}
    </div>
  );
  return (
    <main className="workspace jt">
      <div className="pageTitle">
        <div>
          <small>JETGO · {guide?.local || "普通话"}</small>
          <h1>
            {conversation
              ? "Face to face"
              : camera
                ? "Photo & video"
                : tab === "Translate"
                  ? "Talk in " + localName
                  : tab}
          </h1>
        </div>
        {features.gemini && user && (
          <label>
            <input
              type="checkbox"
              checked={premium}
              disabled={pending}
              onChange={(e) => upgrade(e.target.checked)}
            />{" "}
            Prefer Gemini · free only
          </label>
        )}
      </div>
      <Tools compact />
      <div className="jtTabs">
        {tabs.map((n) => (
          <button
            key={n}
            disabled={pending}
            aria-pressed={tab === n}
            onClick={() => switchTab(n)}
          >
            {n}
          </button>
        ))}
      </div>

      {tab === "History" ? (
        <section className="panel">
          <h2>Saved on this device</h2>
          <small>
            Favorites are stored in this browser. Avoid saving private details
            on shared devices.
          </small>
          {[saved, history].map((list, j) => (
            <React.Fragment key={j}>
              {j === 1 && (
                <>
                  <h2>This session</h2>
                  <small>
                    Last 30 results. Leaving Translate clears this list.
                  </small>
                </>
              )}
              {!list.length ? (
                <p>Nothing here yet.</p>
              ) : (
                <>
                  <button
                    onClick={() => {
                      if (j) log([]);
                      else if (confirm("Remove all saved translations?")) {
                        localStorage.removeItem(key);
                        save([]);
                      }
                    }}
                  >
                    {j ? "Clear session" : "Delete favorites"}
                  </button>
                  {list.map((r) => (
                    <article className="jtHistory" key={r.id}>
                      <div>
                        <strong dir="auto">{r.text}</strong>
                        <p dir="auto">{r.translation}</p>
                      </div>
                      <button onClick={() => restore(r)}>Reuse</button>
                      <button onClick={() => favorite(r)}>
                        {saved.some((x) => x.id === r.id) ? "Unsave" : "Save"}
                      </button>
                    </article>
                  ))}
                </>
              )}
            </React.Fragment>
          ))}
        </section>
      ) : ["Practice", "Quiz"].includes(tab) ? (
        <>
          {" "}
          <Language
            lang={lang}
            set={(v) => {
              setLang(v);
              direction(false);
            }}
          />
          <React.Suspense fallback={<p>Loading lessons…</p>}>
            <Lessons
              guide={guide}
              key={tab + lang + localCode}
              practice={tab === "Practice"}
              lang={lang}
              user={user}
              speak={speak}
              Mic={Mic}
              usePhrase={(phrase, otherCourse) => {
                selectTarget("");
                direction(!otherCourse);
                if (otherCourse) setLang("zh");
                update(phrase);
                change("Translate");
                window.scrollTo(0, 0);
              }}
            />
          </React.Suspense>
        </>
      ) : (
        <>
          {conversation && (
            <section className={"panel jtFace" + (rotate ? " flipped" : "")}>
              <div className="jtBar">
                <b>{localName}</b>
                <button onClick={() => flip(!rotate)}>Rotate 180°</button>
              </div>
              <h2 lang={localCode}>
                {last
                  ? last.fromMandarin
                    ? last.text
                    : last.translation
                  : !travelPair
                    ? "…"
                    : guide?.phrases[0]?.local || "您好！请用普通话回答。"}
              </h2>
              {last && (
                <button
                  onClick={() =>
                    speak(
                      last.fromMandarin ? last.text : last.translation,
                      localCode,
                    )
                  }
                >
                  Listen
                </button>
              )}
              <button
                className="quiet"
                onClick={() => {
                  direction(true);
                  input.current?.focus();
                }}
              >
                Reply in {localName}
              </button>
            </section>
          )}
          <div className={"jtSplit" + (result ? " hasResult" : "")}>
            <section className="panel">
              <fieldset disabled={pending}>
                <div className="jtBar">
                  <b>
                    {fromMandarin ? localName : names.get(lang)} →{" "}
                    {names.get(target)}
                  </b>
                  {switchSide}
                </div>
                <label className="jtDestination">
                  {fromMandarin ? "Reply spoken in" : "Translate into"}
                  <select
                    value={manual}
                    onChange={(e) => {
                      const next = e.target.value;
                      reset();
                      remember(null);
                      selectTarget(next);
                      if ((next || destination) === lang)
                        setLang(lang === localCode ? "auto" : localCode);
                    }}
                  >
                    <option value="">
                      Travel · {guide?.language || "Mandarin"}
                    </option>
                    {inputLanguages
                      .filter(([k]) => k !== "auto")
                      .map(([k, s]) => (
                        <option translate="no" key={k} value={k}>
                          {s}
                        </option>
                      ))}
                  </select>
                </label>
                <div className="two">
                  <Language
                    localCode={localCode}
                    reverse={fromMandarin}
                    lang={lang}
                    set={(v) => {
                      setLang(v);
                      reset();
                    }}
                  />
                  <label>
                    Reference language
                    <select
                      value={reference}
                      onChange={(e) => {
                        reset();
                        setReference(e.target.value);
                        localStorage.setItem("jetgo-reference", e.target.value);
                      }}
                    >
                      <option value="">Off</option>
                      {inputLanguages
                        .filter(([k]) => k !== "auto")
                        .map(([k, v]) => (
                          <option value={k} key={k}>
                            {v}
                          </option>
                        ))}
                    </select>
                  </label>
                </div>
                <div className="jtCompose">
                  <button
                    type="button"
                    aria-label={
                      attached ? "Close attachments" : "Attach photo or video"
                    }
                    className="jtPlus"
                    aria-expanded={attached}
                    onClick={() => {
                      toggleAttach(!attached);
                      if (camera) change("Translate");
                    }}
                  >
                    {attached ? <X /> : <Plus weight="bold" />}
                  </button>
                  <label>
                    {fromMandarin
                      ? "Their words in " + localName
                      : "Your words"}
                    <textarea
                      className="jtInput"
                      dir="auto"
                      ref={input}
                      maxLength={600}
                      placeholder={
                        !travelPair
                          ? "Type here"
                          : fromMandarin
                            ? guide?.phrases[0]?.local || "请在这里等。"
                            : copy[lang]?.[guide?.phrases[0]?.en] ||
                              guide?.phrases[0]?.en ||
                              label(lessons, 0)
                      }
                      value={text}
                      onChange={(e) => update(e.target.value)}
                      onKeyDown={(e) => {
                        if (
                          e.key === "Enter" &&
                          !e.shiftKey &&
                          !e.nativeEvent.isComposing &&
                          e.keyCode !== 229
                        ) {
                          e.preventDefault();
                          translate();
                        }
                      }}
                    />
                  </label>
                </div>
                {attached && (
                  <Attachments
                    {...{
                      features,
                      user,
                      run,
                      busy: pending,
                      open,
                      onThread,
                      profiles,
                      speak,
                      text,
                      refresh,
                      localCode,
                      language: !["auto", localCode].includes(lang)
                        ? lang
                        : reference || "en",
                    }}
                    accept={(v, mandarin) => {
                      direction(
                        !!mandarin ||
                          (localCode === "zh" && /\p{Script=Han}/u.test(v)),
                      );
                      update(v);
                      input.current?.focus();
                    }}
                  />
                )}
                <div className="jtBar">
                  {source !== "auto" && text.trim() && (
                    <button onClick={() => speak(text, source)}>
                      <SpeakerHigh /> Listen to original
                    </button>
                  )}
                  <Mic key={source + tab} lang={source} onText={update} />
                  <button onClick={() => copyText(text)} disabled={!text}>
                    Copy
                  </button>
                  <button onClick={() => update(old)} disabled={!old}>
                    Undo
                  </button>
                  <button onClick={() => update("")} disabled={!text}>
                    Clear
                  </button>
                </div>
                {ambiguous && (
                  <label className="jtWarning">
                    Which dollar currency?
                    <select
                      value={currency}
                      onChange={(e) => {
                        reset();
                        money(e.target.value);
                      }}
                    >
                      <option value="">Choose before translating</option>
                      {["USD", "AUD", "CAD", "SGD", "HKD", "NZD"].map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                      <option value="keep">Keep $ unchanged</option>
                    </select>
                  </label>
                )}
                <button
                  className="primary jtGo"
                  onClick={() => translate()}
                  disabled={!text.trim()}
                >
                  {pending
                    ? "Working…"
                    : result
                      ? "Translate again ↵"
                      : "Translate ↵"}
                </button>
                <small>
                  {prepared()
                    ? "Uses a saved phrase offline."
                    : features.translate
                      ? "Online translation may send reviewed text to " +
                        billing +
                        " (" +
                        (features.providers || []).join(", ") +
                        ")."
                      : "Cloud services are off. Phrasebook and installed browser models remain available."}{" "}
                  Enter translates · Shift + Enter adds a line.
                </small>
              </fieldset>
              {error && (
                <p role="alert" className="jtWarning">
                  {error}
                </p>
              )}
            </section>
            {result && (
              <section className="panel" aria-live="polite">
                <fieldset disabled={pending}>{review}</fieldset>
              </section>
            )}
          </div>
          <dialog ref={dialog}>
            <h2 dir="auto" lang={target}>
              {translated}
            </h2>
            <button className="plain" onClick={() => dialog.current.close()}>
              Close
            </button>
          </dialog>
          {!travelPair ? null : guide ? (
            <details className="panel jtPhrases">
              <summary>Airport phrases · {localName}</summary>
              {guide.phrases.map((p) => (
                <div className="phraseRow" key={p.local}>
                  <button
                    onClick={() => {
                      change("Translate");
                      reverse(false);
                      if (!copy[lang]?.[p.en]) setLang("en");
                      update(copy[lang]?.[p.en] || p.en);
                      input.current?.focus();
                    }}
                  >
                    <span dir="auto">{copy[lang]?.[p.en] || p.en}</span>
                    <span lang={localCode}>{p.local}</span>
                    <small>{p.roman}</small>
                  </button>
                  <button
                    aria-label={"Play " + p.en}
                    onClick={() => speak(p.local, guide.langCode)}
                  >
                    <SpeakerHigh />
                  </button>
                </div>
              ))}
            </details>
          ) : (
            <details className="panel jtPhrases">
              <summary>Airport phrases · {cards.length}</summary>
              <p>
                Tap to fill the editor. Four essentials in {sources.length}{" "}
                languages, with English for other prompts.
              </p>
              {cards.map(([zh, py], i) => (
                <div key={zh} className="phraseRow">
                  <button
                    dir="auto"
                    onClick={() => {
                      change("Translate");
                      reverse(false);
                      const prompt = copy[lang]?.[label("en", i)];
                      if (!prompt && (i >= 4 || lessons !== lang))
                        setLang("en");
                      update(prompt || label(lessons, i));
                      input.current?.focus();
                    }}
                  >
                    {copy[lang]?.[label("en", i)] || label(lessons, i)}
                    <span lang="zh">{zh}</span>
                    <small>{py}</small>
                  </button>
                  <button aria-label={"Play " + zh} onClick={() => speak(zh)}>
                    <SpeakerHigh />
                  </button>
                </div>
              ))}
            </details>
          )}
        </>
      )}
    </main>
  );
}
