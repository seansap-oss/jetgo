import { lookup, preparedReplies } from "../../modules/journey/companion.mjs";
import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
} from "react";
import {
  X,
  SpeakerHigh,
  Translate,
  GameController,
  ForkKnife,
  ArrowRight,
} from "@phosphor-icons/react";
import { buildDays } from "../../modules/journey/plan.mjs";
import { guideFor } from "../../modules/journey/markets.mjs";
import {
  codes,
  phrases,
  topics,
  ingredients,
  chefLines,
} from "../../modules/journey/companion.mjs";
import { inputLanguages } from "../../modules/translation/inputs.mjs";
import { speak, stopSpeech } from "./speech";
import { api } from "./shared";
import { deviceTranslation } from "./device";
import { Mic } from "./Talk";
import "./companion.css";

const Context = createContext(null);
export const useJourney = () => useContext(Context);
const names = Object.fromEntries(inputLanguages);
const local = (city) => guideFor(city)?.langCode.split("-")[0] || "zh";
function get(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}
function kind(item) {
  if (/:arrive$/.test(item.key)) return 0;
  if (
    /:transfer$|:leave$|:depart$|train|taxi|metro|bus |flight/i.test(
      item.key + " " + item.label,
    )
  )
    return 4;
  if (/:back$|hotel|hostel/i.test(item.key + " " + item.label)) return 3;
  if (
    /food|meal|coffee|breakfast|lunch|dinner|restaurant|café|завтрак|餐/i.test(
      item.label,
    )
  )
    return 5;
  return 6;
}
export function JourneyProvider({
  children,
  trip,
  user,
  lang,
  features,
  city,
  page,
}) {
  const key = "jetgo-journey-2-" + (user?.user.id || "guest");
  const session = useRef({});
  const [revision, redraw] = useState(0),
    [config, set] = useState(null),
    [failure, fail] = useState("");
  const profile = get(key);
  function save(patch) {
    try {
      localStorage.setItem(key, JSON.stringify({ ...get(key), ...patch }));
      redraw((v) => v + 1);
      fail("");
      return true;
    } catch {
      fail("Device storage unavailable. Changes could not be saved.");
      return false;
    }
  }
  function record(label, step) {
    const p = get(key);
    if (
      !p.track ||
      (p.events?.[0]?.label === label && Date.now() - p.events[0].at < 1000)
    )
      return;
    save({
      events: [{ label, step, at: Date.now() }, ...(p.events || [])].slice(
        0,
        100,
      ),
    });
  }
  const steps = topics.map((label, i) => ({ label, id: String(i), topic: i }));
  for (const day of buildDays(trip)) {
    for (const item of [
      ...day.items,
      ...trip.reminders
        .filter((r) => r.date === day.date)
        .map((r, i) => ({ ...r, key: day.date + "-note-" + i })),
    ].sort((a, b) => a.time.localeCompare(b.time))) {
      steps.push({
        label: day.date.slice(5) + " · " + item.time + " " + item.label,
        id: item.key,
        topic: kind(item),
        city: day.city || trip.city,
      });
    }
  }
  function launch(id = "0", view = "chat", place = city) {
    if (session.current.key !== key || session.current.place !== place)
      session.current = { key, place, log: [] };
    set({ id: String(id), view, place, key, session: session.current });
  }
  useEffect(() => {
    set(null);
  }, [page, key, city]);
  useEffect(() => {
    session.current = {};
  }, [key, city]);
  useEffect(() => {
    record(page + " · " + (page === "Trip" ? trip.city : city));
  }, [page, city, key]);
  return (
    <Context.Provider
      value={{ profile, save, launch, record, revision, failure }}
    >
      {children}
      {config?.key === key && (
        <Window
          {...{ config, steps, user, features, lang, close: () => set(null) }}
        />
      )}
    </Context.Provider>
  );
}
export function Tools({ place, step = "0", compact = false }) {
  const { launch, profile, save, failure } = useJourney();
  return (
    <div className="jgTools">
      <button type="button" onClick={() => launch(step, "chat", place)}>
        <Translate /> Step chat
      </button>
      <button type="button" onClick={() => launch(5, "food", place)}>
        <ForkKnife /> Food card
      </button>
      {!compact && (
        <>
          <label>
            Learn on trip{" "}
            <input
              type="checkbox"
              role="switch"
              checked={!!profile.learn}
              onChange={(e) => save({ learn: e.target.checked })}
            />
          </label>
          <button type="button" onClick={() => launch(0, "history", place)}>
            My activity
          </button>
        </>
      )}
      {failure && <small role="alert">{failure}</small>}
    </div>
  );
}
export function StopActions({ item, place }) {
  const { launch, profile } = useJourney();
  return (
    <div className="jgTools">
      <button onClick={() => launch(item.key, "chat", place)}>
        Show phrase
      </button>
      {profile.learn && (
        <button onClick={() => launch(item.key, "quiz", place)}>
          <GameController /> Quiz
        </button>
      )}
    </div>
  );
}
function Window({ config, steps, user, features, lang, close }) {
  const ref = useRef(),
    { profile, save, record, failure } = useJourney();
  const [id, choose] = useState(config.id),
    [mode, view] = useState(config.view),
    [me, mine] = useState(
      profile.spoken || (lang === "auto" ? "en" : lang || "en"),
    ),
    [manual, override] = useState(""),
    [log, setLog] = useState(config.session.log),
    [large, show] = useState(null);
  const i = Math.max(
      0,
      steps.findIndex((s) => s.id === id),
    ),
    step = steps[i],
    place = step.city || config.place,
    there = manual || local(place);
  const [topic, change] = useState(step.topic);
  function move(next, m = "chat") {
    choose(next.id);
    change(next.topic);
    view(m);
    show(null);
    stopSpeech();
    ref.current.scrollTop = 0;
  }
  useEffect(() => {
    stopSpeech();
    ref.current.scrollTop = 0;
  }, [mode, me, there, topic]);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => {
      stopSpeech();
      d.close();
    };
  }, []);
  useEffect(() => {
    if (mode === "chat" || mode === "quiz")
      record((mode === "chat" ? "Chat" : "Practice") + " · " + step.label, {
        id: step.id,
        mode,
        place,
      });
  }, [id, mode]);
  useEffect(() => {
    config.session.log = log;
  }, [log, config]);
  function add(a, b, from, to) {
    setLog((old) =>
      [{ a, b, from, to, label: step.label }, ...old].slice(0, 40),
    );
  }
  const opts = inputLanguages
    .filter(([c]) => c !== "auto")
    .map(([c, name]) => (
      <option key={c} value={c}>
        {name}
      </option>
    ));
  return (
    <dialog
      ref={ref}
      className="jgWindow"
      aria-label="Journey companion"
      onCancel={(e) => {
        e.preventDefault();
        if (large) show(null);
        else close();
      }}
    >
      <div className="jgHead">
        <b>
          {large
            ? "Show phrase"
            : mode === "history"
              ? "My activity"
              : place + " · Trip"}
        </b>
        <button
          aria-label="Close"
          onClick={() => {
            if (large) {
              stopSpeech();
              show(null);
            } else close();
          }}
        >
          <X />
        </button>
      </div>
      {failure && <p role="alert">{failure}</p>}
      {large ? (
        <div className="jgLarge" translate="no" lang={large.code} dir="auto">
          <strong>{large.text}</strong>
          <Audio value={large.text} code={large.code} />
        </div>
      ) : mode === "history" ? (
        <>
          <p>
            On this device · last 100 activities. No audio or conversation text
            is stored here.
          </p>
          <label>
            <input
              type="checkbox"
              checked={!!profile.track}
              onChange={(e) => save({ track: e.target.checked })}
            />{" "}
            Save pages, stops and search topics
          </label>
          <button onClick={() => save({ events: [] })}>Clear activity</button>
          {profile.events?.map(({ label, at, step: s }, n) => (
            <div className="jgBox" key={n}>
              <small>{new Date(at).toLocaleString()}</small>
              <br />
              {label}
              {s &&
                steps.some((v) => v.id === s.id && label.endsWith(v.label)) && (
                  <button
                    onClick={() => {
                      override(local(s.place));
                      move(
                        steps.find((v) => v.id === s.id),
                        s.mode,
                      );
                    }}
                  >
                    Resume
                  </button>
                )}
            </div>
          ))}
        </>
      ) : (
        <>
          <select
            aria-label="Journey step"
            value={step.id}
            onChange={(e) => move(steps.find((s) => s.id === e.target.value))}
          >
            {steps.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <div className="jgTools">
            <button aria-pressed={mode === "chat"} onClick={() => view("chat")}>
              Talk
            </button>
            {profile.learn && (
              <button
                aria-pressed={mode === "quiz"}
                onClick={() => view("quiz")}
              >
                Quiz
              </button>
            )}
            <button aria-pressed={mode === "food"} onClick={() => view("food")}>
              Food card
            </button>
            {i + 1 < steps.length && (
              <button onClick={() => move(steps[i + 1])}>
                Next <ArrowRight />
              </button>
            )}
          </div>
          <div className="jgPair">
            <label>
              You
              <select
                value={me}
                onChange={(e) => {
                  mine(e.target.value);
                  save({ spoken: e.target.value });
                }}
              >
                {opts}
              </select>
            </label>
            <label>
              Local
              <select value={manual} onChange={(e) => override(e.target.value)}>
                <option value="">Travel · {names[local(place)]}</option>
                {opts}
              </select>
            </label>
          </div>
          {mode !== "food" && (
            <div className="jgTools">
              {step.city && (
                <label>
                  Topic
                  <select
                    value={topic}
                    onChange={(e) => change(+e.target.value)}
                  >
                    {topics.map((t, n) => (
                      <option value={n} key={n}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                Learn on trip{" "}
                <input
                  type="checkbox"
                  role="switch"
                  checked={!!profile.learn}
                  onChange={(e) => {
                    save({ learn: e.target.checked });
                    view("chat");
                  }}
                />
              </label>
            </div>
          )}
          {mode === "food" ? (
            <Food {...{ me, there }} />
          ) : mode === "quiz" ? (
            <Quiz key={topic + me + there} {...{ topic, me, there, show }} />
          ) : (
            <>
              {topic === 1 && (
                <small>
                  Follow local instructions. Use your phone only where
                  permitted. Answer in your own words.
                </small>
              )}
              <Chat
                key={id + ":" + topic + me + there}
                {...{ me, there, topic, show, features, user, add }}
              />
              {log.length > 0 && (
                <details>
                  <summary>Conversation · {log.length} messages</summary>
                  <small>
                    Kept in this tab until you clear it, reload or switch
                    accounts. Clear before handing over your phone.
                  </small>
                  <button onClick={() => setLog([])}>Clear</button>
                  {log.map((v, n) => (
                    <div className="jgBox" key={n}>
                      <small>{v.label}</small>
                      <div translate="no" dir="auto">
                        {v.a}
                      </div>
                      <b translate="no" dir="auto">
                        {v.b}
                      </b>
                      <Audio code={v.to} value={v.b} />
                    </div>
                  ))}
                </details>
              )}
            </>
          )}
          {i + 1 < steps.length && (
            <button className="primary" onClick={() => move(steps[i + 1])}>
              Next · {steps[i + 1].label}
            </button>
          )}
        </>
      )}
    </dialog>
  );
}
function Audio({ value, code }) {
  const [error, warn] = useState(false);
  return (
    <div className="jgTools">
      {[1, 0.72].map((speed) => (
        <button
          key={speed}
          onClick={() => {
            warn(false);
            speak(value, code, speed, () => warn(true));
          }}
        >
          <SpeakerHigh />
          {speed === 1 ? "Listen" : "Slow"}
        </button>
      ))}
      {error && <small>Voice unavailable. Show the text instead.</small>}
    </div>
  );
}
function Chat({ me, there, topic, show, features, user, add }) {
  const [reply, flip] = useState(false),
    [text, type] = useState(""),
    [result, set] = useState(""),
    [notice, say] = useState(""),
    [busy, wait] = useState(false);
  const from = reply ? there : me,
    to = reply ? me : there;
  const rev = useRef(0);
  useEffect(
    () => () => {
      rev.current++;
    },
    [],
  );
  function update(value) {
    rev.current++;
    type(value);
    say("");
    set("");
    wait(false);
  }
  function switchSide(v) {
    stopSpeech();
    flip(v);
    update("");
  }
  function output(a, b) {
    set(b);
    add(a, b, from, to);
  }
  async function send() {
    const a = text.trim(),
      n = ++rev.current;
    say("");
    wait(true);
    try {
      let b = from === to ? a : lookup(a, from, to);
      if (!b) b = (await deviceTranslation(a, from, to, ""))?.translation;
      if (n !== rev.current) return;
      if (!b) {
        if (!features.translate || !user)
          return say(
            "For new text, sign in and connect to an available translation service. Saved phrases work offline.",
          );
        if (!confirm("Send this text to a free translation provider?")) return;
        b = (
          await api("interpret", {
            lang: from,
            target: to,
            text: a,
            reference: "en",
            premium: false,
            consent: true,
          })
        ).translation;
      }
      if (n === rev.current) output(a, b);
    } catch (e) {
      if (n === rev.current) say(e.message);
    } finally {
      if (n === rev.current) wait(false);
    }
  }
  return (
    <>
      <div className="jgTools">
        <button aria-pressed={!reply} onClick={() => switchSide(false)}>
          I speak
        </button>
        <button aria-pressed={reply} onClick={() => switchSide(true)}>
          Hear their reply
        </button>
      </div>
      {result && (
        <div className="jgBox">
          <small>{names[to]} · Check the meaning</small>
          <b translate="no" dir="auto">
            {text}
          </b>
          <h2 translate="no" lang={to} dir="auto">
            {result}
          </h2>
          <Audio value={result} code={to} />
          <button onClick={() => show({ code: to, text: result })}>
            Show large
          </button>
        </div>
      )}
      {reply && there === "zh" && [0, 1, 2].includes(topic) && (
        <details>
          <summary>Examples you may hear</summary>
          {(topic === 0
            ? preparedReplies.slice(3, 5)
            : topic === 1
              ? preparedReplies.slice(0, 3)
              : preparedReplies.slice(5)
          ).map(({ zh: q, ru, en }) => (
            <p key={q} translate="no">
              {q}
              <br />
              {me === "ru" ? ru : en}
            </p>
          ))}
        </details>
      )}
      {!reply && !result && (
        <div className="jgQuick">
          {phrases[topic].slice(0, 2).map((r) => (
            <button
              key={r.en}
              className="jgPhrase"
              translate="no"
              onClick={() => {
                update(r[me] || r.en);
                if (r[there]) output(r[me] || r.en, r[there]);
                refocus();
              }}
            >
              <span>{r[me] || r.en}</span>
              <strong>{r[there] || "Translate online"}</strong>
            </button>
          ))}
        </div>
      )}
      <Mic key={from + reply} lang={from} onText={update} />
      <textarea
        aria-label="Review message"
        dir="auto"
        rows={2}
        maxLength={600}
        placeholder={names[from] + " · Speak or type, then review"}
        value={text}
        onChange={(e) => update(e.target.value)}
      />
      <button
        className="primary"
        disabled={!text.trim() || busy || text.length > 600}
        onClick={send}
      >
        {busy ? "Translating…" : "Translate → " + names[to]}
      </button>
      {notice && <p role="alert">{notice}</p>}
      {!reply && (
        <>
          <b>Quick phrases · {topics[topic]}</b>
          {!codes.includes(me) && (
            <small>
              English fallback for these prompts. You can speak in {names[me]}.
            </small>
          )}
          {phrases[topic].slice(result ? 0 : 2).map((r) => (
            <button
              className="jgPhrase"
              key={r.en}
              onClick={() => {
                update(r[me] || r.en);
                if (r[there]) output(r[me] || r.en, r[there]);
                else if (!r[me])
                  say("Select English as your input to translate this prompt.");
                refocus();
              }}
            >
              <span translate="no">{r[me] || r.en}</span>
              <strong translate="no">{r[there] || "Translate online"}</strong>
            </button>
          ))}
        </>
      )}
    </>
  );
  function refocus() {
    document.querySelector(".jgWindow").scrollTop = 0;
  }
}
function saveCard(lines, code) {
  if (
    !confirm("Save a photo containing your food requirements to this device?")
  )
    return;
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d");
  canvas.width = 1000;
  canvas.height = 2500;
  ctx.fillStyle = "#fff9ef";
  ctx.fillRect(0, 0, 1000, 1700);
  ctx.fillStyle = "#0a1830";
  ctx.font = "bold 36px sans-serif";
  ctx.fillText("jetgo   /   " + names[code], 55, 75);
  let y = 190;
  for (const text of [
    ...lines,
    "Please verify with staff · Translation not independently reviewed",
  ]) {
    ctx.font = "bold 42px sans-serif";
    ctx.fillStyle = "#822e10";
    let line = "";
    const tokens = Intl.Segmenter
      ? new Intl.Segmenter(code, { granularity: "word" }).segment(text)
      : Array.from(text, (segment) => ({ segment }));
    for (const { segment } of tokens) {
      if (ctx.measureText(line + segment).width > 880) {
        ctx.fillText(line, 55, y);
        line = "";
        y += 68;
      }
      line += segment;
    }
    ctx.fillText(line, 55, y);
    y += 105;
  }
  const a = document.createElement("a");
  a.download = "jetgo-chef-" + code + ".png";
  const photo = document.createElement("canvas");
  photo.width = canvas.width;
  photo.height = Math.min(canvas.height, y);
  photo.getContext("2d").drawImage(canvas, 0, 0);
  a.href = photo.toDataURL();
  a.click();
}
function Food({ me, there }) {
  const { profile, save } = useJourney();
  const [food, edit] = useState(profile.food || {}),
    [message, say] = useState(""),
    [full, expand] = useState(
      !!profile.food && chefLines(profile.food, "en").length > 0,
    );
  function patch(obj) {
    edit({ ...food, ...obj });
    say("Unsaved changes");
  }
  const code = codes.includes(there) ? there : "en",
    lines = chefLines(food, code);
  return (
    <>
      {code !== there && (
        <p>English fallback. No verified card in this language.</p>
      )}
      {!full && (
        <>
          <b>Dietary requirements</b>
          <small>
            Allergies and preferences stay separate. Save only on a private
            device. You can remove this card anytime.
          </small>
          {ingredients.map((v) => (
            <label className="jgPair" key={v.en}>
              <span translate="no">{v[me] || v.en}</span>
              <select
                value={food[v.en] || ""}
                onChange={(e) => patch({ [v.en]: e.target.value })}
              >
                <option value="">No restriction</option>
                <option value="allergy">Allergy</option>
                <option value="avoid">Avoid</option>
              </select>
            </label>
          ))}
          <label>
            <input
              type="checkbox"
              checked={!!food.mild}
              onChange={(e) => patch({ mild: e.target.checked })}
            />{" "}
            No spicy food
          </label>
          <div className="jgTools">
            <button
              onClick={() => save({ food }) && say("Saved on this device")}
            >
              Save card
            </button>
            <button
              onClick={() => {
                if (
                  confirm("Remove your saved food requirements?") &&
                  save({ food: null })
                ) {
                  edit({});
                  say("Removed");
                }
              }}
            >
              Delete
            </button>
          </div>
          <small role="status">{message}</small>
        </>
      )}
      {lines.length > 0 && (
        <>
          <button
            className="primary"
            onClick={() => {
              expand(!full);
              document.querySelector(".jgWindow").scrollTop = 0;
            }}
          >
            {full ? "Back to requirements" : "Show chef · " + names[code]}
          </button>
          <div className="jgChef" translate="no" lang={code}>
            {lines.map((s) => (
              <h2 key={s}>{s}</h2>
            ))}
          </div>
          {!full && (
            <div translate="no">
              {chefLines(food, me).map((s) => (
                <p key={s}>{s}</p>
              ))}
            </div>
          )}
          <Audio value={lines.join(". ")} code={code} />
          <button onClick={() => saveCard(lines, code)}>Save chef photo</button>
          <small>
            Translations have not been independently reviewed. Confirm
            ingredients and cross-contact directly with staff. A card cannot
            guarantee safe preparation.
          </small>
        </>
      )}
    </>
  );
}
function Quiz({ topic, me, there, show }) {
  const { profile, save } = useJourney(),
    key = me + "-" + there + "-" + topic;
  const cards = phrases[topic],
    progress = profile.progress || {},
    count = progress[key] || 0;
  const [index, next] = useState(count % cards.length),
    [answer, select] = useState(null);
  const card = cards[index],
    language = codes.includes(me) ? me : "en";
  if (!card[there] || language === there)
    return (
      <p>
        Choose two different pack languages for practice. Available in English,
        Russian, Chinese, Japanese, Thai, Vietnamese, Lao and Khmer.
      </p>
    );
  const correct = answer === card;
  const choices = [
    card,
    cards[(index + 1) % cards.length],
    cards[(index + 2) % cards.length],
  ];
  const offset = (index + 1) % 3;
  return (
    <>
      <b>
        {topics[topic]} · {index + 1} / {cards.length} · {count * 10} XP
      </b>
      <progress max={cards.length} value={index + Number(correct)} />
      <div className="jgBox">
        What does this mean?<h2 translate="no">{card[there]}</h2>
        <Audio value={card[there]} code={there} />
      </div>
      {[...choices.slice(offset), ...choices.slice(0, offset)].map((v) => (
        <button
          key={v.en}
          translate="no"
          disabled={correct}
          aria-pressed={answer === v}
          onClick={() => {
            select(v);
            if (v === card)
              save({ progress: { ...progress, [key]: count + 1 } });
          }}
        >
          {v[language]}
        </button>
      ))}
      {answer && (
        <strong role="status">
          {correct
            ? "Correct · +10 XP"
            : "Try again. Listen slowly for a clue."}
        </strong>
      )}
      {correct && (
        <button
          onClick={() => {
            next((index + 1) % cards.length);
            select(null);
          }}
        >
          {index === cards.length - 1 ? "Practise again" : "Next phrase"}
        </button>
      )}
      <button onClick={() => show({ text: card[there], code: there })}>
        Use this phrase now
      </button>
    </>
  );
}
