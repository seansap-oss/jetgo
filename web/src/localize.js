import { useLayoutEffect } from "react";
import { copy } from "./ui-copy";
import labels from "../../modules/translation/interface.json";
import { api } from "./session";
const translations = new Map(),
  originals = new WeakMap();
const attrs = ["placeholder", "title", "aria-label", "alt"];
const skip =
  "script,style,textarea,code,pre,[contenteditable],[translate=no],[lang],.leaflet-pane,.leaflet-control,.jtHistory,[dir=auto]";
const regionCodes = {
  India: "IN",
  China: "CN",
  Japan: "JP",
  Thailand: "TH",
  Vietnam: "VN",
  Laos: "LA",
  Cambodia: "KH",
};
const fixed = new Map(labels.map((key, i) => [key, i]));
export function prepareLanguage(lang) {
  if (!window.Translator || lang === "en" || translations.has(lang)) return;
  const options = { sourceLanguage: "en", targetLanguage: lang };
  const ready = window.Translator.availability(options)
    .then((a) =>
      a === "unavailable" ? null : window.Translator.create(options),
    )
    .catch(() => null);
  translations.set(lang, ready);
  ready.then((model) => {
    if (!model) translations.delete(lang);
  });
}
export function useLanguage(lang, online) {
  useLayoutEffect(() => {
    const root = document.getElementById("root");
    const html = document.documentElement;
    html.lang = lang;
    html.dir = /^(ar|he|fa|ur|ps|sd|yi|ug|dv|ku-Arab)$/.test(lang)
      ? "rtl"
      : "ltr";
    let names;
    try {
      names = new Intl.DisplayNames(lang, { type: "region" });
    } catch {}
    const dict = new Map(Object.entries(copy[lang] || {}));
    if (lang !== "en" && names)
      for (const [key, id] of Object.entries(regionCodes))
        dict.set(key, names.of(id));
    const pending = new Set();
    let active = true,
      timer,
      paused = false,
      sending = false;
    const queue = new Set(),
      cacheKey = "jetgo-ui-2.1-" + lang;
    const cached = new Map();
    try {
      for (const [k, v] of JSON.parse(localStorage.getItem(cacheKey) || "[]"))
        if (fixed.has(k) && typeof v === "string" && !dict.has(k)) {
          cached.set(k, v);
          dict.set(k, v);
        }
    } catch {}
    function enqueue(key) {
      if (!online || paused || !active) return;
      queue.add(key);
      if (!timer && !sending) timer = setTimeout(flush, 450);
    }
    async function flush() {
      timer = null;
      if (!active || paused || sending) return;
      const batch = [];
      for (const key of queue) {
        if (batch.length >= 32 || JSON.stringify([...batch, key]).length > 1500)
          break;
        batch.push(key);
        queue.delete(key);
      }
      if (!batch.length) return;
      sending = true;
      try {
        const values = await api("interface", {
          lang,
          ids: batch.map((k) => fixed.get(k)),
        });
        values.forEach((value, i) => {
          cached.set(batch[i], value);
          dict.set(batch[i], value);
        });
        try {
          localStorage.setItem(cacheKey, JSON.stringify([...cached]));
        } catch {}
        if (active) schedule();
      } catch {
        paused = true;
      } finally {
        sending = false;
        if (active && !paused && queue.size) timer = setTimeout(flush, 16000);
      }
    }
    prepareLanguage(lang);
    function text(source) {
      if (lang === "en" || !source) return source;
      const key = source.trim();
      if (!key) return source;
      let value = dict.get(key);
      if (!value && key.startsWith("Explore ") && dict.has("Explore"))
        value =
          dict.get("Explore") + " " + (dict.get(key.slice(8)) || key.slice(8));
      if (!value && lang === "it") {
        if (key.startsWith("Talk in "))
          value = "Parla in " + (dict.get(key.slice(8)) || key.slice(8));
        if (/^Translate a .* reply$/.test(key)) value = "Traduci una risposta";
      }
      if (!value && lang === "fr") {
        if (key.startsWith("Talk in "))
          value = "Parler en " + (dict.get(key.slice(8)) || key.slice(8));
        if (key.startsWith("Translate a ") && key.endsWith(" reply"))
          value = "Traduire une réponse";
      }
      if (!value && fixed.has(key) && !pending.has(key)) {
        pending.add(key);
        Promise.resolve(translations.get(lang))
          .then(async (model) => {
            if (!active) return;
            if (!model) return enqueue(key);
            const result = await model.translate(key);
            if (active && result) {
              dict.set(key, result);
              schedule();
            }
          })
          .catch(() => enqueue(key));
      }
      return value ? source.replace(key, () => value) : source;
    }
    function apply(node, name) {
      const current = name ? node.getAttribute(name) : node.nodeValue;
      if (!current) return;
      const state = originals.get(node) || {};
      const prev = state[name];
      const source = prev?.output === current ? prev.source : current;
      const output = text(source);
      if (output !== current) {
        if (name) node.setAttribute(name, output);
        else node.nodeValue = output;
      }
      state[name] = { source, output };
      originals.set(node, state);
    }
    function visit(node) {
      if (node.nodeType === 3) {
        apply(node, "");
        return;
      }
      if (node.nodeType !== 1 || node.matches(skip)) return;
      if (
        node.tagName === "OPTION" &&
        !node.hasAttribute("value") &&
        lang !== "en"
      )
        node.value = node.textContent;
      for (const name of attrs) if (node.hasAttribute(name)) apply(node, name);
      for (const child of node.childNodes) visit(child);
    }
    let frame;
    function schedule() {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          visit(root);
        });
    }
    const observer = new MutationObserver((changes) => {
      for (const rec of changes) {
        const parent =
          rec.target.nodeType === 3 ? rec.target.parentElement : rec.target;
        if (
          !parent ||
          parent.closest(skip.replace("[lang]", "[lang]:not(html)"))
        )
          continue;
        if (rec.type === "childList") rec.addedNodes.forEach(visit);
        else if (rec.type === "attributes")
          apply(rec.target, rec.attributeName);
        else visit(rec.target);
      }
    });
    visit(root);
    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
      attributeFilter: attrs,
    });
    return () => {
      active = false;
      clearTimeout(timer);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [lang, online]);
}
