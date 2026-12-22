import React from "react";
import { api, types, time, languages } from "./shared";

function titles(data) {
  return Object.fromEntries(
    Object.keys(languages)
      .filter((lang) => data.get(lang))
      .map((lang) => [lang, data.get(lang)]),
  );
}
function wording({ copy = {} }) {
  const core = ["zh", "en", "ru", "de"];
  return (
    <>
      {core.map((lang, i) => (
        <label key={lang}>
          {["Chinese original", "English", "Russian", "German"][i]}
          <input
            maxLength={80}
            name={lang}
            defaultValue={copy[lang]}
            readOnly={i === 0 && !!copy.zh}
            required={i === 0}
          />
        </label>
      ))}
      <details>
        <summary>More offer languages</summary>
        {Object.entries(languages)
          .filter(([id]) => !core.includes(id))
          .map(([id, name]) => (
            <label key={id}>
              {name}
              <input name={id} maxLength={80} defaultValue={copy[id]} />
            </label>
          ))}
      </details>
    </>
  );
}
export function Business({ me, run, refresh, tell }) {
  const act = (route, data) =>
    run(async () => {
      const result = await api(route, data);
      await refresh();
      if (route === "estimate")
        tell(
          (result.band
            ? result.band.join("–") + " eligible travelers"
            : "Small audience · estimate hidden") +
            " · Daily cap " +
            result.cap,
        );
      else
        tell(
          {
            create: "Submitted for review.",
            send: "Campaign processed for eligible travelers.",
            redeem: "Redeemed once.",
            review: "Decision saved.",
          }[route],
        );
    });
  if (me.pending)
    return (
      <>
        <h3>Review queue</h3>
        {!me.pending.length && <p>No pending offers.</p>}
        {me.pending.map((o) => (
          <form
            key={o.id}
            onSubmit={(e) => {
              e.preventDefault();
              act("review", {
                id: o.id,
                approve: true,
                translations: titles(new FormData(e.target)),
              });
            }}
          >
            <b>
              {o.venue} · {types[o.category]} · {o.discount}% off ¥
              {o.price / 100}
            </b>
            <p>
              {o.service} · {o.remaining} places · ends {time(o.ends)}
            </p>
            {o.video && (
              <a target="_blank" rel="noopener noreferrer" href={o.video}>
                Check video
              </a>
            )}
            {wording(o)}
            <button className="primary">Approve wording and offer</button>
            <button
              type="button"
              onClick={() => act("review", { id: o.id, approve: false })}
            >
              Reject
            </button>
          </form>
        ))}
      </>
    );
  return (
    <>
      <h3>{me.shop.venue}</h3>
      <p>{me.shop.plan} plan · In-app campaigns only</p>
      <details>
        <summary>New offer</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.target),
              a = Object.fromEntries(data);
            act("create", {
              category: a.category,
              service: a.service,
              copy: titles(data),
              video: a.video,
              price: Math.round(+a.price * 100),
              discount: +a.discount,
              capacity: +a.capacity,
              starts: Date.now(),
              ends: Date.now() + 3600000 * +a.duration,
            });
          }}
        >
          <label>
            Category
            <select name="category">
              {Object.entries(types).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Service
            <select name="service">
              <option>table</option>
              <option>pickup</option>
              <option>visit</option>
            </select>
          </label>
          {wording({})}
          <small>
            Try 生煎包 or 豆浆. Drafts use the local glossary first. If
            configured, approved free AI services receives the title only.
          </small>
          <button
            className="plain"
            type="button"
            onClick={(event) => {
              const fields = event.currentTarget.form.elements;
              const title = fields.zh.value;
              run(async () => {
                const result = await api("draft", { title, consent: true });
                if (fields.zh.value !== title)
                  return tell("Title changed. Request a new draft.");
                for (const lang of ["en", "ru", "de"])
                  if (!fields[lang].value)
                    fields[lang].value = result.copy[lang];
                tell(
                  "Draft from " +
                    result.provider +
                    ". Check all translations before submitting.",
                );
              });
            }}
          >
            Draft missing translations
          </button>
          <label>
            Regular price in CNY
            <input type="number" name="price" required step=".01" min=".01" />
          </label>
          <label>
            Discount %
            <input
              type="number"
              name="discount"
              min="1"
              max="99"
              defaultValue="10"
              required
            />
          </label>
          <label>
            Places
            <input
              type="number"
              name="capacity"
              min="1"
              max="5000"
              defaultValue="10"
              required
            />
          </label>
          <label>
            Hours from now
            <input
              type="number"
              name="duration"
              min="1"
              max="168"
              defaultValue="4"
              required
            />
          </label>
          <label>
            Optional video URL · Instagram, TikTok, Douyin or Bilibili
            <input type="url" name="video" />
          </label>
          <button className="primary">Request review</button>
        </form>
      </details>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          act("redeem", {
            code: new FormData(e.target).get("code").trim().toUpperCase(),
          });
        }}
      >
        <label>
          Reservation code
          <input name="code" required />
        </label>
        <button className="plain">Redeem</button>
      </form>
      {me.offers.map((o) => (
        <section key={o.id}>
          <b>
            {o.copy.zh} · {o.ends <= Date.now() ? "expired" : o.state}
          </b>
          <p>
            {o.remaining} available · {o.reserved} reserved · {time(o.ends)}
          </p>
          {o.state === "live" &&
            o.ends > Date.now() &&
            (o.sent ? (
              <p>Campaign submitted</p>
            ) : (
              <>
                <button
                  className="plain"
                  onClick={() => act("estimate", { id: o.id })}
                >
                  Estimate audience
                </button>
                <button
                  className="primary"
                  onClick={() => act("send", { id: o.id })}
                >
                  Send once to matching travelers
                </button>
              </>
            ))}
        </section>
      ))}
    </>
  );
}
