import { randomUUID } from "node:crypto";
import { check, write } from "../storage/sqlite.mjs";
export function mailbox(db, env, checkpoint, request = fetch) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS outgoing(id TEXT PRIMARY KEY,partner TEXT,stamp INTEGER,state TEXT,staff TEXT)",
  );
  const addr = /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
  const ready = !!(
    env.RESEND_API_KEY &&
    addr.test(env.JETGO_MAIL_FROM) &&
    addr.test(env.JETGO_MAIL_REPLY)
  );
  return async (u, d) => {
    check(u.role === "reviewer", "Staff access required.");
    if (d.action === "status")
      return {
        ready,
        from: ready ? env.JETGO_MAIL_FROM : null,
        reply: ready ? env.JETGO_MAIL_REPLY : null,
        log: db
          .prepare(
            "SELECT partner,stamp,state FROM outgoing ORDER BY stamp DESC LIMIT 100",
          )
          .all(),
        pending: db
          .prepare(
            "SELECT count(*) n FROM business_profiles WHERE status='pending'",
          )
          .get().n,
        published: db
          .prepare(
            "SELECT count(*) n FROM business_profiles WHERE published IS NOT NULL",
          )
          .get().n,
        stays: db
          .prepare(
            "SELECT status,count(*) n FROM desk_conversations WHERE kind='Stay' GROUP BY status",
          )
          .all(),
      };
    check(
      ready &&
        d.action === "send" &&
        d.confirm === true &&
        typeof d.id === "string",
      "Connect a verified sender and approve the message first.",
    );
    check(
      typeof d.body === "string" && d.body.trim() && d.body.length <= 1200,
      "Check the draft.",
    );
    const id = randomUUID(),
      now = Date.now();
    const to = write(db, () => {
      const row = db.prepare("SELECT * FROM partners WHERE id=?").get(d.id);
      check(
        row &&
          row.contact === d.contact &&
          row.updated === d.updated &&
          row.consent === "Opted in" &&
          row.stage !== "Do not contact" &&
          addr.test(row.contact),
        "Contact changed or ineligible. Refresh the audience.",
      );
      check(
        !db
          .prepare(
            "SELECT 1 FROM partners WHERE lower(contact)=lower(?) AND (consent='Opted out' OR stage='Do not contact')",
          )
          .get(row.contact),
        "Contact suppressed.",
      );
      const count = db
        .prepare("SELECT count(*) n FROM outgoing WHERE stamp>?")
        .get(now - 86400000);
      check(count.n < 20, "Daily pilot limit reached.");
      check(
        !db
          .prepare(
            "SELECT 1 FROM outgoing o JOIN partners p ON p.id=o.partner WHERE lower(p.contact)=lower(?) AND o.stamp>?",
          )
          .get(row.contact, now - 7 * 86400000),
        "Already attempted this week. Check the provider.",
      );
      db.prepare("INSERT INTO outgoing VALUES(?,?,?,'Reserved',?)").run(
        id,
        row.id,
        now,
        u.id,
      );
      return row.contact;
    });
    await checkpoint?.();
    let state = "Check provider";
    try {
      const r = await request("https://api.resend.com/emails", {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(10000),
        headers: {
          Authorization: "Bearer " + env.RESEND_API_KEY,
          "Content-Type": "application/json",
          "Idempotency-Key": "jetgo/" + id,
        },
        body: JSON.stringify({
          from: env.JETGO_MAIL_FROM,
          to: [to],
          reply_to: env.JETGO_MAIL_REPLY,
          subject: "广告 | jetgo 旅游合作邀请",
          text:
            d.body.trim() +
            "\n\njetgo · 如需退订，请回复“退订”。\n" +
            env.JETGO_MAIL_REPLY,
        }),
      });
      state = r.ok
        ? "Accepted"
        : r.status >= 500
          ? "Check provider"
          : "Rejected";
    } catch {}
    write(db, () => {
      db.prepare("UPDATE outgoing SET state=? WHERE id=?").run(state, id);
      if (state === "Accepted")
        db.prepare(
          "UPDATE partners SET stage='Contacted',updated=? WHERE id=? AND stage='Lead' AND consent='Opted in'",
        ).run(now, d.id);
    });
    return { state };
  };
}
