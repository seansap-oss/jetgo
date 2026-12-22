import { RoomEditor, RoomInfo } from "./Stay";
import React, { useEffect, useState } from "react";
import { api, languages } from "./shared";
import { cityNames } from "../../modules/journey/markets.mjs";
import { businessTypes, networks } from "../../modules/journey/atlas.mjs";
import { Atlas } from "./Atlas";
export function ProfileEditor({ city, features }) {
  const [p, edit] = useState({ name: "", city, type: "cafe" }),
    [record, show] = useState(),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  async function upload(file, kind) {
    if (!file) return;
    const image = kind === "image";
    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const magic = String.fromCharCode(...bytes);
    const format = magic.startsWith("\xff\xd8\xff")
      ? "image/jpeg"
      : magic.startsWith("\x89PNG\r\n\x1a\n")
        ? "image/png"
        : magic.startsWith("RIFF") && magic.slice(8) === "WEBP"
          ? "image/webp"
          : magic.slice(4, 8) === "ftyp"
            ? "video/mp4"
            : "";
    if (!format || format !== file.type || !format.startsWith(kind + "/"))
      return say("Select a valid JPEG, PNG, WebP or MP4 file.");
    if (file.size > (image ? 5 : 20) * 1048576)
      return say("Choose an image under 5 MB or MP4 under 20 MB.");
    if (
      !confirm(
        "Upload this file for private scanning and public listing review? Only use media you have rights to share.",
      )
    )
      return;
    wait(true);
    try {
      const { id, block } = await api("media", {
        action: "begin",
        size: file.size,
        mime: format,
      });
      for (let offset = 0; offset < file.size; offset += block) {
        const content = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result.split(",")[1]);
          reader.onerror = () => reject(Error("Cannot read file"));
          reader.readAsDataURL(file.slice(offset, offset + block));
        });
        await api("media", {
          action: "part",
          part: offset / block,
          id,
          content,
        });
      }
      const value = await api("media", { action: "finish", id });
      edit((old) => ({
        ...old,
        [image ? "photo" : "video"]: value.url,
      }));
      say("Scanned and uploaded. Submit the new listing for review.");
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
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
            "Send only the following brief to approved free AI services for a short draft?\n" + text,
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
        A reviewer approves public profiles. Merchant campaigns need separate
        authorization.
      </p>
      <fieldset className="profileFields" disabled={busy}>
        {field("name", "Business name", 80, true)}
        {field("zh", "Chinese name", 80)}
        <details>
          <summary>Additional translated names</summary>
          {Object.keys(p.names || {}).map((l) => (
            <label key={l}>
              {languages[l]}
              <input
                maxLength={80}
                value={p.names[l]}
                onChange={(e) =>
                  edit({ ...p, names: { ...p.names, [l]: e.target.value } })
                }
              />
              <button
                type="button"
                onClick={() => {
                  const names = { ...p.names };
                  delete names[l];
                  edit({ ...p, names });
                }}
              >
                Remove
              </button>
            </label>
          ))}
          <select
            aria-label="Add translated name"
            value=""
            disabled={Object.keys(p.names || {}).length >= 10}
            onChange={(e) => {
              if (e.target.value)
                edit({ ...p, names: { ...p.names, [e.target.value]: "" } });
            }}
          >
            <option value="">Add a language</option>
            {Object.keys(languages)
              .filter(
                (l) =>
                  !["en", "zh"].includes(l) && !Object.hasOwn(p.names || {}, l),
              )
              .map((l) => (
                <option value={l} key={l}>
                  {languages[l]}
                </option>
              ))}
          </select>
        </details>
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
        {field("range", "Price range · e.g. ¥15–35 per person", 90)}
        {field("specialty", "Specialty or signature experience", 180)}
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
            Help me write with approved free AI services
          </button>
        )}
        <RoomEditor {...{ p, edit }} />
        <details>
          <summary>Photos, video and social links</summary>
          {features.media ? (
            <>
              <label>
                Public cover · 5 MB
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => upload(e.target.files[0], "image")}
                />
              </label>
              <label>
                Public video · MP4, 20 MB
                <input
                  type="file"
                  accept="video/mp4"
                  onChange={(e) => upload(e.target.files[0], "video")}
                />
              </label>
            </>
          ) : (
            <p>Use hosted links below. Direct uploads are currently off.</p>
          )}
          {field(
            "photo",
            "Cover photo · Cloudinary or Unsplash HTTPS URL",
            260,
          )}
          <label>
            Gallery · up to eight extra Cloudinary or Unsplash links, one per
            line
            <textarea
              rows={4}
              value={(p.gallery || []).join("\n")}
              onChange={(e) =>
                edit({ ...p, gallery: e.target.value.split("\n") })
              }
            />
          </label>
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
          <p>
            {p.specialty} {p.range}
          </p>
          {Object.entries(p.names || {}).map(([l, name]) => (
            <p key={l}>
              {l} · {name}
            </p>
          ))}
          {p.gallery?.map((url, i) => (
            <a key={url} href={url} target="_blank" rel="noreferrer">
              Photo {i + 1} ↗{" "}
            </a>
          ))}
          <RoomInfo p={p} />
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
