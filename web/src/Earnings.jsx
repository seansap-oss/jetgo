import React, { useState } from "react";
import { api } from "./shared";
import { products, currencies } from "../../modules/booking/catalog.mjs";
export default function Earnings() {
  const [data, set] = useState(null),
    [busy, wait] = useState(false),
    [error, say] = useState("");
  async function load(action = "report", fields = {}) {
    wait(true);
    say("");
    try {
      set(await api("travel", { action, ...fields }));
      return true;
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  function settle(row, status) {
    if (
      confirm(
        "Record " +
          row.reference +
          " as " +
          status +
          "? This only updates jetgo’s ledger.",
      )
    )
      load("settle", { id: row.id, status });
  }
  return (
    <details
      onToggle={(e) => {
        if (e.currentTarget.open && !data) load();
      }}
    >
      <summary>Bookings & earnings</summary>
      {error && <p role="alert">{error}</p>}
      {data && (
        <>
          <button disabled={busy} onClick={() => load()}>
            Refresh report
          </button>
          <h3>Referral links</h3>
          <p>
            {data.providers
              .filter((x) => x.configured)
              .map((x) => x.product)
              .join(", ") || "None configured"}{" "}
            · Duffel flights {data.air ? "configured" : "off"} · stays{" "}
            {data.stays ? "configured" : "off"}
          </p>
          <h3>Outbound clicks · 30 days</h3>
          <p>
            Approximate, including repeats. Clicks earn no recorded revenue.
          </p>
          {data.outbound.map((x) => (
            <p key={x.product + x.provider + x.tracked}>
              {x.product} · {x.provider} · {x.tracked ? "referral" : "ordinary"}{" "}
              · {x.clicks}
            </p>
          ))}
          <h3>AI usage · 24 hours</h3>
          {data.ai.map((x) => (
            <p key={x.provider + x.status}>
              {x.provider} · {x.calls} {x.status} · estimated USD{" "}
              {(x.cost / 1e9).toFixed(6)} cost, {(x.price / 1e9).toFixed(6)}{" "}
              list price
            </p>
          ))}
          <h3>Partner statements · all time</h3>
          <p>
            Manual entries only. Record commission amounts, merchant revenue or
            expenses. Net cash includes paid entries less paid expenses. Enter
            AI invoices separately as expenses.
          </p>
          {currencies.map((c) => {
            const rows = data.entries.filter((x) => x.currency === c);
            const sum = (status, source) =>
              (
                rows
                  .filter(
                    (x) =>
                      x.status === status &&
                      (source ? x.source === source : true),
                  )
                  .reduce(
                    (a, x) =>
                      a +
                      (x.source === "Expense" && !source ? -x.cents : x.cents),
                    0,
                  ) / 100
              ).toFixed(2);
            return rows.length ? (
              <p key={c}>
                <b>
                  {c} · Net cash {sum("Paid")}
                </b>
                <br />
                Merchant receipts {sum("Paid", "Merchant")} · Costs{" "}
                {sum("Paid", "Expense")} · Net pending {sum("Pending")} ·
                Confirmed {sum("Confirmed")} · Reversed {sum("Reversed")}
              </p>
            ) : null;
          })}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = e.currentTarget,
                { amount, ...fields } = Object.fromEntries(new FormData(f));
              if (
                await load("record", {
                  ...fields,
                  cents: Math.round(Number(amount) * 100),
                })
              )
                f.reset();
            }}
          >
            <label>
              Source
              <select name="source">
                {[...products, "Merchant", "Expense"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Unique statement ID · no passenger data
              <input required maxLength="50" name="reference" />
            </label>
            <label>
              Currency
              <select name="currency">
                {currencies.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Amount
              <input
                name="amount"
                type="number"
                required
                step="0.01"
                min="0.01"
              />
            </label>
            <button disabled={busy}>Record pending entry</button>
          </form>
          {data.entries.map((row) => (
            <div key={row.id}>
              <p>
                <strong>
                  {row.reference} · {row.source}
                </strong>{" "}
                · {row.currency} {(row.cents / 100).toFixed(2)} · {row.status}
              </p>
              {["Pending", "Confirmed"].includes(row.status) && (
                <button
                  disabled={busy}
                  onClick={() =>
                    settle(row, row.status === "Pending" ? "Confirmed" : "Paid")
                  }
                >
                  {row.status === "Pending" ? "Confirm" : "Mark paid"}
                </button>
              )}
              {row.status !== "Reversed" && (
                <button disabled={busy} onClick={() => settle(row, "Reversed")}>
                  Reverse
                </button>
              )}
            </div>
          ))}
        </>
      )}
    </details>
  );
}
