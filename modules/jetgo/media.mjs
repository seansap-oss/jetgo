import { createHash, randomUUID } from "node:crypto";
import { check, write } from "../storage/sqlite.mjs";
export function mediaReady(env) {
  return Boolean(
    env.CLOUDINARY_API_SECRET &&
    env.CLOUDINARY_API_KEY &&
    env.CLOUDINARY_SIGNED_PRESET &&
    env.CLOUDINARY_CLOUD_NAME &&
    /^[\w-]+$/.test(env.CLOUDINARY_CLOUD_NAME),
  );
}
export function authorizeMedia(db, env, user, kind) {
  check(
    mediaReady(env) && ["image", "video"].includes(kind),
    "Media uploads are unavailable.",
  );
  const now = Date.now();
  return write(db, () => {
    db.exec(
      "CREATE TABLE IF NOT EXISTS media_permits(actor TEXT,stamp INTEGER)",
    );
    db.prepare("DELETE FROM media_permits WHERE stamp<?").run(now - 86400000);
    const usage = db
      .prepare("SELECT count(*) n,sum(actor=?) personal FROM media_permits")
      .get(user.id);
    check(usage.n < 60 && usage.personal < 6, "Daily media limit reached.");
    db.prepare("INSERT INTO media_permits VALUES(?,?)").run(user.id, now);
    const fields = {
      allowed_formats: kind === "image" ? "jpg,jpeg,png,webp" : "mp4",
      overwrite: "false",
      public_id: "jetgo/" + randomUUID(),
      timestamp: String(Math.floor(now / 1000)),
      upload_preset: env.CLOUDINARY_SIGNED_PRESET,
    };
    const params = Object.keys(fields)
      .sort()
      .map((k) => k + "=" + fields[k])
      .join("&");
    const signature = createHash("sha256")
      .update(params + env.CLOUDINARY_API_SECRET)
      .digest("hex");
    return {
      url:
        "https://api.cloudinary.com/v1_1/" +
        env.CLOUDINARY_CLOUD_NAME +
        "/" +
        kind +
        "/upload",
      fields: { ...fields, api_key: env.CLOUDINARY_API_KEY, signature },
    };
  });
}
