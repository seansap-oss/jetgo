import React, { useEffect, useRef, useState } from "react";
import { spokenText } from "../../modules/translation/travel.mjs";
import { stopSpeech } from "./speech";

const languages = new Set(
  "en ko ja ar bg cs da de el es et fi fr hi hr hu id it lt lv nl pl pt ro ru sk sl sv tr uk vi th".split(
    " ",
  ),
);
export default function NaturalVoice({ text, target, controls, clearError }) {
  const thai = target === "th";
  const [status, set] = useState("idle");
  const [progress, report] = useState("");
  const [agreed, agree] = useState(false);
  const saved = useRef(null);
  const running = useRef(null);
  const supported =
    languages.has(target) &&
    text.length <= 240 &&
    typeof Worker !== "undefined" &&
    typeof AudioContext !== "undefined" &&
    typeof WebAssembly !== "undefined";
  const key = thai ? "jetgo-thai-1" : "jetgo-super-1";
  const [enabled, enable] = useState(() => {
    try {
      return localStorage.getItem(key) === "yes";
    } catch {
      return false;
    }
  });
  function cancel() {
    const job = running.current;
    running.current = null;
    if (!job) return;
    clearTimeout(job.timer);
    job.worker?.terminate();
    job.ctx.close().catch(() => {});
    set("idle");
  }
  useEffect(() => {
    window.addEventListener("jetgo-stop-audio", cancel);
    return () => {
      window.removeEventListener("jetgo-stop-audio", cancel);
      cancel();
    };
  }, []);
  async function play(speed = 1) {
    stopSpeech();
    clearError();
    let job;
    try {
      const ctx = new AudioContext();
      job = { ctx };
      running.current = job;
      report("");
      set("working");
      await ctx.resume();
      if (running.current !== job) return;
      if (!saved.current) {
        const worker = new Worker("/voicekit/engine.js", { type: "module" });
        job.worker = worker;
        const { samples, rate } = await new Promise((resolve, reject) => {
          const reset = () => {
            clearTimeout(job.timer);
            job.timer = setTimeout(reject, 180000);
          };
          reset();
          worker.onerror = () => reject();
          worker.onmessage = ({ data }) => {
            if (running.current !== job) return;
            reset();
            if (data.preparing) return report("Preparing audio…");
            if (data.loaded !== undefined)
              return report("Loading voice · " + data.loaded + " MB");
            data.error ? reject() : resolve(data);
          };
          worker.postMessage({ lang: target, text: spokenText(text, target) });
        });
        worker.terminate();
        clearTimeout(job.timer);
        if (running.current !== job) return;
        const buffer = ctx.createBuffer(1, samples.length, rate);
        buffer.copyToChannel(samples, 0);
        saved.current = buffer;
      }
      const source = ctx.createBufferSource();
      source.buffer = saved.current;
      source.playbackRate.value = speed;
      source.connect(ctx.destination);
      source.onended = () => {
        if (running.current === job) cancel();
      };
      source.start();
      set("playing");
    } catch {
      if (job && running.current !== job) return;
      cancel();
      set("failed");
    }
  }
  React.useImperativeHandle(controls, () =>
    supported && enabled && status !== "failed" ? play : null,
  );
  if (!supported) return null;
  function toggle(value) {
    enable(value);
    try {
      localStorage.setItem(key, value ? "yes" : "no");
    } catch {}
    if (value) play();
    else {
      cancel();
      set("idle");
      agree(false);
    }
  }
  return (
    <section className="jetNatural">
      <div>
        <b>Natural voice</b> · {thai ? "MakHamTTS" : "Supertonic 3"}
        <br />
        <small>On this device · Free · No API key</small>
      </div>
      {!enabled ? (
        <>
          <small>
            First use downloads about {thai ? "24 MB" : "115 MB"}. Your phrase
            stays on this device. Wi-Fi recommended.
          </small>
          {!thai && (
            <label>
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => agree(e.target.checked)}
              />{" "}
              I agree to the{" "}
              <a
                href="/voicekit/Voice-LICENSE.txt"
                target="_blank"
                rel="noopener noreferrer"
              >
                voice license and use restrictions (Attachment A)
              </a>
              .
            </label>
          )}
          <button disabled={!thai && !agreed} onClick={() => toggle(true)}>
            Load voice & listen
          </button>
        </>
      ) : (
        <>
          <span role="status">
            {status === "working"
              ? progress || "Loading voice and preparing audio…"
              : status === "playing"
                ? "Playing natural voice"
                : status === "failed"
                  ? "Voice unavailable. Listen will try standard audio."
                  : "Listen and Slow use this voice."}
          </span>
          {["working", "playing"].includes(status) ? (
            <button onClick={cancel}>Stop</button>
          ) : (
            <button onClick={() => play()}>
              {status === "failed" ? "Retry voice" : "Play natural voice"}
            </button>
          )}
          <button onClick={() => toggle(false)}>Use standard audio</button>
        </>
      )}
    </section>
  );
}
