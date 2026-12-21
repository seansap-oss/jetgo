import { inputLanguages } from "../../modules/translation/inputs.mjs";
import React, { useEffect, useRef, useState } from "react";
import {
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
export function Talk({ features, user, open, speak, lang, setLang }) {
  const [tab, change] = useState("Translate"),
    [text, type] = useState(""),
    [out, set] = useState(""),
    [error, warn] = useState(""),
    [quiz, next] = useState(0),
    [answer, choose] = useState(null),
    [score, points] = useState(0),
    [pending, wait] = useState(false),
    [heard, record] = useState("");
  const [premium, upgrade] = useState(false);
  const [fromMandarin, reverse] = useState(false);
  const revision = useRef(0);
  const target = fromMandarin ? lang : "zh-CN";
  const targetName = fromMandarin
    ? inputLanguages.find(([code]) => code === lang)?.[1]
    : "Mandarin";
  const lessons = sources.some((s) => s[0] === lang) ? lang : "en";
  const card = fromMandarin ? -1 : match(lang, text),
    active = cards[quiz],
    ref = useRef(),
    count = lessons === "en" ? cards.length : 4;
  function update(s) {
    revision.current++;
    type(s);
    set("");
    warn("");
  }
  async function convert() {
    if (!user) return open("Sign in");
    const request = ++revision.current;
    wait(true);
    warn("");
    try {
      const result = await api("translate", {
        lang,
        text,
        consent: true,
        premium,
        fromMandarin,
      });
      if (request === revision.current) set(result);
    } catch (e) {
      if (request === revision.current) warn(e.message);
    } finally {
      wait(false);
    }
  }
  const translated = cards[card]?.[0] || out;
  return (
    <div className="workspace">
      <div className="pageTitle">
        <div>
          <small>MANDARIN · 普通话</small>
          <h1>
            {fromMandarin ? "What did they say?" : "What do you want to say?"}
          </h1>
          <p>
            {inputLanguages.length - 1} source options plus automatic detection.
            Quality varies by language.
          </p>
          <button className="quiet" onClick={() => open("Library")}>
            Offline Mandarin · 521 phrases
          </button>
          {features.gemini && user?.canUpgrade && (
            <label>
              <input
                type="checkbox"
                checked={premium}
                onChange={(e) => upgrade(e.target.checked)}
              />{" "}
              Use Gemini · 2× estimated model cost · no live charges
            </label>
          )}
        </div>
      </div>
      <div className="split">
        <section className="panel">
          <div className="switches">
            {["Translate", "Quiz", "Practice"].map((n) => (
              <button
                key={n}
                aria-pressed={n === tab}
                onClick={() => {
                  change(n);
                  if (fromMandarin && n !== "Translate") {
                    reverse(false);
                    update("");
                  }
                  record("");
                }}
              >
                {n}
              </button>
            ))}
          </div>
          {tab === "Translate" && (
            <button
              className="quiet"
              onClick={() => {
                if (!fromMandarin && ["auto", "zh"].includes(lang))
                  setLang("en");
                reverse(!fromMandarin);
                update("");
              }}
            >
              ⇄{" "}
              {fromMandarin ? "Speak to a local" : "Translate a Mandarin reply"}
            </button>
          )}
          <Language
            reverse={fromMandarin}
            lang={lang}
            set={(v) => {
              setLang(v);
              update("");
              next(0);
              choose(null);
              points(0);
              record("");
            }}
          />
          {tab === "Translate" ? (
            <>
              <label>
                {fromMandarin ? "Their words in Mandarin" : "Your words"}
                <textarea
                  dir="auto"
                  maxLength={400}
                  value={text}
                  onChange={(e) => update(e.target.value)}
                  placeholder={
                    fromMandarin ? "请在这里等。" : label(lessons, 0)
                  }
                />
              </label>
              <Mic
                key={fromMandarin ? "reply" : lang}
                lang={fromMandarin ? "zh" : lang}
                onText={update}
              />
              {!translated &&
                text &&
                card === -1 &&
                (features.translate ? (
                  <>
                    <small>
                      Send the reviewed text to{" "}
                      {premium
                        ? "Gemini · estimated price is twice model cost"
                        : "Groq · free tier"}
                      .
                    </small>
                    <button
                      className="primary"
                      disabled={pending}
                      onClick={convert}
                    >
                      {pending
                        ? "Translating…"
                        : "Translate into " + targetName}
                    </button>
                  </>
                ) : (
                  <p>
                    Free-form translation is not connected. Try a phrase from
                    the library.
                  </p>
                ))}
              {error && <p role="alert">{error}</p>}
              {translated && (
                <div className="mandarin">
                  <h2 dir="auto" lang={target}>
                    {translated}
                  </h2>
                  <p>
                    {cards[card]?.[1] ||
                      "Machine translation · check the meaning"}
                  </p>
                  <button onClick={() => speak(translated, target)}>
                    <SpeakerHigh />
                    Listen
                  </button>
                  <button onClick={() => ref.current.showModal()}>
                    <ArrowsOut />
                    Show large
                  </button>
                </div>
              )}
              <dialog ref={ref}>
                <h2 dir="auto" lang={target}>
                  {translated}
                </h2>
                <button className="plain" onClick={() => ref.current.close()}>
                  Close
                </button>
              </dialog>
            </>
          ) : tab === "Quiz" ? (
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
        <section className="panel">
          <h2>At the airport</h2>
          <p>
            Four essentials in {sources.length} languages. Extra phrases use
            English prompts.
          </p>
          {cards.map(([zh, pinyin], i) => (
            <div key={zh} className="phraseRow">
              <button
                dir="auto"
                onClick={() => {
                  change("Translate");
                  reverse(false);
                  update(label(lessons, i));
                  set(zh);
                  window.scrollTo(0, 0);
                }}
              >
                {label(lessons, i)}
                <span lang="zh">{zh}</span>
              </button>
              <button aria-label={"Play " + zh} onClick={() => speak(zh)}>
                <SpeakerHigh />
              </button>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
