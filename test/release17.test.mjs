import { test } from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../modules/storage/sqlite.mjs";
import { application } from "../modules/jetgo/app.mjs";
import { profiles } from "../modules/nearby/profiles.mjs";
import { ticker, searchListings } from "../modules/nearby/ticker.mjs";
import { examples } from "../modules/nearby/campaigns.mjs";
import { body } from "../modules/security/schema.mjs";
import { labelFor, hybrid } from "../web/src/hybrid.js";
test("Picker filters large catalogs before capping suggestions and ranks prefixes first", () => {
  const items = [
    ...Array.from({ length: 1300 }, (_, i) => ({
      id: String(i),
      city: "Beijing",
      name: "Hotel " + i,
      type: "hotel",
    })),
    ...examples,
  ];
  assert.equal(searchListings(items, { text: "Hotel" }).rows.length, 20);
  assert.equal(
    searchListings(items, { text: "Lanter", category: "Food", type: "Café" })
      .rows[0].id,
    "example-lantern",
  );
  assert.equal(
    searchListings(items, { text: "灯笼" }).rows[0].id,
    "example-lantern",
  );
  assert.equal(
    searchListings(items, { text: "Lantern", category: "Stays" }).count,
    0,
  );
  assert.equal(
    searchListings(items, { text: "lantern", type: "Walking tour" }).rows[0]
      .city,
    "Lijiang",
  );
  assert.deepEqual(hybrid(["ru"]), ["ru", "en"]);
  assert.equal(
    labelFor(examples[0], ["ru", "zh", "en"]),
    "Кафе «Фонарь» · 灯笼咖啡馆 · Lantern Café",
  );
});
test("Only reviewed galleries can be linked by staff and hidden targets stop displaying", async (t) => {
  const db = openDatabase();
  t.after(() => db.close());
  application(db, {});
  const owner = { role: "traveler", id: "owner" },
    admin = { role: "reviewer", id: "staff" };
  for (const u of [owner, admin])
    db.prepare("INSERT INTO accounts VALUES(?,?,?,?,?,1)").run(
      u.id,
      u.id,
      "",
      "",
      u.role,
    );
  const listing = profiles(db, {});
  const input = body("profiles", {
    action: "submit",
    name: "Harbour View",
    city: "Beijing",
    type: "cafe",
    description: "Tea",
    address: "Demo",
    hours: "8-9",
    range: "¥20–35",
    specialty: "Jasmine tea",
    names: { ru: "Чай" },
    gallery: [
      "https://images.unsplash.com/example",
      "https://res.cloudinary.com/photo",
    ],
  });
  await assert.rejects(
    listing(owner, {
      ...input,
      gallery: ["https://res.cloudinary.com.fake.com/1"],
    }),
  );
  await listing(owner, input);
  const search = () => ticker(db, admin, { action: "search", text: "Harbour" });
  assert.equal(search().count, 0);
  const [p] = await listing(admin, { action: "queue" });
  await listing(admin, { action: "review", version: p.version, approve: true });
  const target = search().rows[0].id;
  const save = body("ticker", {
    action: "save",
    copy: {
      ticker: true,
      emoji: "☕",
      speed: 5,
      style: "Rounded",
      target,
      hidden: [],
      background: "#ffeeaa",
      color: "#222222",
    },
  });
  assert.throws(() => ticker(db, owner, save));
  assert.throws(() =>
    ticker(db, admin, {
      ...save,
      copy: {
        ...save.copy,
        videos: [{ name: "Link", url: "javascript:alert(1)" }],
      },
    }),
  );
  save.copy.videos = [{ name: "Intro", url: "https://youtu.be/demo" }];
  ticker(db, admin, save);
  assert.equal(
    ticker(db, null, { action: "public" }).options.videos[0].name,
    "Intro",
  );
  const current = () => ticker(db, null, { action: "public" }).target;
  assert.equal(current().gallery.length, 2);
  assert.equal(current().specialty, "Jasmine tea");
  assert.equal(current().names.ru, "Чай");
  await listing(owner, { action: "unpublish" });
  assert.equal(current(), null);
});
