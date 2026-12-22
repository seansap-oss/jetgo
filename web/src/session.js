import { createReadQueue } from "./readQueue.js";
const scheduleRead = createReadQueue();
import { sensitive } from "../../modules/security/policy.mjs";
const key = "jetgo-session-times";
function readTimes() {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}
let times = readTimes(),
  inFlight,
  warning,
  active = false;
function remember(value) {
  times = value;
  localStorage.setItem(key, JSON.stringify(value));
  if (warning && times.idle > Date.now() + 120000) warning.close();
}
function clear() {
  times = null;
  sessionStorage.clear();
  localStorage.removeItem(key);
  location.reload();
}
window.addEventListener("storage", (event) => {
  if (event.key !== key) return;
  if (
    !event.newValue ||
    !event.oldValue ||
    JSON.parse(event.newValue).owner !== times?.owner
  ) {
    sessionStorage.clear();
    location.reload();
    return;
  }
  times = JSON.parse(event.newValue);
  if (warning && times.idle > Date.now() + 120000) warning.close();
});
async function post(name, body = {}) {
  const r = await fetch("/api/" + name, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Lantern": "1" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(39000),
  });
  const result = await r.json();
  if (!r.ok) {
    if (name === "refresh" && r.status === 400) clear();
    throw Error(result.error || "Request failed");
  }
  return result;
}
function dialog(title) {
  const el = document.createElement("dialog");
  el.setAttribute("aria-label", title);
  const h = document.createElement("h2");
  h.textContent = title;
  el.append(h);
  document.body.append(el);
  el.addEventListener("close", () => el.remove(), { once: true });
  return el;
}
function password() {
  return new Promise((resolve, reject) => {
    const el = dialog("Confirm your password");
    const form = document.createElement("form");
    form.innerHTML =
      '<label>Current passphrase<input type="password" autocomplete="current-password" required maxlength="256"></label><button class="primary">Confirm</button><button type="button">Cancel</button>';
    el.append(form);
    form.onsubmit = (e) => {
      e.preventDefault();
      resolve(form.querySelector("input").value);
      form.reset();
      el.close();
    };
    form.querySelector("[type=button]").onclick = () => el.close();
    el.onclose = () => reject(Error("Cancelled"));
    el.showModal();
  });
}
async function ensure() {
  if (!times || times.expires > Date.now() + 30000) return;
  if (!inFlight) {
    const work = async () => {
      const current = readTimes();
      if (!current || current.owner !== times?.owner)
        throw Error("Sign in again");
      if (current.expires > Date.now() + 30000) {
        times = current;
        return;
      }
      const r = await post("refresh");
      remember({ ...r.session, owner: r.id });
    };
    inFlight = (
      navigator.locks ? navigator.locks.request("jetgo-refresh", work) : work()
    ).finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
}
export async function api(name, body = {}) {
  if (name === "desk" && ["start", "post", "update"].includes(body.action))
    body = { requestKey: crypto.randomUUID(), ...body };
  if (sensitive(name, body))
    body = { ...body, confirmPassword: await password() };
  if (!["login", "logout", "register", "capabilities"].includes(name))
    await ensure();
  const result = await scheduleRead(name, body, () => post(name, body));
  if (name === "logout" || name === "logoutAll" || name === "password") clear();
  if (result?.session && ["me", "login"].includes(name))
    remember({ ...result.session, owner: result.user?.id || result.id });
  if (name === "me" && !result && times) clear();
  if (name === "activate" && times)
    remember({ ...result.session, owner: times.owner });
  if (name === "touch" && times) remember({ ...result, owner: times.owner });
  return result;
}
for (const event of ["pointerdown", "keydown", "scroll", "input"])
  window.addEventListener(
    event,
    (e) => {
      if (e.isTrusted && times && !warning) active = true;
    },
    { passive: true },
  );
let checking = false;
async function tick() {
  if (!times || checking) return;
  checking = true;
  try {
    const left = times.idle - Date.now();
    if (left <= 0) {
      clear();
      return;
    }
    if (active && !document.hidden && left <= 1740000 && left > 120000) {
      active = false;
      await api("touch");
      return;
    }
    if (left <= 120000 && !warning) {
      warning = dialog("Your session is ending");
      warning.innerHTML +=
        '<p>Sign in again soon to protect your account.</p><button class="primary">Stay signed in</button><button>Sign out</button>';
      if (times.deadline <= times.idle) {
        warning.querySelector("p").textContent =
          "Your sign-in limit is approaching. Save your work and sign in again.";
        warning.querySelector(".primary").hidden = true;
      } else
        warning.querySelector("p").textContent =
          "You’ll be signed out in two minutes due to inactivity.";
      warning.oncancel = (e) => e.preventDefault();
      warning.onclose = () => {
        warning = null;
      };
      const act = async (name) => {
        try {
          await api(name);
        } catch (e) {
          if (warning) warning.querySelector("p").textContent = e.message;
        }
      };
      warning.querySelector(".primary").onclick = () => act("touch");
      warning.lastElementChild.onclick = () => act("logout");
      warning.showModal();
    }
  } catch {
    active = true;
  } finally {
    checking = false;
  }
}
setInterval(tick, 5000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) tick();
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
