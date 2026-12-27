import { topics, travelCourse } from "../../modules/translation/field.mjs";
import { Scenarios } from "./Scenarios";
import React, { useState, useEffect } from "react";
import {
  Fire,
  Star,
  SpeakerHigh,
  Trophy,
  CheckCircle,
  ArrowRight,
  MapPin,
  AirplaneTilt,
  Bed,
  Train,
  ForkKnife,
  ShoppingBag,
  FirstAid,
  Compass,
  Leaf,
} from "@phosphor-icons/react";
import { normalize, label, sources } from "../../modules/translation/cards.mjs";
import mandarin from "../../modules/translation/mandarin.json";
import { stopSpeech as stop } from "./speech";
import { copy } from "./ui-copy";
import {
  lesson,
  shuffled,
  review,
  progress,
} from "../../modules/translation/lesson.mjs";
const icons = {
  Essentials: AirplaneTilt,
  Stays: Bed,
  Station: Train,
  Food: ForkKnife,
  Shopping: ShoppingBag,
  Help: FirstAid,
  Directions: Compass,
  Ingredients: Leaf,
};
const allRoutes = Object.keys(icons);
const empty = { xp: 0, streak: 0, rounds: 0, stats: {} };
export default function Lessons(props) {
  const [other, set] = useState(false);
  return (
    <>
      {props.guide && (
        <label>
          Course
          <select
            value={other ? "zh" : "local"}
            onChange={(e) => set(e.target.value === "zh")}
          >
            <option value="local">{props.guide.language}</option>
            <option value="zh">Mandarin</option>
          </select>
        </label>
      )}
      <Study
        {...props}
        key={(props.guide?.code || "CN") + String(other)}
        guide={other ? null : props.guide}
        usePhrase={(v) => props.usePhrase(v, other)}
      />
    </>
  );
}
function Study({ guide, practice, lang, user, speak, Mic, usePhrase }) {
  const code = guide?.langCode || "zh-CN",
    name = guide?.language || "Mandarin",
    routes = guide ? topics : allRoutes,
    phrases = guide ? travelCourse(guide) : mandarin;
  const key =
    (guide ? "jetgo-study-1-" + code + "-" : "jetgo-study-1-") +
    (user?.user.id || "guest");
  const [state, save] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) || empty;
    } catch {
      return empty;
    }
  });
  const [topic, pick] = useState("Essentials"),
    [round, start] = useState(null),
    [heard, record] = useState(""),
    [feedback, answer] = useState(null),
    [reveal, hint] = useState(false),
    [storage, note] = useState("");
  const translated = sources.some((x) => x[0] === lang);
  const prompt = (id) =>
    !guide && id < 4 && translated
      ? label(lang, id)
      : copy[lang]?.[phrases[id][1]] || phrases[id][1];
  const pool = (name) => phrases.flatMap((v, i) => (v[0] === name ? [i] : []));
  useEffect(() => stop, []);
  function play(i, speed = 1) {
    speak(phrases[i][2], code, speed);
  }
  function store(p) {
    save(p);
    try {
      localStorage.setItem(key, JSON.stringify(p));
    } catch {
      note("Progress is available only on this screen.");
    }
  }
  function prepare(r) {
    stop();
    record("");
    answer(null);
    hint(false);
    const i = r.queue[r.at];
    const choices = shuffled([
      i,
      ...shuffled(pool(topic).filter((x) => x !== i)).slice(0, 2),
    ]);
    start({ ...r, choices });
  }
  function begin() {
    prepare({
      at: 0,
      points: 0,
      right: 0,
      queue: lesson(pool(topic), state.stats),
    });
  }
  const id = round?.queue[round.at],
    current = phrases[id],
    finished = round && !current;
  const listening = !practice && round?.at % 3 === 1,
    reverse = !practice && round?.at % 3 === 2;
  function grade(choice) {
    if (feedback) return;
    const ok = practice
      ? [
          current[2],
          current[2].split(" / ")[0],
          current[2].replace(/ครับ [/] (ค่ะ|คะ)/, "$1"),
        ].some((v) => normalize(heard) === normalize(v) && normalize(v))
      : choice === id;
    const retry = round.at >= 5;
    const earned = ok ? (retry || reveal ? 5 : 10) : 0;
    const queue = ok || retry ? round.queue : [...round.queue, id];
    const updated = {
      ...round,
      queue,
      points: round.points + earned,
      right: round.right + Number(ok && !retry),
    };
    const next = { ...state, stats: review(state.stats, id, ok) };
    store(
      round.at === queue.length - 1 ? progress(next, updated.points) : next,
    );
    start(updated);
    answer({ ok, choice, earned });
  }
  const Icon = icons[topic];
  const done = round ? Math.min(5, round.at + Number(!!feedback)) : 0;
  return (
    <section className="panel learning">
      <Scenarios {...{ speak, usePhrase, guide, phrases }} />
      <div className="learnBar">
        <strong>
          <Icon weight="duotone" />{" "}
          {practice ? "Speaking studio" : "Travel challenges"}
        </strong>
        <span>
          <Fire weight="fill" /> {state.streak} days
        </span>
        <span>
          <Star weight="fill" /> {state.xp} XP
        </span>
      </div>
      {storage && <small>{storage}</small>}
      {!round ? (
        <>
          <h2>Where are you headed?</h2>
          <p>
            Pick five phrases for your trip. Missed phrases come back at the
            end. Complete a round to bank your points.
          </p>
          <div className="lessonGrid">
            {routes.map((name) => {
              const Mark = icons[name],
                ids = pool(name);
              return (
                <button
                  key={name}
                  aria-pressed={topic === name}
                  onClick={() => pick(name)}
                >
                  <Mark weight="duotone" />
                  <span>
                    {name}
                    <small>
                      {ids.filter((i) => state.stats[i]?.level).length} /{" "}
                      {ids.length} learned
                    </small>
                  </span>
                </button>
              );
            })}
          </div>
          <p>
            <MapPin /> {topic} ·{" "}
            {
              pool(topic).filter((i) => state.stats[i]?.due <= Date.now())
                .length
            }{" "}
            due for review
          </p>
          <button className="primary" onClick={begin}>
            Start {practice ? "practice" : "quiz"} <ArrowRight />
          </button>
          <small>
            Progress stays in this browser. English prompts are used when the
            selected language has no local card.
          </small>
        </>
      ) : finished ? (
        <div className="roundDone">
          <Trophy weight="duotone" />
          <h2>Round complete!</h2>
          <p>
            {round.right} / 5 on the first try · +{round.points} XP
          </p>
          <button className="primary" onClick={begin}>
            Another round
          </button>
          <button onClick={() => start(null)}>Choose a topic</button>
        </div>
      ) : (
        <>
          <div className="learnBar">
            <button
              onClick={() => {
                stop();
                start(null);
              }}
            >
              ← Topics
            </button>
            <b>
              {topic} ·{" "}
              {round.at >= 5
                ? "Retry " + (round.at - 4)
                : round.at + 1 + " / 5"}
            </b>
            <span>+{round.points} XP</span>
          </div>
          <div className="lessonMeter">
            {[1, 2, 3, 4, 5].map((i) => (
              <i key={i} className={i <= done ? "filled" : ""} />
            ))}
          </div>
          <div className="challenge">
            <small>
              {practice
                ? "Repeat in " + name
                : listening
                  ? "Listen and choose the meaning"
                  : reverse
                    ? "Choose the phrase in " + name
                    : "What does this mean?"}
            </small>
            <h2 dir="auto">
              {practice || reverse
                ? prompt(id)
                : listening && !reveal && !feedback
                  ? "♫"
                  : current[2]}
            </h2>
            {(practice || reveal || feedback) && (
              <p lang={code}>
                {(practice || reverse) && current[2]} {current[3]}
              </p>
            )}
            {!reverse && (
              <>
                <button onClick={() => play(id)}>
                  <SpeakerHigh /> Listen
                </button>
                <button onClick={() => play(id, 0.72)}>Slow</button>
              </>
            )}
            {!feedback && !practice && !reveal && (
              <button onClick={() => hint(true)}>Hint · 5 XP</button>
            )}
          </div>
          {practice ? (
            <>
              <Mic key={round.at} lang={code} onText={record} />
              <label>
                Your words
                <input
                  value={heard}
                  disabled={!!feedback}
                  placeholder={"Speak or type " + name}
                  onChange={(e) => record(e.target.value)}
                />
              </label>
              <small>Checks the transcript, not pronunciation.</small>
              {!feedback && (
                <button
                  className="primary"
                  disabled={!heard.trim()}
                  onClick={() => grade(null)}
                >
                  Check my words
                </button>
              )}
            </>
          ) : (
            round.choices.map((n, i) => (
              <button
                disabled={!!feedback}
                dir="auto"
                key={n}
                className={
                  "learnChoice " +
                  (feedback
                    ? n === id
                      ? "correct"
                      : feedback.choice === n
                        ? "miss"
                        : ""
                    : "")
                }
                onClick={() => grade(n)}
              >
                <span>{i + 1}</span>
                {reverse ? phrases[n][2] : prompt(n)}
                {feedback && n === id && <CheckCircle weight="fill" />}
              </button>
            ))
          )}
          {feedback && (
            <div className="learnFeedback" role="status">
              <strong>
                {feedback.ok
                  ? "Well done! +" + feedback.earned + " XP"
                  : round.at < 5
                    ? "Try this again at the end"
                    : "Keep practicing this one"}
              </strong>
              <p>
                {current[2]} · {prompt(id)}
              </p>
              <button
                className="primary"
                onClick={() => prepare({ ...round, at: round.at + 1 })}
              >
                {round.at + 1 === round.queue.length
                  ? "See results"
                  : "Continue"}{" "}
                →
              </button>
              <button onClick={() => usePhrase(current[2])}>
                Use in Translate
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
