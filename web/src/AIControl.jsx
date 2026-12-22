import React, { useEffect, useState } from "react";
import { api } from "./shared";
import "./control.css";

const date = (n) => new Date(n).toLocaleString();
export default function AIControl() {
  const [model, set] = useState(),
    [busy, wait] = useState(false),
    [message, tell] = useState(""),
    [consent, verify] = useState(false),
    [dirty, mark] = useState(false);
  async function load(action = "status", id) {
    if (busy) return;
    wait(true);
    tell("");
    try {
      const data = { action };
      if (id) data.id = id;
      if (action === "save") {
        const rows = model.providers;
        data.consent = consent;
        data.body = JSON.stringify({
          order: rows.map((p) => p.id),
          enabled: rows.filter((p) => p.enabled).map((p) => p.id),
          limits: Object.fromEntries(rows.map((p) => [p.id, p.daily])),
          markup: model.markup,
          automatic: model.automatic,
        });
      }
      set(await api("aiControl", data));
      mark(false);
      verify(false);
      tell(
        action === "save"
          ? "Saved. Refresh Jetgo to reload availability."
          : action === "test"
            ? "Provider returned a valid response."
            : "",
      );
    } catch (err) {
      tell(err.message);
      if (action === "test") {
        const latest = await api("aiControl", { action: "status" }).catch(
          () => null,
        );
        if (latest) set(latest);
      }
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  function update(fields) {
    set({ ...model, ...fields });
    mark(true);
    verify(false);
  }
  function edit(i, fields) {
    update({
      providers: model.providers.map((p, n) =>
        i === n ? { ...p, ...fields } : p,
      ),
    });
  }
  function move(i, by) {
    const list = [...model.providers];
    list.splice(i + by, 0, ...list.splice(i, 1));
    update({ providers: list });
  }
  return (
    <section className="aiControl">
      <header>
        <small>JETGO / ADMIN</small>
        <h1>AI Control Centre</h1>
        <b>Paid usage off · $0 budget</b>
      </header>
      <p>
        Only enable a connection after checking its billing plan. Jetgo cannot
        see provider invoices or disable charges in an external account.
      </p>
      <button className="quiet" disabled={busy} onClick={() => load()}>
        {dirty ? "Discard edits & refresh" : "Refresh status"}
      </button>
      {model && (
        <fieldset disabled={busy}>
          <label>
            <input
              type="checkbox"
              checked={model.automatic}
              onChange={(e) => update({ automatic: e.target.checked })}
            />{" "}
            Automatic switching
          </label>
          <small>
            Try the next verified free service if the first fails or runs out.
            Photos and video stay on Gemini. Tests use one selected service
            only.
          </small>
          <label>
            Quote markup % · estimates only
            <input
              type="number"
              min="0"
              max="500"
              value={model.markup}
              onChange={(e) => update({ markup: Number(e.target.value) })}
            />
          </label>
          <h2>Provider priority</h2>
          <p>
            Move providers up or down. Calls include failed attempts. The bars
            show Jetgo limits over 24 hours, not external balances. Character
            reservations cover 31 days.
          </p>
          {model.providers.map((p, i) => {
            const ratio = Math.max(
              p.calls / Math.max(p.daily, 1),
              p.characters ? p.used / p.characters : 0,
            );
            const alert = [100, 90, 75].find((n) => ratio >= n / 100);
            return (
              <section className="aiProvider" key={p.id}>
                <div className="aiTitle">
                  <strong>
                    {i + 1}. {p.name}
                  </strong>
                  <div>
                    <button
                      aria-label={"Move " + p.name + " up"}
                      disabled={!i}
                      onClick={() => move(i, -1)}
                    >
                      ↑
                    </button>
                    <button
                      aria-label={"Move " + p.name + " down"}
                      disabled={i === model.providers.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      ↓
                    </button>
                  </div>
                </div>
                <small>{p.types.join(" · ")}</small>
                <label>
                  <input
                    type="checkbox"
                    checked={p.enabled}
                    disabled={!p.configured}
                    onChange={(e) => edit(i, { enabled: e.target.checked })}
                  />
                  {!p.configured
                    ? "Setup required"
                    : p.enabled
                      ? "Enabled"
                      : "Configured · off"}
                </label>
                <code>{p.keys.join(" + ")}</code>
                <progress
                  max="1"
                  value={Math.min(1, ratio)}
                  aria-label={p.name + " quota"}
                />
                <div className="aiTitle">
                  <span>{p.calls} calls used</span>
                  <label>
                    Daily cap
                    <input
                      type="number"
                      min="1"
                      max="10000"
                      value={p.daily}
                      onChange={(e) =>
                        edit(i, { daily: Number(e.target.value) })
                      }
                    />
                  </label>
                </div>
                {p.characters && (
                  <small>
                    {p.used.toLocaleString()} / {p.characters.toLocaleString()}{" "}
                    characters reserved
                  </small>
                )}
                {alert && <p role="alert">{alert}% threshold reached</p>}
                {p.until > Date.now() && (
                  <p role="alert">Paused until {date(p.until)}</p>
                )}
                {p.voiceUntil > Date.now() && (
                  <p role="alert">Speech paused until {date(p.voiceUntil)}</p>
                )}
                {p.reset > 0 && (
                  <small>Oldest call expires {date(p.reset)}</small>
                )}
                {p.rows.map((r) => (
                  <p key={r.status + r.category}>
                    {r.category || "Previous version"} · {r.status} × {r.n} ·{" "}
                    {date(r.latest)}
                  </p>
                ))}
                <button
                  className="quiet"
                  disabled={dirty || !p.enabled || p.until > Date.now()}
                  onClick={() => load("test", p.id)}
                >
                  Test {p.name}
                </button>
              </section>
            );
          })}
          <label>
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => verify(e.target.checked)}
            />{" "}
            I verified that newly enabled projects have a free-only plan or a
            hard provider-side block on paid overages.
          </label>
          <button
            className="primary"
            disabled={!dirty}
            onClick={() => load("save")}
          >
            Save AI settings
          </button>
        </fieldset>
      )}
      {message && (
        <p className="aiNotice" role="status">
          {message}
        </p>
      )}
    </section>
  );
}
