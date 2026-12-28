import React from "react";
import { FilePdf } from "@phosphor-icons/react";
import { phrases, topics } from "../../modules/journey/companion.mjs";
import { guideFor } from "../../modules/journey/markets.mjs";
import { iso, entry } from "../../modules/journey/landing.mjs";
export function Pack({ city, lang, days = [] }) {
  function print() {
    const w = window.open("", "_blank");
    if (!w) return alert("Allow a new tab to print your travel guide.");
    w.opener = null;
    const d = w.document;
    d.title = "Jetgo · " + city;
    function add(tag, text) {
      const el = d.createElement(tag);
      el.textContent = text;
      d.body.append(el);
      return el;
    }
    add(
      "style",
      "body{font:16px/1.45 system-ui;color:#102443;max-width:780px;margin:auto;padding:20px}h2{color:#075950;break-after:avoid}p{break-inside:avoid;white-space:pre-wrap}button{padding:12px}@media print{button{display:none}}",
    );
    add("button", "Print / Save PDF").onclick = () => w.print();
    add("h1", "jetgo  /  " + city);
    add(
      "p",
      "Connect to airport Wi-Fi or arrange a SIM. Check immigration requirements with the official source. Collect bags and clear customs. Confirm your hotel and transport. Follow airport signs for the local order.",
    );
    const links = entry[iso(city)];
    add("p", links[0] + "\n" + links[2] + "\n" + links[3]);
    for (const day of days) {
      add("h2", day.date + " · " + day.city);
      if (day.warning) add("p", day.warning);
      for (const item of day.items) add("p", item.time + "  " + item.label);
    }
    const code = guideFor(city)?.langCode.split("-")[0] || "zh";
    phrases.forEach((list, i) => {
      add("h2", topics[i]);
      for (const row of list)
        add("p", (row[lang] || row.en) + "\n" + row[code]);
    });
    w.print();
  }
  return (
    <div className="jgTools">
      <button onClick={print}>
        <FilePdf /> Arrival guide · Print / Save PDF
      </button>
    </div>
  );
}
