import { randomUUID } from "node:crypto";
import { check, write } from "../storage/sqlite.mjs";
import { links, validate, affiliate } from "./search.mjs";
import { currencies, products } from "./catalog.mjs";
import { quote, quoteReady } from "./quotes.mjs";
export function search(raw, env) {
  const query = validate(raw);
  return {
    query,
    providers: links(query, env),
    quotes: quoteReady(query, env),
  };
}
export function bookings(db, env, checkpoint, agent, request) {
  db.exec(`CREATE TABLE IF NOT EXISTS travel_saved(id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, stamp INTEGER, details TEXT, status TEXT, UNIQUE(owner,details));
 CREATE TABLE IF NOT EXISTS outbound(day TEXT, product TEXT, provider TEXT, tracked INTEGER, clicks INTEGER, PRIMARY KEY(day,product,provider,tracked));
 CREATE TABLE IF NOT EXISTS quote_limits(owner TEXT,stamp INTEGER);
 CREATE TABLE IF NOT EXISTS statements(id TEXT PRIMARY KEY, source TEXT, reference TEXT COLLATE NOCASE, currency TEXT, cents INTEGER, status TEXT, updated INTEGER, UNIQUE(source,reference));`);
  function history(u) {
    return db
      .prepare(
        "SELECT id,details,status FROM travel_saved WHERE owner=? ORDER BY stamp DESC",
      )
      .all(u.id)
      .map((x) => ({ ...x, details: JSON.parse(x.details) }));
  }
  function report() {
    return {
      providers: products.map((product) => ({
        product,
        configured: !!affiliate(product, env),
      })),
      air: !!env.DUFFEL_ACCESS_TOKEN,
      stays: !!env.DUFFEL_ACCESS_TOKEN && env.DUFFEL_STAYS === "1",
      ai: agent.report(),
      outbound: db
        .prepare(
          "SELECT product,provider,tracked,sum(clicks) clicks FROM outbound WHERE day>=date('now','-29 days') GROUP BY product,provider,tracked",
        )
        .all(),
      entries: db
        .prepare("SELECT * FROM statements ORDER BY updated DESC")
        .all(),
    };
  }
  return async (d, user) => {
    const { action, id, status } = d;
    if (action === "search") return search(d.query, env);
    if (action === "click" || action === "quote") {
      const q = validate(d.query);
      if (action === "quote") {
        check(
          user && d.consent === true,
          "Sign in and confirm before requesting prices.",
        );
        return quote(q, user, { db, env, checkpoint, request });
      }
      const providers = links(q, env);
      const match = providers.find(
        (p) => p.name === d.name && p.affiliate === d.affiliate,
      );
      check(match, "Unknown provider.");
      db.prepare(
        "INSERT INTO outbound VALUES(date('now'),?,?,?,1) ON CONFLICT(day,product,provider,tracked) DO UPDATE SET clicks=clicks+1",
      ).run(q.product, match.name, Number(match.affiliate));
      return {};
    }
    check(user, "Sign in first.");
    if (["save", "history", "status", "remove"].includes(action)) {
      if (action === "history") return history(user);
      return write(db, () => {
        if (action === "save") {
          const q = validate(d.query);
          check(history(user).length < 50, "Remove a search to save another.");
          db.prepare(
            "INSERT INTO travel_saved VALUES(?,?,?,?,'Planned') ON CONFLICT(owner,details) DO UPDATE SET stamp=excluded.stamp",
          ).run(randomUUID(), user.id, Date.now(), JSON.stringify(q));
        } else {
          check(
            typeof id === "string" &&
              (action === "remove" ||
                ["Planned", "Booked elsewhere", "Cancelled"].includes(status)),
            "Check booking status.",
          );
          const change =
            action === "remove"
              ? db
                  .prepare("DELETE FROM travel_saved WHERE owner=? AND id=?")
                  .run(user.id, id)
              : db
                  .prepare(
                    "UPDATE travel_saved SET status=? WHERE owner=? AND id=?",
                  )
                  .run(status, user.id, id);
          check(change.changes === 1, "Search not found.");
        }
        return history(user);
      });
    }
    check(user.role === "reviewer", "Reviewer access required.");
    if (action === "report") return report();
    return write(db, () => {
      if (action === "record") {
        const { source, reference, currency, cents } = d;
        check(
          [...products, "Merchant", "Expense"].includes(source) &&
            typeof reference === "string" &&
            /^[\w.-]{1,50}$/.test(reference) &&
            currencies.includes(currency) &&
            Number.isSafeInteger(cents) &&
            cents > 0 &&
            cents <= 1e10,
          "Check the statement and amount.",
        );
        check(
          !db
            .prepare("SELECT id FROM statements WHERE source=? AND reference=?")
            .get(source, reference),
          "Statement already recorded.",
        );
        db.prepare("INSERT INTO statements VALUES(?,?,?,?,?,'Pending',?)").run(
          randomUUID(),
          source,
          reference,
          currency,
          cents,
          Date.now(),
        );
      } else {
        check(action === "settle" && typeof id === "string", "Unknown action.");
        const row = db
          .prepare("SELECT status FROM statements WHERE id=?")
          .get(id);
        check(
          row &&
            {
              Pending: ["Confirmed", "Reversed"],
              Confirmed: ["Paid", "Reversed"],
              Paid: ["Reversed"],
              Reversed: [],
            }[row.status].includes(status),
          "Check settlement status.",
        );
        db.prepare("UPDATE statements SET status=?,updated=? WHERE id=?").run(
          status,
          Date.now(),
          id,
        );
      }
      return report();
    });
  };
}
