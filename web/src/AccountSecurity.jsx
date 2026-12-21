import React, { useState } from "react";
import { ShieldCheck } from "@phosphor-icons/react";
import { api } from "./shared";
export default function AccountSecurity({ security, refresh, staff }) {
  const [setup, set] = useState(),
    [codes, save] = useState(),
    [error, say] = useState(""),
    [busy, wait] = useState(false);
  const [report, show] = useState(null);
  const need = security?.required && !security?.enabled;
  async function send(e, name) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget,
      data = Object.fromEntries(new FormData(form));
    wait(true);
    say("");
    try {
      if (name === "password" && data.next !== data.repeat)
        throw Error("The new passphrases do not match.");
      delete data.repeat;
      const result = await api(name, data);
      form.reset();
      if (name === "enroll") set(result);
      if (name === "activate") {
        set(null);
        save(result.codes);
        await refresh();
      }
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  const existing = security?.enabled && (
    <label>
      Current authenticator or recovery code
      <input name="otp" autoComplete="one-time-code" maxLength={20} required />
    </label>
  );
  return (
    <details
      open={need || !!codes || !!setup || undefined}
      className="accountProtection"
      style={{
        background: "#f3f9f7",
        borderRadius: 16,
        padding: 16,
        marginBlock: 14,
        overflowWrap: "anywhere",
      }}
    >
      <summary style={{ cursor: "pointer", fontWeight: 800, color: "#095c54" }}>
        <ShieldCheck size={21} weight="duotone" /> Account security ·{" "}
        {security?.enabled
          ? "Two-step sign-in on"
          : need
            ? "Setup required"
            : "Manage"}
      </summary>
      {need && <p>Connect your authenticator to unlock staff tools.</p>}
      {codes ? (
        <>
          <h3>Save these eight recovery codes</h3>
          <p>
            Each works once. Store them in a private password manager. You won’t
            see these again.
          </p>
          <pre
            style={{
              fontSize: "0.94rem",
              whiteSpace: "pre-wrap",
              lineHeight: 1.7,
            }}
          >
            {codes.join("\n")}
          </pre>
          <button className="primary" onClick={() => save(null)}>
            I saved my codes
          </button>
        </>
      ) : setup ? (
        <form onSubmit={(e) => send(e, "activate")}>
          <h3>Scan with your authenticator</h3>
          <img
            width="220"
            style={{ maxWidth: "100%", display: "block", margin: "auto" }}
            src={setup.image}
            alt="Private authenticator setup QR code"
          />
          <details>
            <summary>Enter a setup key instead</summary>
            <code>{setup.secret}</code>
          </details>
          <p>
            Finish within 10 minutes. This replaces any old authenticator and
            signs out other devices.
          </p>
          <label>
            Six-digit code
            <input
              name="otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              pattern="[0-9]{6}"
            />
          </label>
          <button disabled={busy} className="primary">
            Verify and enable
          </button>
          <button type="button" onClick={() => set(null)}>
            Cancel
          </button>
        </form>
      ) : (
        <>
          {security?.available ? (
            <form onSubmit={(e) => send(e, "enroll")}>
              <p>
                {security.enabled
                  ? security.remaining +
                    " unused recovery codes. Pair again to replace your authenticator and codes."
                  : "Use a time-based authenticator app on your phone. Keep your setup key private."}
              </p>
              {existing}
              <button disabled={busy} className="primary">
                {security.enabled
                  ? "Replace authenticator"
                  : "Set up authenticator"}
              </button>
            </form>
          ) : (
            <p>Authenticator setup is unavailable on this server.</p>
          )}
          <details>
            <summary>Change passphrase</summary>
            <form onSubmit={(e) => send(e, "password")}>
              <label>
                New passphrase
                <input
                  type="password"
                  name="next"
                  autoComplete="new-password"
                  minLength={15}
                  maxLength={256}
                  required
                />
              </label>
              <label>
                Repeat passphrase
                <input
                  type="password"
                  name="repeat"
                  autoComplete="new-password"
                  minLength={15}
                  maxLength={256}
                  required
                />
              </label>
              {existing}
              <button disabled={busy}>Change and sign out everywhere</button>
            </form>
          </details>
        </>
      )}
      {staff && !need && (
        <>
          <button
            type="button"
            onClick={() =>
              api("securityReport")
                .then(show)
                .catch((e) => say(e.message))
            }
          >
            Check backups and security events
          </button>
          {report && (
            <section>
              <h3>Security operations</h3>
              <p>
                {report.last
                  ? "Verified restore · " +
                    new Date(report.last.verified).toLocaleString()
                  : "No verified backup recorded"}
              </p>
              {report.last && (
                <>
                  {report.last.engine === "postgres" ? (
                    <p>
                      Supabase · {Math.ceil(report.last.size / 1024)} KB logical
                      backup
                    </p>
                  ) : (
                    <>
                      <meter value={report.last.size} max={12582912} />{" "}
                      {Math.ceil(report.last.size / 1024)} KB of 12 MB
                    </>
                  )}
                  {Date.now() - Date.parse(report.last.verified) >
                    48 * 3600000 && <strong> Backup overdue</strong>}
                </>
              )}
              <p>
                {report.alerting
                  ? "Webhook configured"
                  : "Alerts appear in server logs only"}
              </p>
              {report.events.map((e, i) => (
                <p key={i}>
                  {new Date(e.timestamp).toLocaleString()} · {e.resource_type} /{" "}
                  {e.action} · {e.status}
                </p>
              ))}
            </section>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
