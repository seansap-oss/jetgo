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

export function Language({ lang, set, reverse = false }) {
  return (
    <label>
      {reverse ? "Translate the reply into" : "Speak or type in"}
      <select value={lang} onChange={(e) => set(e.target.value)}>
        {inputLanguages
          .filter(([k]) => !reverse || !["auto", "zh"].includes(k))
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
      input.lang =
        lang === "zh"
          ? "zh-CN"
          : lang === "tl"
            ? "fil"
            : lang === "auto"
              ? navigator.language
              : lang;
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
function Camera({ enabled, run, busy, accept, warn }) {
  const [image, preview] = useState("");
  async function choose(file) {
    preview("");
    warn("");
    if (!file) return;
    try {
      if (file.size > 16000000) throw Error();
      const img = await createImageBitmap(file);
      const el = document.createElement("canvas");
      const scale = Math.min(1, 1440 / Math.max(img.width, img.height));
      el.width = img.width * scale;
      el.height = img.height * scale;
      el.getContext("2d").drawImage(img, 0, 0, el.width, el.height);
      img.close();
      const value = el.toDataURL("image/jpeg", 0.8);
      if (value.length > 1100000) throw Error();
      preview(value);
    } catch {
      warn("Try a smaller, clear JPG or PNG of just the words.");
    }
  }
  return (
    <div className="jtPhoto">
      <strong>Read a sign, menu or message</strong>
      <small>
        Choose a photo or take one on your phone. Leave out faces, IDs and
        personal information. Review the extracted text before translating.
      </small>
      {enabled ? (
        <>
          <div className="jtBar">
            {["Take photo", "Choose image"].map((s, i) => (
              <label key={s}>
                {s}
                <input
                  type="file"
                  accept="image/*"
                  capture={i ? undefined : "environment"}
                  onChange={(e) => choose(e.target.files[0])}
                />
              </label>
            ))}
          </div>
          {image && (
            <>
              <img src={image} alt="Photo for text extraction" />
              <button
                type="button"
                className="quiet"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const text = await api("scan", {
                      premium: true,
                      consent: true,
                      image: image.split(",")[1],
                      text: "Read visible text",
                    });
                    if (!text.trim() || text.trim() === "NO_TEXT")
                      throw Error("No text found. Try a closer photo.");
                    accept(text);
                    preview("");
                  })
                }
              >
                Send photo to Gemini to read text
              </button>
              <button onClick={() => preview("")}>Remove</button>
            </>
          )}
        </>
      ) : (
        <p>
          Photo reading requires a signed-in Gemini plan and connection. You can
          still type below.
        </p>
      )}
    </div>
  );
}
export function Talk({
  loginDraft,
  features,
  user,
  open,
  speak,
  lang,
  setLang,
}) {
  const initial = user ? loginDraft?.current : null;
  useEffect(() => {
    if (loginDraft) loginDraft.current = null;
  }, []);
  const [tab, change] = useState(initial?.tab || "Translate"),
    [text, type] = useState(initial?.text || ""),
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
  const key = "jetgo-saved-phrases-" + (user?.user.id || "guest");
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
  const [quiz, next] = useState(0),
    [answer, choose] = useState(null),
    [score, points] = useState(0),
    [heard, record] = useState("");
  const lessons = sources.some((s) => s[0] === lang) ? lang : "en",
    active = cards[quiz],
    count = lessons === "en" ? cards.length : 4;
  const dialog = useRef(),
    input = useRef(),
    revision = useRef(0);
  const conversation = tab === "Conversation",
    camera = tab === "Camera",
    target = fromMandarin ? lang : "zh",
    source = fromMandarin ? "zh" : lang;
  const translated = result?.translation;
  const billing = premium ? "Gemini" : "Groq";
  const ambiguous = /(?<![a-z])\$/i.test(text);
  const refName = names.get(reference);
  const phrase = fromMandarin
    ? cards.findIndex(
        (r) => normalize(r[0]) === normalize(text) && normalize(text),
      )
    : match(lang, text);
  const voice = target === "zh" ? "zh-CN" : target;
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  function reset() {
    revision.current++;
    show(null);
    correct(null);
    confirmMeaning("");
    warn("");
    window.speechSynthesis?.cancel();
  }
  function update(value) {
    reset();
    backup(text);
    type(value);
    money("");
  }
  function direction(v) {
    if (v && ["auto", "zh"].includes(lang)) setLang("en");
    reverse(v);
    update("");
    backup("");
  }
  function switchTab(n) {
    if (n === "Offline") return open("Library");
    change(n);
    warn("");
    record("");
    window.speechSynthesis?.cancel();
    if (n === "Camera" && tab !== n) {
      direction(true);
    }
    if (n === "Conversation" && ["auto", "zh"].includes(lang)) {
      setLang("en");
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
    if (phrase < 0) return null;
    function meaning(code) {
      if (code === "zh") return cards[phrase][0];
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
    const local = !fix && prepared();
    if (!local && !user) {
      if (loginDraft)
        loginDraft.current = { tab, text, fromMandarin, currency };
      return open("Sign in");
    }
    if (!local && !(premium ? features.gemini : features.translate))
      return warn(
        "Online translation is unavailable. Try Offline for saved phrases.",
      );
    run(async (n) => {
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
  async function copy(value) {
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
    setLang(r.lang);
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
      {fromMandarin ? "Speak to a local" : "Translate a Mandarin reply"}
    </button>
  );
  const checkLang =
    reference || (!["auto", "zh"].includes(source) ? source : "en");
  const review = result && (
    <div className="jtOutput">
      {reference && (
        <section className="jtRef">
          <div className="jtBar">
            <b>
              {refName} · {result.corrected ? "Your correction" : "Meaning"}
            </b>
            {edit === null && (
              <button onClick={() => correct(result.reference)}>
                Edit meaning
              </button>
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
          {result.offline ? "Phrasebook" : "AI translation"}
        </small>
        <h2 dir="auto" lang={target}>
          {translated}
        </h2>
        {result.pinyin && (
          <p className="jtPy">
            {fromMandarin ? "Mandarin input · " : ""}
            {result.pinyin}
          </p>
        )}
        <div className="jtBar">
          <button onClick={() => speak(translated, voice)}>
            <SpeakerHigh />
            Listen
          </button>
          <button onClick={() => speak(translated, voice, 0.68)}>Slow</button>
          <button onClick={() => dialog.current.showModal()}>
            <ArrowsOut />
            Show large
          </button>
          <button onClick={() => copy(translated)}>Copy</button>
        </div>
      </div>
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
          <small>JETGO · 普通话</small>
          <h1>
            {conversation
              ? "Face to face"
              : camera
                ? "Photo translation"
                : tab === "Translate"
                  ? "Talk in Mandarin"
                  : tab}
          </h1>
        </div>
        {features.gemini && user?.canUpgrade && (
          <label>
            <input
              type="checkbox"
              checked={premium}
              disabled={pending}
              onChange={(e) => upgrade(e.target.checked)}
            />{" "}
            Use Gemini · 2× cost estimate
          </label>
        )}
      </div>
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
        <section className="panel">
          <Language
            lang={lang}
            set={(v) => {
              setLang(v);
              direction(false);
              next(0);
              choose(null);
              record("");
              points(0);
            }}
          />
          {lessons !== lang && (
            <small>
              Practice and quiz prompts use English for this language.
            </small>
          )}
          {tab === "Quiz" ? (
            <>
              <p>
                Question {quiz + 1} of {count} · {score} correct
              </p>
              <div className="mandarin">
                <h2 lang="zh">{active[0]}</h2>
                <button onClick={() => speak(active[0])}>
                  <SpeakerHigh />
                  Listen again
                </button>
              </div>
              <p>What does it mean?</p>
              {[0, 1, 2]
                .map((i) => (quiz + ((i + quiz + 1) % 3)) % count)
                .map((i) => (
                  <button
                    className="choice"
                    disabled={answer !== null}
                    key={i}
                    onClick={() => {
                      choose(i);
                      if (i === quiz) points(score + 1);
                    }}
                  >
                    {label(lessons, i)}
                  </button>
                ))}
              {answer !== null && (
                <>
                  <p role="status">
                    {answer === quiz
                      ? "Correct!"
                      : "Try again next round. The answer is " +
                        label(lessons, quiz)}
                  </p>
                  <button
                    className="primary"
                    onClick={() => {
                      choose(null);
                      next((quiz + 1) % count);
                      if (quiz + 1 === count) points(0);
                    }}
                  >
                    {quiz + 1 === count ? "New round" : "Next phrase"}
                  </button>
                </>
              )}
            </>
          ) : (
            <>
              <h3>{label(lessons, quiz)}</h3>
              <div className="mandarin">
                <h2 lang="zh">{active[0]}</h2>
                <p>{active[1]}</p>
                <button onClick={() => speak(active[0])}>
                  <SpeakerHigh />
                  Listen
                </button>
              </div>
              <Mic key={quiz} lang="zh" onText={record} />
              <label>
                What your device heard
                <input
                  value={heard}
                  onChange={(e) => record(e.target.value)}
                  placeholder="Repeat or type the Chinese phrase"
                />
              </label>
              {heard && (
                <p>
                  {normalize(heard) === normalize(active[0])
                    ? "The words match."
                    : "Listen and compare the highlighted phrase again."}{" "}
                  This checks words, not pronunciation.
                </p>
              )}
              <button
                onClick={() => {
                  next((quiz + 1) % count);
                  choose(null);
                  record("");
                }}
              >
                <ArrowCounterClockwise />
                Another phrase
              </button>
            </>
          )}
        </section>
      ) : (
        <>
          {conversation && (
            <section className={"panel jtFace" + (rotate ? " flipped" : "")}>
              <div className="jtBar">
                <b>普通话 · Mandarin</b>
                <button onClick={() => flip(!rotate)}>Rotate 180°</button>
              </div>
              <h2 lang="zh">
                {last
                  ? last.fromMandarin
                    ? last.text
                    : last.translation
                  : "您好！请用普通话回答。"}
              </h2>
              {last && (
                <button
                  onClick={() =>
                    speak(last.fromMandarin ? last.text : last.translation)
                  }
                >
                  播放 · Listen
                </button>
              )}
              <button
                className="quiet"
                onClick={() => {
                  direction(true);
                  input.current?.focus();
                }}
              >
                中文回复 · Reply in Mandarin
              </button>
            </section>
          )}
          <div className={"jtSplit" + (result ? " hasResult" : "")}>
            <section className="panel">
              <fieldset disabled={pending}>
                <div className="jtBar">
                  <b>
                    {fromMandarin ? "Mandarin" : names.get(lang)} →{" "}
                    {names.get(target)}
                  </b>
                  {switchSide}
                </div>
                <div className="two">
                  <Language
                    reverse={fromMandarin}
                    lang={lang}
                    set={(v) => {
                      setLang(v);
                      reset();
                      next(0);
                      choose(null);
                      points(0);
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
                {camera && (
                  <Camera
                    enabled={features.gemini && user?.canUpgrade}
                    {...{ run, busy: pending, accept: update, warn }}
                  />
                )}
                <label>
                  {fromMandarin ? "Their words in Mandarin" : "Your words"}
                  <textarea
                    className="jtInput"
                    dir="auto"
                    ref={input}
                    maxLength={600}
                    placeholder={
                      fromMandarin ? "请在这里等。" : label(lessons, 0)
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
                <div className="jtBar">
                  <Mic key={source + tab} lang={source} onText={update} />
                  <button onClick={() => copy(text)} disabled={!text}>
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
                    : "Translate sends reviewed text to " + billing + "."}{" "}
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
                    if (i >= 4 || lessons !== lang) setLang("en");
                    update(label(lessons, i));
                    input.current?.focus();
                  }}
                >
                  {label(lessons, i)}
                  <span lang="zh">{zh}</span>
                  <small>{py}</small>
                </button>
                <button aria-label={"Play " + zh} onClick={() => speak(zh)}>
                  <SpeakerHigh />
                </button>
              </div>
            ))}
          </details>
        </>
      )}
    </main>
  );
}
