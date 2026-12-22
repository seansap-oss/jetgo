import { randomUUID } from "node:crypto";
import { areaLabels } from "../journey/markets.mjs";
import { plans } from "../nearby/policy.mjs";
import { check, write } from "../storage/sqlite.mjs";
export function partners(db, agent) {
  db.exec(`CREATE TABLE IF NOT EXISTS partners(id TEXT PRIMARY KEY,name TEXT,category TEXT,area TEXT,contact TEXT,consent TEXT,stage TEXT,notes TEXT,updated INTEGER);
 CREATE TABLE IF NOT EXISTS staff_log(actor TEXT,action TEXT,subject TEXT,stamp INTEGER)`);
  const field = (s, n = 160) => {
    check(
      typeof s === "string" && s.length <= n && !/[\r\n]/.test(s),
      "Check contact details",
    );
    return s.trim();
  };
  return async (user, d) => {
    check(user.role === "reviewer", "Admin access required");
    const find = (id) =>
      db.prepare("SELECT * FROM partners WHERE id=?").get(field(id));
    if (d.action === "groupDraft") {
      check(
        Array.isArray(d.ids) &&
          d.ids.length > 0 &&
          d.ids.length <= 20 &&
          d.consent === true,
        "Check audience",
      );
      const rows = d.ids.map(find);
      check(
        rows.every(
          (x) => x?.consent === "Opted in" && x.stage !== "Do not contact",
        ),
        "Review contact permissions",
      );
      const categories = [...new Set(rows.map((x) => x.category))].join(", ");
      const cities = [...new Set(rows.map((x) => areaLabels[x.area]))];
      return agent.run(user, "partner", {
        consent: true,
        text:
          "Shared invitation, no names. Offer a free jetgo business profile and multilingual enquiries. Ask for eligible rates and coupon terms. Industries " +
          categories +
          ". Region " +
          (cities.length === 1 ? cities[0] : "China"),
      });
    }
    if (d.action === "draft") {
      const row = find(d.id);
      check(
        row && row.consent === "Opted in" && row.stage !== "Do not contact",
        "Record merchant permission before drafting outreach",
      );
      return agent.run(user, "partner", {
        text: [row.name, row.category, areaLabels[row.area], row.notes]
          .join(" / ")
          .slice(0, 600),
        consent: d.consent,
      });
    }
    if (d.action === "reply")
      return agent.run(user, "partner", {
        text: d.text,
        reply: true,
        consent: d.consent,
      });
    if (d.action === "save") {
      const name = field(d.name),
        contact = field(d.contact),
        notes = field(d.notes, 450);
      check(
        name && /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(contact),
        "Supply the business name and email",
      );
      check(
        Object.hasOwn(areaLabels, d.area) &&
          [
            "Hotel",
            "Agency",
            "Hostel",
            "SIM",
            "Entertainment",
            "Guide",
            "Wellness",
            "Café",
            "Restaurant",
            "Shopping",
            "Transport",
            "Attraction",
            "Other",
          ].includes(d.category),
      );
      check(
        ["Unknown", "Opted in", "Opted out"].includes(d.consent) &&
          ["Lead", "Contacted", "Replied", "Agreed", "Do not contact"].includes(
            d.stage,
          ),
      );
      const id = d.id || randomUUID();
      if (d.id) check(find(d.id));
      const stopped = d.consent === "Opted out" || d.stage === "Do not contact";
      if (!stopped)
        check(
          !db
            .prepare(
              "SELECT 1 FROM partners WHERE lower(contact)=lower(?) AND consent='Opted out'",
            )
            .get(contact),
          "Contact has opted out",
        );
      if (d.id && find(d.id)?.consent === "Opted out")
        check(stopped && find(d.id).contact === contact, "Opt-out is locked");
      write(db, () => {
        if (stopped)
          db.prepare(
            "UPDATE partners SET stage='Do not contact', consent='Opted out' WHERE lower(contact)=lower(?)",
          ).run(contact);
        db.prepare(
          "INSERT OR REPLACE INTO partners VALUES(?,?,?,?,?,?,?,?,?)",
        ).run(
          id,
          name,
          d.category,
          d.area,
          contact,
          stopped ? "Opted out" : d.consent,
          stopped ? "Do not contact" : d.stage,
          notes,
          Date.now(),
        );
        db.prepare("INSERT INTO staff_log VALUES(?,?,?,?)").run(
          user.id,
          "partner",
          id,
          Date.now(),
        );
      });
    }
    if (d.action === "tier" || d.action === "merchant") {
      const member = db
        .prepare("SELECT id,role FROM accounts WHERE handle=? AND enabled")
        .get(field(d.handle).toLowerCase());
      check(
        member && member.role === "traveler",
        "Use an existing traveler username",
      );
      write(db, () => {
        if (d.action === "tier") {
          check(["free", "plus", "premium", "custom"].includes(d.tier));
          db.prepare("INSERT OR REPLACE INTO memberships VALUES(?,?)").run(
            member.id,
            d.tier,
          );
        } else {
          const p = find(d.id);
          check(
            p?.stage === "Agreed" &&
              p.consent === "Opted in" &&
              Object.hasOwn(plans, d.tier),
            "Confirm an agreed and opted-in partner",
          );
          db.prepare("UPDATE accounts SET role='merchant' WHERE id=?").run(
            member.id,
          );
          db.prepare(
            "UPDATE account_security SET token_version=token_version+1 WHERE account=?",
          ).run(member.id);
          db.prepare("DELETE FROM sessions WHERE account=?").run(member.id);
          db.prepare(
            "INSERT INTO shops(owner,venue,area,plan) VALUES(?,?,?,?)",
          ).run(member.id, p.name, p.area, d.tier);
        }
        db.prepare("INSERT INTO staff_log VALUES(?,?,?,?)").run(
          user.id,
          d.action + " " + d.tier,
          member.id,
          Date.now(),
        );
      });
    }
    return {
      contacts: db
        .prepare("SELECT * FROM partners ORDER BY updated DESC LIMIT 1000")
        .all(),
      usage: agent.report(),
    };
  };
}
