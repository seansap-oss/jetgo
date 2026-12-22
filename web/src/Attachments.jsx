import React, { useState, useRef, useEffect } from "react";
import {
  Camera,
  ImageSquare,
  VideoCamera,
  WechatLogo,
  WhatsappLogo,
  MapPin,
  PaperPlaneTilt,
} from "@phosphor-icons/react";
import { api } from "./shared";
import { inputLanguages } from "../../modules/translation/inputs.mjs";
const names = new Map(inputLanguages);
function encode(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(Error("Can't read this file."));
    reader.readAsDataURL(file);
  });
}
async function resize(file) {
  if (
    !file.type.startsWith("image/") ||
    file.size > 16000000 ||
    file.type === "image/svg+xml"
  )
    throw Error("Choose a JPG, PNG or WebP under 16 MB.");
  const img = await createImageBitmap(file);
  try {
    const el = document.createElement("canvas"),
      scale = Math.min(1, 1440 / Math.max(img.width, img.height));
    el.width = img.width * scale;
    el.height = img.height * scale;
    const ctx = el.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, el.width, el.height);
    ctx.drawImage(img, 0, 0, el.width, el.height);
    for (const q of [0.8, 0.65, 0.48]) {
      const blob = await new Promise((done) =>
        el.toBlob(done, "image/jpeg", q),
      );
      if (blob && blob.size <= 825000)
        return new File([blob], "photo.jpg", { type: blob.type });
    }
    throw Error("Choose a smaller image.");
  } finally {
    img.close();
  }
}
export function SendTo({
  value,
  user,
  onThread,
  features,
  open,
  profiles = [],
  file,
}) {
  const [draft, edit] = useState(value),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    [to, pick] = useState(""),
    [include, attach] = useState(false);
  const text = draft.trim(),
    link = encodeURIComponent(text);
  async function share() {
    try {
      if (navigator.share) {
        await navigator.share(
          include && file ? { text, files: [file] } : { text },
        );
        return;
      }
      await navigator.clipboard.writeText(text);
      say("Copied. Paste the text in WeChat.");
    } catch (e) {
      if (e.name !== "AbortError")
        say("Share unavailable. Select the message and copy it.");
    }
  }
  async function send() {
    if (!user) return open("Sign in");
    if (
      !confirm(
        "Send this text to " +
          (profiles.find((p) => p.id === to)?.name || "Jetgo support") +
          "?",
      )
    )
      return;
    wait(true);
    try {
      const r = await api("desk", {
        action: "start",
        listing: to,
        support: !to,
        body: text,
      });
      onThread(r);
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <details className="sendTo">
      <summary>
        <PaperPlaneTilt /> Share or ask for help
      </summary>
      <label>
        Review message
        <textarea
          dir="auto"
          maxLength={1500}
          value={draft}
          onChange={(e) => edit(e.target.value)}
        />
      </label>
      {file && navigator.canShare?.({ files: [file] }) && (
        <label className="check">
          <input
            type="checkbox"
            checked={include}
            onChange={(e) => attach(e.target.checked)}
          />
          Include file in device share only
        </label>
      )}
      <div className="jtBar">
        <button disabled={!text} onClick={share}>
          <WechatLogo />
          {navigator.share ? "Share · choose WeChat" : "Copy for WeChat"}
        </button>
        {text && (
          <>
            <a
              target="_blank"
              rel="noreferrer"
              href={"https://wa.me/?text=" + link}
            >
              <WhatsappLogo />
              WhatsApp
            </a>
            <a
              target="_blank"
              rel="noreferrer"
              href={"https://line.me/R/share?text=" + link}
            >
              LINE
            </a>
          </>
        )}
      </div>
      <small>
        Choose a contact and send in the other app. WhatsApp and LINE links pass
        text to that service when opened and may be unavailable in mainland
        China.
      </small>
      {features.wechat && (
        <a target="_blank" rel="noreferrer" href={features.wechat}>
          Open WeChat customer service ↗
        </a>
      )}
      <label>
        Jetgo inbox · text only
        <select value={to} onChange={(e) => pick(e.target.value)}>
          <option value="">Jetgo support</option>
          {profiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {p.city}
            </option>
          ))}
        </select>
      </label>
      <button
        className="quiet"
        disabled={busy || !text || text.length > 600}
        onClick={send}
      >
        {user ? "Send to inbox" : "Sign in to message"}
      </button>
      {text.length > 600 && (
        <small>Shorten to 600 characters for Jetgo chat.</small>
      )}
      <p role="status">{msg}</p>
    </details>
  );
}
const goals = {
  read: "Read and translate all visible text and speech.",
  find: "Identify this place or business. Suggest a local search using visible evidence.",
  buy: "I would like this item. Identify it and ask about its price and terms.",
  ask: "Help with this question.",
};
export default function Attachments(props) {
  const {
    features,
    user,
    open,
    language,
    localCode = "zh",
    run,
    busy,
    accept,
    speak,
    text,
    refresh,
  } = props;
  const [media, set] = useState(null),
    [goal, mode] = useState("read"),
    [reply, show] = useState(),
    [query, find] = useState(""),
    [notice, say] = useState(""),
    [processing, lock] = useState(false);
  const access = user?.attachments;
  const task = useRef(0);
  useEffect(
    () => () => {
      if (media) URL.revokeObjectURL(media.url);
    },
    [media],
  );
  useEffect(
    () => () => {
      task.current++;
    },
    [],
  );
  function clear() {
    task.current++;
    set(null);
    show(null);
    say("");
    find("");
  }
  async function choose(file, kind) {
    if (!file) return;
    clear();
    lock(true);
    const n = task.current;
    try {
      if (
        kind === "video" &&
        (file.type !== "video/mp4" || file.size > 2700000)
      )
        throw Error("Select an MP4 up to 2.7 MB and 15 seconds.");
      const item = kind === "video" ? file : await resize(file);
      if (task.current === n)
        set({ file: item, kind, url: URL.createObjectURL(item) });
    } catch (e) {
      say(e.message);
    } finally {
      lock(false);
    }
  }
  const video = media?.kind === "video";
  function analyze() {
    const prompt = [goals[goal], text].filter(Boolean).join(" ");
    if (prompt.length > 600)
      return say("Shorten your question to 480 characters.");
    say("");
    run(async () => {
      try {
        const value = await api("assist", {
          kind: media.kind,
          text: prompt,
          media: await encode(media.file),
          premium: true,
          consent: true,
          language,
          target: localCode,
        });
        show(value);
        find(value.query);
      } catch (e) {
        say(e.message);
      } finally {
        refresh().catch(() => {});
      }
    });
  }
  return (
    <section className="attachPanel">
      <div className="jtBar">
        <strong>Travel assistant</strong>
        <small>
          {access?.tier || "Guest"} · {names.get(language)}
        </small>
      </div>
      {!user ? (
        <button className="quiet" onClick={() => open("Sign in")}>
          Sign in to attach media
        </button>
      ) : !features.gemini ? (
        <p>Media analysis needs a Gemini connection.</p>
      ) : !access?.image ? (
        <p>
          Plus includes one photo per day. Premium and Custom also include
          video.
        </p>
      ) : (
        <>
          <div className="pickFiles">
            {[
              [Camera, "Take photo"],
              [ImageSquare, "Photo"],
              [VideoCamera, "Video"],
            ].map(([Icon, title], i) => {
              const disabled =
                processing ||
                !(i === 2 ? access.videosLeft : access.imagesLeft);
              return (
                <label className={disabled ? "locked" : ""} key={title}>
                  <Icon weight="duotone" />
                  {i === 2 && !access.video ? "Premium video" : title}
                  <input
                    type="file"
                    aria-label={title}
                    accept={i === 2 ? "video/mp4" : "image/*"}
                    disabled={disabled}
                    capture={i === 0 ? "environment" : undefined}
                    onChange={(e) => {
                      choose(e.target.files[0], i === 2 ? "video" : "image");
                      e.target.value = "";
                    }}
                  />
                </label>
              );
            })}
          </div>
          <small>
            {access.imagesLeft} of {access.image} photos · {access.videosLeft}{" "}
            of {access.video} videos left per rolling day. Shared Gemini limits
            apply. MP4 up to 15 seconds and 2.7 MB.
          </small>
          {media && (
            <>
              {video ? (
                <video
                  controls
                  playsInline
                  src={media.url}
                  onLoadedMetadata={(e) => {
                    if (e.target.duration > 15.1) {
                      clear();
                      say("Trim your clip to 15 seconds.");
                    }
                  }}
                  onError={() => {
                    clear();
                    say("Choose an MP4 your phone can play.");
                  }}
                />
              ) : (
                <img src={media.url} alt="Your selected image" />
              )}
              <div className="jtBar">
                <button onClick={clear}>Remove attachment</button>
              </div>
              <label>
                What do you need?
                <select value={goal} onChange={(e) => mode(e.target.value)}>
                  <option value="read">Read and translate</option>
                  <option value="find">Find this place</option>
                  <option value="buy">I want this item</option>
                  <option value="ask">Ask about it</option>
                </select>
              </label>
              <small>
                Gemini receives the file, including clip audio, and your words
                above. Leave out faces and private details. Each attempt uses
                one allowance.
              </small>
              <button
                className="primary"
                disabled={
                  busy || !(video ? access.videosLeft : access.imagesLeft)
                }
                onClick={analyze}
              >
                {busy ? "Reading…" : "Analyze with Gemini"}
              </button>
              {reply && (
                <article className="mediaReply">
                  <b>What we found · AI estimate</b>
                  <p dir="auto">{reply.meaning}</p>
                  {reply.original && (
                    <>
                      <p dir="auto">{reply.original}</p>
                      <button
                        className="quiet"
                        onClick={() => accept(reply.original)}
                      >
                        Edit extracted text
                      </button>
                    </>
                  )}
                  <label>
                    Search words
                    <input
                      maxLength={120}
                      value={query}
                      onChange={(e) => find(e.target.value)}
                    />
                  </label>
                  {query.trim() && (
                    <div className="jtBar">
                      {[
                        [
                          "AMap",
                          "https://uri.amap.com/search?src=jetgo&keyword=",
                        ],
                        ["Baidu", "https://www.baidu.com/s?wd="],
                        ["Google", "https://www.google.com/search?q="],
                      ].map(([title, url]) => (
                        <a
                          key={title}
                          href={url + encodeURIComponent(query)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <MapPin />
                          {title} ↗
                        </a>
                      ))}
                    </div>
                  )}
                  <small>
                    Search opens with these words only. Verify the location
                    before traveling.
                  </small>
                  <div className="jtResult">
                    <h2 lang={localCode}>{reply.mandarin}</h2>
                    <p dir="auto">{reply.gloss}</p>
                    <button
                      onClick={() =>
                        speak(
                          reply.mandarin,
                          localCode === "zh" ? "zh-CN" : localCode,
                        )
                      }
                    >
                      Listen
                    </button>
                    <button onClick={() => accept(reply.mandarin, true)}>
                      Use message
                    </button>
                  </div>
                  <SendTo
                    key={reply.mandarin}
                    {...props}
                    file={media.file}
                    value={reply.mandarin}
                  />
                </article>
              )}
            </>
          )}
        </>
      )}
      {notice && <p role="alert">{notice}</p>}
    </section>
  );
}
