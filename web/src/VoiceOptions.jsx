import React, { useState, useEffect, useRef } from "react";
import {
  matchingVoices,
  spokenText,
} from "../../modules/translation/travel.mjs";
import { stopSpeech } from "./speech";
import { api } from "./shared";

export default function VoiceOptions({ target, text, cloud }) {
  const key = "jetgo-voice-" + target;
  const [voices, set] = useState([]),
    [pref, choose] = useState(() => {
      try {
        return localStorage.getItem(key) || "";
      } catch {
        return "";
      }
    }),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const context = useRef(null),
    buffer = useRef(null);
  useEffect(() => {
    const synth = window.speechSynthesis;
    const refresh = () => set(matchingVoices(synth?.getVoices() || [], target));
    refresh();
    synth?.addEventListener?.("voiceschanged", refresh);
    function halt() {
      if (context.current) {
        context.current.close().catch(() => {});
        context.current = null;
      }
    }
    window.addEventListener("jetgo-stop-audio", halt);
    return () => {
      synth?.removeEventListener?.("voiceschanged", refresh);
      window.removeEventListener("jetgo-stop-audio", halt);
      halt();
    };
  }, [target]);
  async function listen() {
    if (busy) return;
    if (
      !buffer.current &&
      !confirm(
        "Send this phrase to Gemini for AI speech? Uses one Gemini request and the 2× cost estimate. No automatic retry.",
      )
    )
      return;
    stopSpeech();
    fail("");
    wait(true);
    try {
      const ctx = new AudioContext();
      context.current = ctx;
      await ctx.resume();
      if (!buffer.current) {
        const { pcm } = await api("speech", {
          lang: target,
          text: spokenText(text, target),
          consent: true,
          premium: true,
        });
        if (ctx !== context.current) return;
        const raw = atob(pcm);
        if (!raw.length || raw.length % 2) throw Error("Invalid audio");
        const clip = ctx.createBuffer(1, raw.length / 2, 24000),
          samples = clip.getChannelData(0);
        for (let i = 0; i < samples.length; i++)
          samples[i] =
            (((raw.charCodeAt(i * 2) | (raw.charCodeAt(i * 2 + 1) << 8)) <<
              16) >>
              16) /
            32768;
        buffer.current = clip;
      }
      if (ctx !== context.current) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer.current;
      source.connect(ctx.destination);
      source.onended = () => {
        if (context.current === ctx) {
          context.current = null;
          ctx.close();
        }
      };
      source.start();
    } catch (e) {
      fail(e.message);
      if (context.current) {
        context.current.close().catch(() => {});
        context.current = null;
      }
    } finally {
      wait(false);
    }
  }
  return (
    <details className="jtVoices">
      <summary>Voice options</summary>
      <label>
        Device voice
        <select
          value={voices.some((v) => v.voiceURI === pref) ? pref : ""}
          onChange={(e) => {
            stopSpeech();
            choose(e.target.value);
            try {
              localStorage.setItem(key, e.target.value);
            } catch {
              fail("Voice choice applies to this screen only.");
            }
          }}
        >
          <option value="">Automatic · best available</option>
          {voices.map((v, i) => (
            <option key={i} translate="no" value={v.voiceURI}>
              {v.name} · {v.lang}
            </option>
          ))}
        </select>
      </label>
      {!voices.length && (
        <small>
          No matching device voice detected. Some phrases have recorded audio.
        </small>
      )}
      {cloud && (
        <>
          <button disabled={busy || text.length > 240} onClick={listen}>
            {busy
              ? "Preparing audio…"
              : buffer.current
                ? "Replay AI voice"
                : "Listen with Gemini"}
          </button>
          <small>AI voice · up to 240 characters · uses Gemini allowance</small>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
