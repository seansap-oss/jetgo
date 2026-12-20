import React, { useEffect, useState } from "react";
import { api } from "./shared";
import { cityNames } from "../../modules/journey/china.mjs";
import { businessTypes, networks } from "../../modules/journey/atlas.mjs";
import { Atlas } from "./Atlas";
export function ProfileEditor({ city, features }) {
  const [p, edit] = useState({ name: "", city, type: "cafe" }),
    [record, show] = useState(),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  function field(k, n, maxLength, required = false) {
    return (
      <label key={k}>
        {n}
        <input
          required={required}
          type={maxLength === 260 ? "url" : "text"}
          maxLength={maxLength}
          value={p[k] || ""}
          onChange={(e) => edit({ ...p, [k]: e.target.value })}
        />
      </label>
    );
  }
  async function run(action) {
    wait(true);
    say("");
    try {
      if (action === "describe") {
        const text = [p.name, businessTypes[p.type], p.city, p.description]
          .filter(Boolean)
          .join(" · ");
        if (
          !confirm(
            "Send only the following brief to Groq for a short draft?\n" + text,
          )
        )
          return;
        const s = await api("profiles", { action, consent: true, text });
        edit((prev) => ({ ...prev, description: s.slice(0, 500) }));
        say("Review this draft before submitting.");
      } else {
        const row = await api(
          "profiles",
          action === "submit" ? { action, ...p } : { action },
        );
        show(row);
        if (row) edit(row.draft);
        if (action === "submit")
          say("Submitted for review. Your account stays free.");
      }
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    run("mine");
  }, []);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run("submit");
      }}
    >
      <p>
        Free listing · {record?.status || "New business"}{" "}
        {record && " · " + record.visits + " signed-in opens in 30 days"}
      </p>
      <p>
        Use fictional details for this pilot. A reviewer approves public
        profiles. Merchant campaigns need separate authorization.
      </p>
      <fieldset className="profileFields" disabled={busy}>
        {field("name", "Business name", 80, true)}
        {field("zh", "Chinese name", 80)}
        <label>
          City
          <select
            value={p.city}
            onChange={(e) => edit({ ...p, city: e.target.value, point: null })}
          >
            {cityNames.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          Category
          <select
            value={p.type}
            onChange={(e) => edit({ ...p, type: e.target.value })}
          >
            {Object.entries(businessTypes).map(([k, n]) => (
              <option key={k} value={k}>
                {n}
              </option>
            ))}
          </select>
        </label>
        {field("address", "Public address", 140, true)}
        <small>Tap the map to place your public business pin.</small>
        <Atlas
          city={p.city}
          rows={p.point ? [p] : []}
          onPin={(point) => edit({ ...p, point })}
        />
        {p.point && (
          <button type="button" onClick={() => edit({ ...p, point: null })}>
            Remove pin
          </button>
        )}
        {field("hours", "Opening hours", 100, true)}
        {field("price", "Optional starting price in CNY", 10)}
        <label>
          About your business
          <textarea
            required
            maxLength={500}
            rows={5}
            value={p.description || ""}
            onChange={(e) => edit({ ...p, description: e.target.value })}
          />
        </label>
        {features.ai && (
          <button
            className="link"
            type="button"
            disabled={!p.name}
            onClick={() => run("describe")}
          >
            Help me write with Groq
          </button>
        )}
        <details>
          <summary>Photos, video and social links</summary>
          {field(
            "photo",
            "Cover photo · Cloudinary or Unsplash HTTPS URL",
            260,
          )}
          {field("video", "Video · Cloudinary HTTPS URL", 260)}
          {Object.keys(networks).map((k) => field(k, k + " URL", 260))}
        </details>
        <button className="primary">Submit for review</button>
        {record?.live && (
          <button type="button" onClick={() => run("unpublish")}>
            Unpublish
          </button>
        )}
      </fieldset>
      <p role="status">{busy ? "Working…" : msg}</p>
    </form>
  );
}
export function ProfileReviews() {
  const [rows, show] = useState([]),
    [err, say] = useState("");
  async function load(data = { action: "queue" }) {
    try {
      show(await api("profiles", data));
    } catch (e) {
      say(e.message);
    }
  }
  useEffect(() => {
    load();
  }, []);
  return (
    <details>
      <summary>Business profiles · {rows.length} pending</summary>
      {rows.map((p) => (
        <section key={p.version}>
          <strong>
            {p.name} · {p.city}
          </strong>
          <p>
            {businessTypes[p.type]} · {p.zh} · {p.address} · {p.hours} ·{" "}
            {p.point?.join(", ")}
          </p>
          <p>{p.description}</p>
          {["photo", "video", ...Object.keys(networks)]
            .filter((k) => p[k])
            .map((k) => (
              <p key={k}>
                <a href={p[k]} target="_blank" rel="noreferrer">
                  {k} · {p[k]}
                </a>
              </p>
            ))}
          {(p.photo || p.video) && (
            <button
              className="plain"
              onClick={() =>
                load({
                  action: "review",
                  version: p.version,
                  approve: true,
                  sponsored: true,
                })
              }
            >
              Publish as sponsored feature
            </button>
          )}
          {[true, false].map((approve) => (
            <button
              className="plain"
              key={String(approve)}
              onClick={() =>
                load({ action: "review", version: p.version, approve })
              }
            >
              {approve ? "Publish profile" : "Request changes"}
            </button>
          ))}
        </section>
      ))}
      {err}
    </details>
  );
}
