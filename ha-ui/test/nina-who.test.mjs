// Whoever is here is named on her screens (nina-controller, 2026-12-18): who listens, speaks, acts or is written to is
// the persona here by its name as said; the app and the product stay "Nina". With Elio here: none of the listed places
// says Nina; with Nina: as before. CONTROL: no other such "Nina" literal left in those files.
import { fakePort } from "./fake-port.mjs"; // her panel, through the port (nina-port.js)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as WHO from "../www/nina/nina-who.js";

const ELIO = { personas: { active: "elio", list: [{ name: "nina", said: "Nina", stands_in: false }, { name: "elio", said: "Elio", stands_in: true, names: ["Elio", "Helio"] }] } };
const NINA = { personas: { active: "nina", list: ELIO.personas.list } };
const read = (f) => readFileSync(new URL(`../www/nina/${f}`, import.meta.url), "utf8");

test("who: the persona here by its name as said; Nina when it is Nina, or none is known", () => {
  assert.equal(WHO.who(ELIO), "Elio");
  assert.equal(WHO.who(NINA), "Nina");
  assert.equal(WHO.who({ personas: null }), "Nina", "CONTROL: nothing known, nothing kept: Nina");
});

test("isHerName: a name of whoever is here, or Nina's; not a word that only sounds near", () => {
  assert.ok(WHO.isHerName("'Elio'", ELIO));
  assert.ok(WHO.isHerName("Helio.", ELIO), "one of its names");
  assert.ok(WHO.isHerName("Nina", ELIO), "Nina's name still hers");
  assert.ok(!WHO.isHerName("Hello.", ELIO), "CONTROL: hello is no name of Elio's");
  assert.ok(!WHO.isHerName("Elio", NINA), "CONTROL: Elio's name is not Nina's");
  assert.ok(!WHO.isHerName("Elio, what time is it?", ELIO), "CONTROL: words with the name are words");
});

test("told: kept for her app's start screen, and the screens told once per change", () => {
  const kept = [], seen = [];
  globalThis.NinaApp = { keepWho: (n) => kept.push(n) };
  const page = new EventTarget(); // a page's window, as Node's globalThis is none
  for (const k of ["addEventListener", "removeEventListener", "dispatchEvent"]) globalThis[k] ??= page[k].bind(page);
  globalThis.addEventListener("nina-who", (e) => seen.push(e.detail));
  WHO.told("Elio"); WHO.told("Elio"); WHO.told("Nina");
  delete globalThis.NinaApp;
  assert.deepEqual(kept, ["Elio", "Nina"]);
  assert.deepEqual(seen, ["Elio", "Nina"]);
});

test("the chat drops a noise heard as Elio's name in quotes while Elio is here", () => {
  const SRC = read("nina-presenter.js");
  const from = SRC.indexOf("export const hub = window.__ninaHub"), to = SRC.indexOf("\n});\n", from) + 5;
  const HUB = SRC.slice(from, to).replace(/^export /, "");
  const es = new EventTarget();
  const hub = new Function("window", "ninaStream", "fetch", "requestAnimationFrame", "setTimeout", "localStorage", "hushKeeper", "who", "told", "isHerName", "port", HUB + "; return hub;")(
    {}, () => es, () => new Promise(() => {}), () => {}, () => 1, { setItem() {}, getItem() {} }, () => ({}), WHO.who, () => {}, WHO.isHerName, fakePort());
  hub.start("http://p");
  hub.personas = ELIO.personas;
  const ev = (...all) => all.forEach((e) => es.dispatchEvent(new MessageEvent("ev", { data: JSON.stringify(e) })));
  ev({ ev: "vad_start", seq: 1 }, { ev: "heard", seq: 1, text: "'Elio'" });
  ev({ ev: "vad_start", seq: 2 }, { ev: "heard", seq: 2, text: "Elio, what time is it?" });
  assert.deepEqual(hub.msgs.map((m) => m.text), ["Elio, what time is it?"]);
});

test("CONTROL: no listener's, speaker's or addressee's fixed Nina left in her screens", () => {
  const gone = {
    "nina-card.js": ['orb.title = "Wake Nina"', '"aria-label", "Wake Nina"'],
    "nina-cards.js": ['"ask Nina, or tap"', 'content: " → Nina"', '"Nina answering"', '"Nina not answering"', 'm.from || "Nina"', '"What Nina did"'],
    "side.html": ["Ask Nina "],
    "nina-pages.js": ["Ask Nina "], // her pages' definitions, out of side.html
    "shell.html": ["The house is waking up", "Back to Nina in"],
    "nina-view.js": ['pill.textContent = "Nina"', 'pill.title = "Back to Nina"'],
    "nina-presenter.js": ["/^\\W*nina\\W*$/i"],
  };
  for (const [f, lits] of Object.entries(gone)) for (const l of lits) assert.ok(!read(f).includes(l), `${f}: ${l}`);
  assert.match(read("shell.html"), /\$\{n\} is waking up…/, "her start names who wakes");
  const sh = read("shell.html"), early = sh.indexOf("window.NinaApp?.who?.()"), mod = sh.indexOf('<script type="module">');
  assert.ok(early > 0 && early < mod, "the kept name is set before her modules load (163 on an AVD: Nina for seconds with Elio here)");
  assert.match(read("setup.html"), /Nina: her setup/, "CONTROL: the product's own name stays");
});
