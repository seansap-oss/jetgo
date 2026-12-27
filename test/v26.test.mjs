import test from "node:test";
import assert from "node:assert/strict";
import {
  collection,
  topicFor,
  embedFor,
  market,
  localHour,
} from "../modules/journey/local.mjs";
import { places } from "../modules/journey/markets.mjs";
import { labelExpression } from "../modules/journey/mapNames.mjs";
import gallery from "../modules/journey/gallery.json" with { type: "json" };
import { existsSync } from "node:fs";
test("Explore offers regional and food ideas for six markets", () => {
  for (const p of places) {
    const items = collection(p.city);
    assert.ok(
      items.some((i) => i.category === "Food" && i.photo),
      p.city,
    );
    assert.ok(
      items.some((i) => i.category !== "Food" && i.photo),
      p.region,
    );
    assert.ok(items.every((i) => i.externalUrl.startsWith("https://")));
  }
  assert.equal(collection("Chatuchak")[0].name, market);
  assert.equal(collection("Bangkok")[0].name, "Wat Arun");
  assert.ok(localHour("Chatuchak") >= 0);
  assert.equal(topicFor("I’m hungry"), "Food");
  assert.equal(topicFor("рынок"), "Markets");
  for (const p of Object.values(gallery)) {
    assert.ok(
      p.credit.startsWith("https://commons.wikimedia.org/wiki/File:") &&
        p.author &&
        p.license,
    );
    if (p.photo.startsWith("/")) assert.ok(existsSync("web/public" + p.photo));
  }
});
test("Hybrid map expressions prefer chosen language, then English and local names", () => {
  const style = JSON.stringify(labelExpression("hybrid", "ru-RU"));
  for (const field of ["name:ru", "name:en", "name:latin", "name"])
    assert.ok(style.includes('"' + field + '"'));
  assert.ok(
    !JSON.stringify(labelExpression("english", "ru")).includes("name:ru"),
  );
});
test("Social embeds use canonical player domains only", () => {
  for (const link of [
    "https://www.youtube.com/shorts/abcdefgh123",
    "https://youtu.be/abcdefgh123",
    "https://www.instagram.com/reel/abcdEfG/",
    "https://www.facebook.com/reel/1234567/",
  ])
    assert.ok(embedFor(link));
  for (const link of [
    "https://www.instagram.com.evil.com/reel/example/",
    "javascript:alert(1)",
    "http://facebook.com/reel/6589",
    "https://youtu.be/example",
  ])
    assert.equal(embedFor(link), "");
});

import { localHour as offerHour } from "../modules/nearby/policy.mjs";
import { breakfast } from "../modules/journey/local.mjs";
test("Morning offers respect local hours and breakfast results", () => {
  const now = Date.UTC(2026, 0, 1, 23);
  assert.equal(offerHour(now, "Bangkok"), 6);
  assert.equal(offerHour(now, "Shanghai"), 7);
  assert.equal(offerHour(now, "Tokyo"), 8);
  assert.ok(breakfast("Chatuchak")[0].name.includes("Jok"));
});
