import { get, put, del, list } from "@vercel/blob";
import {
  randomUUID,
  createHash,
  createHmac,
  timingSafeEqual,
} from "node:crypto";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { check } from "../storage/sqlite.mjs";
const base = "https://jetgo.vercel.app/api/asset?id=";
const block = 2400000,
  types = ["image/jpeg", "image/png", "image/webp", "video/mp4"];
const timeout = () => AbortSignal.timeout(10000);
export function ready(env) {
  try {
    const url = new URL(env.JETGO_SCAN_URL);
    return !!(
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      env.JETGO_SCAN_TOKEN &&
      env.BLOB_READ_WRITE_TOKEN &&
      env.JETGO_VAULT_KEY
    );
  } catch {
    return false;
  }
}
export function matches(bytes, mime) {
  if (!bytes || bytes.length < 16) return false;
  return mime === "image/jpeg"
    ? bytes.subarray(0, 3).toString("hex") === "ffd8ff" &&
        bytes.readUInt16BE(bytes.length - 2) === 0xffd9
    : mime === "image/png"
      ? bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" &&
        bytes.toString("latin1", 12, 16) === "IHDR"
      : mime === "image/webp"
        ? bytes.toString("latin1", 0, 4) === "RIFF" &&
          bytes.toString("latin1", 8, 12) === "WEBP"
        : mime === "video/mp4" &&
          bytes.toString("latin1", 4, 8) === "ftyp" &&
          /^(isom|iso[2-9]|mp4[12]|avc1)/.test(bytes.toString("latin1", 8, 12));
}
function mac(master, id, until) {
  return createHmac("sha256", master.trim())
    .update("asset:" + id + ":" + until)
    .digest("base64url");
}
export function signed(value, key) {
  if (!value?.startsWith(base)) return value;
  const id = new URL(value).searchParams.get("id"),
    until = Date.now() + 900000;
  return base + id + "&until=" + until + "&tag=" + mac(key, id, until);
}
export function validateTicket({ id, until, tag }, key) {
  return (
    typeof id === "string" &&
    /^[a-f0-9-]{36}$/.test(id) &&
    typeof until === "string" &&
    /^\d{13}$/.test(until) &&
    +until > Date.now() &&
    typeof tag === "string" &&
    /^[\w-]{43}$/.test(tag) &&
    timingSafeEqual(Buffer.from(mac(key, id, until)), Buffer.from(tag))
  );
}
export async function deliver(req, res) {
  if (!validateTicket(req.query, process.env.JETGO_VAULT_KEY))
    return res.status(403).end();
  const blob = await get("jetgo/clean/" + req.query.id, {
    access: "private",
    useCache: false,
    abortSignal: timeout(),
  });
  if (!blob?.stream || !types.includes(blob.blob.contentType))
    return res.status(404).end();
  res.setHeader("Content-Type", blob.blob.contentType);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  return pipeline(Readable.fromWeb(blob.stream), res);
}
export async function purge() {
  const r = await list({
    prefix: "jetgo/staging/",
    limit: 1000,
    abortSignal: timeout(),
  });
  const expired = r.blobs
    .filter((x) => Date.now() - new Date(x.uploadedAt).getTime() > 3600000)
    .map((x) => x.url);
  if (expired.length) await del(expired, { abortSignal: timeout() });
}
export function privateMedia(
  db,
  env,
  checkpoint,
  store = { get, put },
  request = fetch,
) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS uploads(id TEXT PRIMARY KEY,owner TEXT,mime TEXT,bytes INTEGER,stamp INTEGER,state TEXT)",
  );
  const view = (p) => {
    if (!p) return p;
    for (const k of ["photo", "video"])
      if (p[k]) p[k] = signed(p[k], env.JETGO_VAULT_KEY);
    return p;
  };
  function review(user, d) {
    for (const field of ["photo", "video"]) {
      const v = d[field];
      if (!v?.startsWith(base)) continue;
      const id = new URL(v).searchParams.get("id");
      const row = db
        .prepare(
          "SELECT mime FROM uploads WHERE owner=? AND id=? AND state='clean'",
        )
        .get(user.id, id);
      check(
        row &&
          (field === "photo"
            ? row.mime.startsWith("image/")
            : row.mime === "video/mp4"),
        "Choose your own verified upload.",
      );
      d[field] = base + id;
    }
  }
  async function upload(user, d) {
    check(ready(env), "Secure upload scanning is unavailable.");
    const now = Date.now();
    if (d.action === "begin") {
      const id = randomUUID();
      check(
        types.includes(d.mime) &&
          Number.isInteger(d.size) &&
          d.size > 15 &&
          d.size <= (d.mime === "video/mp4" ? 20 : 5) * 1048576,
      );
      const stats = db
        .prepare(
          "SELECT count(*) n,sum(owner=?) personal FROM uploads WHERE stamp>?",
        )
        .get(user.id, now - 86400000);
      check(stats.n < 60 && stats.personal < 6, "Daily upload limit reached.");
      db.prepare("INSERT INTO uploads VALUES(?,?,?,?,?,'pending')").run(
        id,
        user.id,
        d.mime,
        d.size,
        now,
      );
      return { id, block };
    }
    const row = db
      .prepare(
        "SELECT * FROM uploads WHERE owner=? AND id=? AND stamp>? AND state='pending'",
      )
      .get(user.id, d.id, now - 1800000);
    check(row, "Start your upload again.");
    const parts = Math.ceil(row.bytes / block),
      path = (i) => "jetgo/staging/" + row.id + "-" + i;
    const opts = {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: false,
    };
    if (d.action === "part") {
      check(
        Number.isInteger(d.part) &&
          d.part >= 0 &&
          d.part < parts &&
          typeof d.content === "string",
      );
      const bytes = Buffer.from(d.content, "base64");
      check(
        bytes.length === Math.min(block, row.bytes - d.part * block) &&
          bytes.toString("base64") === d.content,
      );
      await store.put(path(d.part), bytes, { ...opts, abortSignal: timeout() });
      return {};
    }
    check(d.action === "finish");
    db.prepare("UPDATE uploads SET state='checking' WHERE id=?").run(row.id);
    await checkpoint?.();
    const chunks = await Promise.all(
      Array.from({ length: parts }, async (_, i) => {
        const r = await store.get(path(i), {
          access: "private",
          useCache: false,
          abortSignal: timeout(),
        });
        check(r?.stream, "Incomplete upload");
        return Buffer.from(await new Response(r.stream).arrayBuffer());
      }),
    );
    const bytes = Buffer.concat(chunks);
    check(
      bytes.length === row.bytes && matches(bytes, row.mime),
      "Invalid file type",
    );
    const sha = createHash("sha256").update(bytes).digest("hex");
    const response = await request(env.JETGO_SCAN_URL, {
      method: "POST",
      body: bytes,
      signal: timeout(),
      redirect: "error",
      headers: {
        Authorization: "Bearer " + env.JETGO_SCAN_TOKEN,
        "Content-Type": row.mime,
      },
    });
    const result = response.ok && (await response.json());
    check(
      result?.clean === true &&
        result.sha256 === sha &&
        result.mime === row.mime,
      "Upload did not pass inspection.",
    );
    await store.put("jetgo/clean/" + row.id, bytes, {
      ...opts,
      contentType: row.mime,
      abortSignal: timeout(),
    });
    db.prepare("UPDATE uploads SET state='clean' WHERE id=?").run(row.id);
    return { url: signed(base + row.id, env.JETGO_VAULT_KEY) };
  }
  return { review, view, upload };
}
