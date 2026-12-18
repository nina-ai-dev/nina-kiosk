// node --test ha-ui/test/nina-side-stage.test.mjs — her screen tool's videos and photos beside her pages (F1, the
// screen-tools exploration, 2026-12-18: on a landscape screen "Show me my photos" was said shown, and nothing was: the
// side page's stage stood only where a media card was, and her own pages have none without a media plugin).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stageOwn, pagesOf } from "../www/nina/nina-pages.js";

const src = (f) => readFileSync(new URL(`../www/nina/${f}`, import.meta.url), "utf8");

test("her own sources: her playlist and her gallery, or what the page's address names", () => {
  const own = stageOwn();
  assert.ok(own.videos.playlist, "a playlist of her own");
  assert.ok(own.photos.album, "an album of her own");
  const named = stageOwn(new URLSearchParams("playlist=PLinvented&album=Invented+Holidays"));
  assert.equal(named.videos.playlist, "PLinvented");
  assert.equal(named.photos.album, "Invented Holidays");
});

test("the media cards a plugin brings show the same sources as her own stage", async () => {
  const state = { facts: { settings: { plugins: [{ name: "google-services", provides: { media: ["videos", "photos"] } }] } } };
  const home = (await pagesOf(state)).pages.find((p) => p.path === "home");
  const s = JSON.stringify(home.cards);
  assert.equal((s.match(/nina-media-card/g) || []).length, 2, "videos and photos on Home with a media plugin");
  assert.ok(s.includes(JSON.stringify(stageOwn().videos)) && s.includes(JSON.stringify(stageOwn().photos)));
  const bare = (await pagesOf({ facts: { settings: { plugins: [] } } })).pages.find((p) => p.path === "home");
  assert.equal((JSON.stringify(bare.cards).match(/nina-media-card/g) || []).length, 0, "CONTROL: none without one");
});

test("her side page stands the stage itself, and the stage falls back to her own where no card configures it", () => {
  const side = src("side.html");
  assert.match(side, /window\.__ninaStage\.stand\(stageOwn\(q\), location\.origin\)/);
  const cards = src("nina-cards.js");
  assert.match(cards, /cfg\(what\) \{ return this\.confs\[what\] \|\| this\.conf\?\.\[what\] \|\| this\.own\?\.\[what\]; \}/);
  assert.match(cards, /stand\(own, panel\) \{ this\.own = own; this\.listen\(panel\); \}/);
  // her face's stage keeps the one stage where it shows them (a narrow screen): the side page's yields to it
  assert.match(cards, /if \(e\.ev === "stage" && sideOfFaceStage\(\)\) return;/);
});
