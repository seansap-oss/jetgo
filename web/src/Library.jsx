import React, { useState, useEffect, useRef } from "react";
import phrases from "../../modules/translation/mandarin.json";
import offsets from "../../modules/translation/audio-index.json";
import {
  SpeakerHigh,
  Star,
  CheckCircle,
  DownloadSimple,
  Trash,
} from "@phosphor-icons/react";
const pack = "jetgo-language-v1",
  audio = "/mandarin-v1.mp3",
  video = "/arrivals-v1.mp4";
const fmt = (b) => (b / 1048576).toFixed(1) + " MB";
function useList(key) {
  const [ids, set] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) || [];
    } catch {
      return [];
    }
  });
  return [
    ids,
    (i) => {
      const n = ids.includes(i) ? ids.filter((v) => v !== i) : [...ids, i];
      set(n);
      localStorage.setItem(key, JSON.stringify(n));
    },
  ];
}
export default function Library() {
  const [assets, load] = useState({}),
    [notice, say] = useState(""),
    [working, wait] = useState(false),
    [filter, pick] = useState("Essentials"),
    [term, search] = useState(""),
    [fav, star] = useList("cn-stars-v1"),
    [known, learn] = useList("cn-learned-v1"),
    [src, videoURL] = useState(""),
    [max, more] = useState(24);
  const current = useRef(null);
  function stop() {
    const a = current.current;
    if (a) {
      a.pause();
      URL.revokeObjectURL(a.src);
      current.current = null;
    }
  }
  async function refresh() {
    const cache = await caches.open(pack),
      next = {};
    for (const file of [audio, video]) {
      const r = await cache.match(file);
      if (r) next[file] = await r.blob();
    }
    load(next);
  }
  useEffect(() => {
    refresh().catch(() =>
      say("This browser does not support optional offline packs."),
    );
    return stop;
  }, []);
  useEffect(() => {
    if (!assets[video]) {
      videoURL("");
      return;
    }
    const url = URL.createObjectURL(assets[video]);
    videoURL(url);
    return () => URL.revokeObjectURL(url);
  }, [assets]);
  async function toggle(file) {
    wait(true);
    say("");
    stop();
    try {
      const cache = await caches.open(pack);
      if (assets[file]) await cache.delete(file);
      else {
        const r = await fetch(file, { cache: "no-store" });
        if (!r.ok) throw Error();
        const blob = await r.blob();
        if (
          file === audio
            ? blob.size !== offsets.at(-1)
            : blob.type !== "video/mp4"
        )
          throw Error();
        await cache.put(file, new Response(blob));
      }
      await refresh();
    } catch {
      say("Could not update the pack. Check storage and connection.");
    } finally {
      wait(false);
    }
  }
  async function play(i, speed) {
    stop();
    say("");
    const url = URL.createObjectURL(
      assets[audio].slice(offsets[i], offsets[i + 1], "audio/mpeg"),
    );
    const a = new Audio(url);
    current.current = a;
    a.playbackRate = speed;
    a.onended = () => {
      if (a === current.current) stop();
    };
    try {
      await a.play();
    } catch {
      if (current.current === a)
        say("Playback unavailable on this device. Show the written phrase.");
    }
  }
  const rows = phrases
    .map(([cat, en, zh, py], i) => ({ cat, en, zh, py, i }))
    .filter((x) =>
      term.trim()
        ? [x.zh, x.en, x.py]
            .join(" ")
            .normalize("NFD")
            .replace(/\p{M}/gu, "")
            .toLowerCase()
            .includes(
              term.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase(),
            )
        : filter === "Favorites"
          ? fav.includes(x.i)
          : filter === "Learned"
            ? known.includes(x.i)
            : x.cat === filter,
    );
  return (
    <>
      <div className="cnBanner">
        <small>MY LIBRARY · 普通话</small>
        <h1>Offline Mandarin</h1>
        <p>
          {phrases.length} phrases · {known.length} learned · {fav.length}{" "}
          favorites
        </p>
      </div>
      <section>
        <h2>On this device</h2>
        <p>
          English, Chinese and Pinyin cards come with the app. Download speech
          and video separately. Your browser may clear offline data if space
          runs low.
        </p>
        {[audio, video].map((file) => (
          <div className="cnLine" key={file}>
            <div>
              <b>{file === audio ? "Mandarin audio" : "Arrival video"}</b>
              <small>
                {file === audio
                  ? fmt(offsets.at(-1)) + " · synthetic speech"
                  : "14 phrases · 1 min 24 sec"}{" "}
                {assets[file] ? " · saved" : ""}
              </small>
            </div>
            <button disabled={working} onClick={() => toggle(file)}>
              {assets[file] ? (
                <>
                  <Trash />
                  Delete
                </>
              ) : (
                <>
                  <DownloadSimple />
                  Download
                </>
              )}
            </button>
          </div>
        ))}
        <p role="status">{working ? "Updating…" : notice}</p>
        {src && <video playsInline src={src} controls />}
        <small>
          Optional packs ·{" "}
          {fmt(Object.values(assets).reduce((t, b) => t + b.size, 0))} saved.
          Machine-generated sound and Pinyin may have errors.
        </small>
      </section>
      <section>
        <div className="cnLine">
          <h2>Phrasebook</h2>
          {assets[audio] && <button onClick={stop}>Stop audio</button>}
        </div>
        <input
          type="search"
          placeholder="Search English, Chinese or Pinyin"
          aria-label="Find phrase"
          value={term}
          onChange={(e) => {
            search(e.target.value);
            more(24);
          }}
        />
        <div className="cnScroll">
          {["Favorites", "Learned", ...new Set(phrases.map((x) => x[0]))].map(
            (c) => (
              <button
                key={c}
                aria-pressed={filter === c && !term}
                onClick={() => {
                  pick(c);
                  search("");
                  more(24);
                }}
              >
                {c}
              </button>
            ),
          )}
        </div>
        {!rows.length && <p>No phrases here yet.</p>}
        <div className="cnGrid">
          {rows.slice(0, max).map(({ i, en, zh, py }) => (
            <article className="cnRoom" key={i}>
              <b>{en}</b>
              <h2 lang="zh-CN">{zh}</h2>
              <p>{py}</p>
              <div className="cnTools">
                {assets[audio] && (
                  <>
                    <button onClick={() => play(i, 1)}>
                      <SpeakerHigh /> Play
                    </button>
                    <button onClick={() => play(i, 0.74)}>Slow</button>
                  </>
                )}
                <button aria-pressed={fav.includes(i)} onClick={() => star(i)}>
                  <Star /> Save
                </button>
                <button
                  aria-pressed={known.includes(i)}
                  onClick={() => learn(i)}
                >
                  <CheckCircle /> Learned
                </button>
              </div>
            </article>
          ))}
        </div>
        {max < rows.length && (
          <button onClick={() => more(max + 24)}>Show more</button>
        )}
      </section>
    </>
  );
}
