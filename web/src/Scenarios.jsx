import React, { useState } from "react";
import { SpeakerHigh, Star } from "@phosphor-icons/react";
import { pinyin } from "pinyin-pro";
const mandarin = [
  [
    "Food",
    "🥟",
    "You’re ordering breakfast.",
    "请给我一份饺子。",
    "One serving of dumplings, please.",
    "Can I have the bill?",
    "请问，这个辣吗？",
    "Is this spicy?",
    "Can I pay by card?",
    "Point at the menu and use 请问 to start a question politely.",
  ],
  [
    "Travel",
    "🚕",
    "You’ve collected your luggage.",
    "请问，出租车候车点在哪里？",
    "Where is the taxi stand?",
    "Where is baggage claim?",
    "请问，洗手间在哪里？",
    "Where is the restroom?",
    "Where can I get a taxi?",
    "Keep the Chinese address handy to show your driver.",
  ],
  [
    "Daily life",
    "🛒",
    "You’re shopping at a market.",
    "这个多少钱？",
    "How much is this?",
    "What time is it?",
    "可以用现金吗？",
    "Can I pay in cash?",
    "Can I try it on?",
    "这个 means this one. Point at the item as you speak.",
  ],
  [
    "Meeting people",
    "👋",
    "You’re meeting another traveller.",
    "你好，我可以坐这里吗？",
    "Hello, may I sit here?",
    "Would you like to take a walk?",
    "你也喜欢旅行吗？",
    "Do you like travelling too?",
    "Do you live here?",
    "Start with a shared interest. Give people space to decline.",
  ],
  [
    "Dating",
    "🌷",
    "You’d like to ask someone out.",
    "你愿意一起喝杯咖啡吗？",
    "Would you like to have coffee together?",
    "Do you work here?",
    "没关系，祝你今天愉快！",
    "No problem, have a great day!",
    "What’s your phone number?",
    "Use the same invitation with any gender. Accept a no or hesitation without pushing.",
  ],
  [
    "Partners",
    "🫶",
    "You’re planning an evening together.",
    "你今晚想吃什么？",
    "What would you like to eat tonight?",
    "Where is the station?",
    "我们一起散步吧。",
    "Let’s take a walk together.",
    "We should order tea.",
    "吧 softens a suggestion. Pause for the other person’s preference.",
  ],
  [
    "Business",
    "💼",
    "You’re visiting a supplier.",
    "您好，很高兴认识您。",
    "Hello, it’s a pleasure to meet you.",
    "What is your price?",
    "方便发一份报价单吗？",
    "Could you send a quotation?",
    "Can we postpone the meeting?",
    "您 is a respectful way to address someone in a formal setting.",
  ],
  [
    "Public speaking",
    "🎤",
    "You’re addressing a group.",
    "大家好，感谢大家今天来参加。",
    "Hello everyone, thank you for coming today.",
    "Let’s take a break.",
    "大家有什么问题吗？",
    "Does anyone have questions?",
    "Where are the slides?",
    "大家 addresses everyone. Pause after the greeting.",
  ],
];
export function Scenarios({ speak, usePhrase, guide, phrases }) {
  const code = guide?.langCode || "zh-CN";
  const lessons = guide
    ? [
        ["Station", "🚆", "You’re buying a ticket."],
        ["Food", "🍜", "You’re ordering a meal."],
        ["Stays", "🏨", "You’re checking in."],
        ["Directions", "🗺️", "You’re finding your way."],
      ].flatMap(([title, icon, prompt]) => {
        const pool = phrases.filter((r) => r[0] === title);
        return [0, 2].map((n, i) => [
          title + " " + (i + 1),
          icon,
          prompt,
          pool[n][2],
          pool[n][1],
          pool[4][1],
          pool[n + 1][2],
          pool[n + 1][1],
          pool[n][1],
          "",
        ]);
      })
    : mandarin;
  const [topic, pick] = useState(0),
    [part, next] = useState(0),
    [answer, choose] = useState(null),
    [written, write] = useState(""),
    [score, award] = useState(0),
    [swap, shuffle] = useState(() => Math.random() < 0.5);
  const row = lessons[topic],
    i = part ? 6 : 3,
    phrase = row[i],
    choices = [row[i + 1], row[i + 2]];
  if (swap) choices.reverse();
  const correct = answer === row[i + 1];
  function reset(t, s) {
    pick(t);
    next(s);
    choose(null);
    write("");
    shuffle(Math.random() < 0.5);
  }
  return (
    <details className="jgLesson">
      <summary>
        {guide
          ? guide.language + " · 8 mini lessons"
          : "Everyday Mandarin · 8 mini lessons"}
      </summary>
      <div className="jgLine">
        <select
          aria-label="Practice situation"
          value={topic}
          onChange={(e) => reset(+e.target.value, 0)}
        >
          {lessons.map(([title], n) => (
            <option key={title} value={n}>
              {title}
            </option>
          ))}
        </select>
        <b>
          <Star weight="fill" /> {score}
        </b>
      </div>
      <div className="jgStage" key={phrase}>
        <svg viewBox="0 0 120 105" width="100" aria-hidden="true">
          <g className="jgFriend">
            <path
              fill="#093732"
              d="M18 88Q4 63 24 28L15 4Q37 3 45 17Q60 12 74 17Q94 1 105 5L96 30Q121 70 97 88Z"
            />
            <ellipse cx="59" cy="58" rx="38" ry="33" fill="#fff5df" />
            <g fill="#102032">
              <circle cx="44" cy="52" r="5" />
              <circle cx="74" cy="52" r="5" />
            </g>
            <path
              d="M51 65Q59 76 67 65"
              stroke="#102032"
              strokeWidth="4"
              fill="none"
            />
            <path
              d="M23 82Q60 99 94 81"
              fill="none"
              stroke="#ed570a"
              strokeWidth="10"
              strokeLinecap="round"
            />
          </g>
        </svg>
        <span>{row[1]}</span>
        <p>{row[2]}</p>
      </div>
      <button
        type="button"
        className="jgPhrase"
        lang={code}
        onClick={() => speak(phrase, code, 0.82)}
      >
        <SpeakerHigh />
        {phrase}
      </button>
      {!guide && <p>{pinyin(phrase)}</p>}
      <h3>What does it mean?</h3>
      {choices.map((c) => (
        <button
          type="button"
          className="plain"
          key={c}
          aria-pressed={c === answer}
          disabled={correct}
          onClick={() => {
            choose(c);
            if (c === row[i + 1]) award((n) => n + 1);
          }}
        >
          {c}
        </button>
      ))}
      <p role="status">
        {correct
          ? "Correct! " + row[9]
          : answer
            ? "Try again. Tap the phrase to hear it slowly."
            : ""}
      </p>
      {correct && (
        <button
          type="button"
          className="primary"
          onClick={() =>
            reset(part ? (topic + 1) % lessons.length : topic, 1 - part)
          }
        >
          Next {part ? "topic" : "phrase"} →
        </button>
      )}
      <label>
        {guide ? "Practise your own phrase" : "Practise your own Mandarin"}
        <input
          dir="auto"
          maxLength={300}
          placeholder="Type or paste here"
          value={written}
          onChange={(e) => write(e.target.value)}
        />
      </label>
      {written.trim() && (
        <>
          {!guide && <p>{pinyin(written)}</p>}
          <button type="button" onClick={() => speak(written, code, 0.8)}>
            Listen to your sentence
          </button>
        </>
      )}
      <button type="button" onClick={() => usePhrase(written.trim() || phrase)}>
        Open in Translate
      </button>
    </details>
  );
}
