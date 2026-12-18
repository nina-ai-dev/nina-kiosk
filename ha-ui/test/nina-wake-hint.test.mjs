// The wake word's hints say "Hey" and the name of whoever is here (the user, 2026-12-18: on a phone a bare name loses
// its start after quiet; "Hey NAME" wakes 3-4 of 4 where the bare name wakes 0-2).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const cards = readFileSync(new URL("../www/nina/nina-cards.js", import.meta.url), "utf8");

test("the settings' wake word note says Hey and the name here, followed, not a fixed Nina", () => {
  assert.match(cards, /she sleeps until she hears “Hey <span class="wkname">Nina<\/span>”/);
  assert.match(cards, /follow\(wn, \(n\) => \{ wn\.textContent = n; \}\)/, "the name follows whoever is here");
  assert.doesNotMatch(cards, /she hears "Nina"/, "no bare fixed name");
});
