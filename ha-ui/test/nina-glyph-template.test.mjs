// node --test ha-ui/test/nina-glyph-template.test.mjs: one template for every thing her screen shows (nina-pages.js).
// A glyph tapped upright opens over her face the card her pages show for its tool; beside her pages the same tap
// brings up that page with that card. The user, 2026-12-18: the routines glyph upright showed her words, not her
// Routines card, and beside her pages it opened words over her face (views.json names no page for home_routines).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pagesOf, pageOf, cardFor, sceneOf } from "../www/nina/nina-pages.js";

const json = (f) => JSON.parse(readFileSync(new URL(`../www/nina/${f}`, import.meta.url), "utf8"));
const views = json("views.json"), scenes = json("scenes/scenes.json");
// her panel telling her plugins (none with modules): her pages as a deployment with an agenda and messaging has them
const state = { facts: { settings: { plugins: [{ name: "google-services", provides: { agenda: true, contacts: true, mail: true } },
  { name: "communication", provides: { messaging: true } }] } } };
const { pages } = await pagesOf(state);
const card = (tool) => cardFor(pages, views, scenes, tool, {});
const page = (tool) => pageOf(pages, views, scenes, tool, {});

test("her routines: Home, its Routines card, upright and beside her", () => {
  assert.equal(page("home_routines"), "home");
  const [tag, conf] = card("home_routines");
  assert.equal(tag, "nina-domain-card");
  assert.equal(conf.scene, "routines");
});

test("a tool views.json names keeps its page, and the card there is the one drawn upright", () => {
  assert.equal(page("home_music"), "music");
  const [, music] = card("home_music");
  assert.equal(music.scene, "music");
  assert.ok(!music.controls_only, "the Music page's card, every station: not Home's short form");
  assert.equal(page("calendar"), "agenda");
  assert.equal(card("lists")[1].scene, "agenda");
  assert.equal(page("home_timers"), "home");
  assert.equal(card("home_timers")[1].scene, "timers");
  assert.equal(card("narrate")[0], "nina-narration-card"); // her explanation: her narration, Home's
});

test("every tool with a card of its scene on her pages has a page that shows it (no tool named per view)", () => {
  for (const [tool, sc] of Object.entries(scenes.tools)) {
    const c = card(tool);
    if (!c) continue;
    assert.equal(sceneOf(c), sc, tool);
    const p = page(tool);
    assert.ok(pages.find((x) => x.path === p), `${tool}: its page ${p}`);
  }
});

// CONTROL: a tool with no card of hers (a web search's news) has no page and no template: its words over her face, as before
test("CONTROL: a web search has no page and no card of hers", () => {
  assert.equal(page("web_search"), null);
  assert.equal(card("web_search"), null);
  assert.equal(card("no_such_tool"), null);
});

// the face card draws it inside its own frame (bare), and never brings the shim's ha-card into her shell (it made her
// face card's own ha-card a block: her chat lost its height)
test("her face card draws the template bare; her shell gets ha-icon, not ha-card", () => {
  const src = (f) => readFileSync(new URL(`../www/nina/${f}`, import.meta.url), "utf8");
  assert.match(src("nina-card.js"), /hub\.template\(key, g\)/);
  const mod = src("nina-pages.js");
  assert.doesNotMatch(mod, /nina-shim\.js"/);
  assert.match(mod, /nina-icons\.js/);
  assert.doesNotMatch(src("nina-icons.js"), /define\("ha-card"/);
  assert.match(src("side.html"), /import "\.\/nina-shim\.js"/);
});

// What surprised her (the flag: narrate SURPRISES) brings her Surprises page up, its card there (the user, 2026-12-19:
// "When I press the flag ... It showed me the glyph of explain, but when I press explain, it didn't navigate to
// surprise card on the right side of the screen"). CONTROL: her narration (NARRATE, or no intent) stays Home's.
test("what surprised her: her Surprises page; her narration: Home", () => {
  assert.equal(pageOf(pages, views, scenes, "narrate", { intent: "SURPRISES" }), "surprises");
  assert.equal(pageOf(pages, views, scenes, "narrate", { intent: "NARRATE" }), "home", "CONTROL: her narration");
  assert.equal(pageOf(pages, views, scenes, "narrate", {}), "home", "CONTROL: no intent");
});

// A web search's glyph and its card are "info", not "news" (the user, 2026-12-19: "news glyph is actually the search
// results ... make it universal, just call it info. It's the same on the expanded card"): its scene, and its frames
// on disk. CONTROL: no scene is called news any more.
test("a web search's scene is info, its frames there; none is news", () => {
  assert.equal(scenes.tools.web_search, "info");
  assert.equal(scenes.frames.info, 2);
  assert.ok(!("news" in scenes.frames) && !Object.values(scenes.tools).includes("news"), "CONTROL: no news scene");
  for (let i = 1; i <= scenes.frames.info; i++)
    assert.ok(readFileSync(new URL(`../www/nina/scenes/info/${i}.webp`, import.meta.url)).length > 0, `frame ${i}`);
});
