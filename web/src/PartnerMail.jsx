import React, { useState, useEffect } from "react";
import { api, areas } from "./shared";
const template =
  "您好！jetgo 诚邀您免费展示服务、照片和营业时间，方便国际旅客用自己的语言咨询。预订由商家确认。欢迎回复您希望提供的优惠、有效期和使用条件。";
export default function PartnerMail({ status, manage }) {
  const [rows, put] = useState([]),
    [area, where] = useState(""),
    [cat, type] = useState(""),
    [body, write] = useState(template),
    [stage, step] = useState(0),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    [approved, choose] = useState([]),
    [reports, report] = useState([]);
  useEffect(() => {
    api("partners", { action: "list" })
      .then((r) => put(r.contacts))
      .catch((e) => say(e.message));
  }, []);
  const subset = rows.filter(
    (x) => (!area || x.area === area) && (!cat || x.category === cat),
  );
  const eligible = [
    ...new Map(
      subset
        .filter((x) => x.consent === "Opted in" && x.stage !== "Do not contact")
        .map((x) => [x.contact.toLowerCase(), x]),
    ).values(),
  ];
  const selection = eligible.filter((r) => approved.includes(r.id));
  async function run(fn) {
    wait(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  const filter = (label, key, value, change) => (
    <label>
      {label}
      <select
        disabled={stage > 0}
        value={value}
        onChange={(e) => {
          change(e.target.value);
          choose([]);
          write(template);
        }}
      >
        <option value="">All</option>
        {[...new Set(rows.map((x) => x[key]))].map((v) => (
          <option key={v} value={v}>
            {key === "area" ? areas[v] : v}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div>
      <div className="cnLine">
        <h2>Partner mail</h2>
        <span>{status.ready ? status.from : "Sender offline"}</span>
      </div>
      <div className="cnSteps">
        {["Audience", "Draft", "Review", "Send & track"].map((x, i) => (
          <button
            disabled={busy || i > stage}
            className={i === stage ? "selected" : ""}
            key={x}
            onClick={() => step(i)}
          >
            {i + 1} · {x}
          </button>
        ))}
      </div>
      <div className="cnMail">
        <aside>
          <h3>Who will receive this?</h3>
          {filter("City", "area", area, where)}
          {filter("Industry", "category", cat, type)}
          <p>
            {eligible.length} eligible · {subset.length - eligible.length}{" "}
            excluded
          </p>
          <button onClick={manage}>Manage consent →</button>
        </aside>
        <section>
          {stage === 0 ? (
            <>
              <h3>Choose up to 20 partners</h3>
              <p>
                Only saved, opted-in contacts. Review opt-outs in your mailbox
                first.
              </p>
              {eligible.map((r) => (
                <label className="check" key={r.id}>
                  <input
                    type="checkbox"
                    checked={approved.includes(r.id)}
                    disabled={!approved.includes(r.id) && approved.length >= 20}
                    onChange={(e) => {
                      write(template);
                      choose(
                        e.target.checked
                          ? [...approved, r.id]
                          : approved.filter((id) => id !== r.id),
                      );
                    }}
                  />
                  {r.name} · {r.contact}
                </label>
              ))}
              <button
                className="primary"
                disabled={!selection.length}
                onClick={() => step(1)}
              >
                Draft invitation
              </button>
            </>
          ) : stage === 1 ? (
            <>
              <h3>Chinese invitation</h3>
              <p>广告 | jetgo 旅游合作邀请</p>
              <textarea
                rows={8}
                maxLength={1200}
                value={body}
                onChange={(e) => write(e.target.value)}
              />
              <button
                disabled={busy || !selection.length}
                onClick={() => {
                  if (
                    confirm(
                      selection.length === 1
                        ? "Send the selected business name, category, area and notes to approved free AI services?"
                        : "Send industries and region to approved free AI services for a shared invitation?",
                    )
                  )
                    run(async () =>
                      write(
                        await api("partners", {
                          action:
                            selection.length === 1 ? "draft" : "groupDraft",
                          ids: selection.map((x) => x.id),
                          consent: true,
                          id: selection[0].id,
                        }),
                      ),
                    );
                }}
              >
                {selection.length === 1
                  ? "Personalize with AI"
                  : "Draft for this group with AI"}
              </button>
              <p>
                For groups, use a shared invitation. The sender and opt-out line
                are appended automatically.
              </p>
              <button
                disabled={!body.trim() || busy}
                className="primary"
                onClick={() => step(2)}
              >
                Review recipients
              </button>
            </>
          ) : stage === 2 ? (
            <>
              <b>广告 | jetgo 旅游合作邀请</b>
              <p style={{ whiteSpace: "pre-line" }}>{body}</p>
              <p>jetgo · 如需退订，请回复“退订”。 {status.reply}</p>
              {selection.map((r) => (
                <p key={r.id}>
                  {r.name} · {r.contact}
                </p>
              ))}
              <button
                disabled={!selection.length || !status.ready || busy}
                className="primary"
                onClick={() => {
                  if (
                    confirm(
                      "Send individual emails to " +
                        selection.length +
                        " approved contacts now?",
                    )
                  )
                    run(async () => {
                      report([]);
                      for (const r of selection) {
                        const v = await api("mail", {
                          action: "send",
                          id: r.id,
                          contact: r.contact,
                          updated: r.updated,
                          body,
                          confirm: true,
                        });
                        report((prev) => [...prev, r.name + " · " + v.state]);
                        if (v.state !== "Accepted") break;
                      }
                      step(3);
                    });
                }}
              >
                {status.ready
                  ? "Approve and send"
                  : "Connect sender before sending"}
              </button>
            </>
          ) : (
            <p>
              Check delivery and unsubscribe requests in your mailbox. Record
              any opt-outs in Partners before continuing.
            </p>
          )}
          {reports.map((r, i) => (
            <p key={i}>{r}</p>
          ))}
          <p role="status">{msg}</p>
        </section>
      </div>
      <details>
        <summary>Recent mail attempts</summary>
        {status.log.map((r, i) => (
          <p key={i}>
            {new Date(r.stamp).toLocaleString()} ·{" "}
            {rows.find((x) => x.id === r.partner)?.name} · {r.state}
          </p>
        ))}
      </details>
    </div>
  );
}
