import React from "react";
export function Help({ open, videos = [] }) {
  return (
    <div className="jgHelp">
      <h3>Arriving in China</h3>
      <video
        controls
        playsInline
        preload="none"
        poster="/lane.webp"
        src="/arrivals-v1.mp4"
      />
      {videos.map((v, i) => (
        <a key={i} href={v.url} target="_blank" rel="noreferrer">
          ▶ {v.name} ↗
        </a>
      ))}
      {[
        [
          "Explore",
          "Choose a city",
          "Search by English or Chinese name, or tap the location pin. Swipe across the main picture. Open ↕ to browse vertically.",
        ],
        [
          "Businesses",
          "Find local businesses",
          "Choose a category or search by name. Tap a price pin to open the listing, then use Directions.",
        ],
        [
          "Share a post",
          "Share from another app",
          "On supported phones, install Jetgo and choose Share → Jetgo. You can also paste a public link here.",
        ],
        [
          "Translate",
          "Practise Mandarin",
          "Choose Quiz or Practice. Open Everyday Mandarin, select a situation and tap a Chinese sentence to hear it. Use the Translate screen to type your own response.",
        ],
        [
          "Languages",
          "Set up hybrid labels",
          "Choose up to three languages. English is added for a single non-English choice. Include Chinese for addresses you can show locally.",
        ],
      ].map(([page, title, body]) => (
        <details key={page}>
          <summary>{title}</summary>
          <p>{body}</p>
          <button onClick={() => open(page)}>Open {page} →</button>
        </details>
      ))}
    </div>
  );
}
