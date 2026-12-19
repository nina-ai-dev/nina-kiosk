// The text box writes to whoever is here (the user, 2026-12-17: with Elio standing in, it still said "Write to Nina…"
// and "Write to her below."): the persona's name as written, in its placeholder and its hint; Nina's when no one
// stands in. By name: no pronoun guessed. CONTROL: a line of another kind in the hint (a terminal on hold) is left.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as WHO from "../www/nina/nina-who.js";

const card = readFileSync(new URL("../www/nina/nina-card.js", import.meta.url), "utf8");
const slice = (from, to) => { const a = card.indexOf(from); assert.ok(a >= 0, from); return card.slice(a, card.indexOf(to, a)); };
const helpers = slice("function writePlaceholder(", "function onPhone(");
const methods = slice("  writeTo() {", "  // standIn:");
const make = (hub) => new Function("hub", "who", `${helpers}; return class { ${methods} standIn() { const ps = hub.personas, p = ps?.list?.find((x) => x.name === ps.active); return p && p.stands_in && p.face ? p : null; } };`)(hub, WHO.who);

function cardWith(hub, hint = "") {
  const C = make(hub), c = new C(), input = { placeholder: "" }, h = { textContent: hint };
  c.c = { input: true };
  c.root = { querySelector: (s) => (s === ".say input" ? input : s === ".hint" ? h : null) };
  return { c, input, h };
}

test("with Elio standing in: Write to Elio…, Write to Elio below.", () => {
  const hub = { personas: { active: "elio", list: [{ name: "elio", said: "Elio", stands_in: true, face: true }] } };
  const { c, input, h } = cardWith(hub, "Write to Nina below.");
  c.writeWords();
  assert.equal(input.placeholder, "Write to Elio…");
  assert.equal(h.textContent, "Write to Elio below.");
  assert.doesNotMatch(card, /= "Write to her below\."|\? "Write to her below\."/, "no pronoun left in her words");
  assert.doesNotMatch(card, /placeholder="Write to Nina…"/, "no fixed name in the text box");
});

test("CONTROL: Nina when no one stands in; another line in the hint is left as it is", () => {
  const { c, input, h } = cardWith({ personas: { active: "nina", list: [{ name: "nina", said: "Nina", stands_in: false }] } }, "Write to Elio below.");
  c.writeWords();
  assert.equal(input.placeholder, "Write to Nina…");
  assert.equal(h.textContent, "Write to Nina below.");
  const held = cardWith({}, "I'm talking with someone else. Please wait: I'll be with you in a moment.");
  held.c.writeWords();
  assert.match(held.h.textContent, /^I'm talking with someone else/);
});

// The mic's hint names whoever is on her microphone while her wake word listens; with it off, or not offered here,
// the mic alone (nina-controller, 2026-12-17). CONTROL: a held terminal's line is left.
const micHint = new Function(`${helpers}; return micHint;`)();
const wakeHeard = new Function(`${helpers}; return wakeHeard;`)();
test("mic hint: Say “Elio” while the wake word listens; Tap the mic. otherwise", () => {
  assert.equal(micHint("Elio", true), "Say “Hey Elio”, or tap the mic.");
  assert.equal(micHint("Elio", false), "Tap the mic.");
  assert.equal(wakeHeard({ choices: { wake_word: ["on"] }, prefs: {} }), true);
  assert.equal(wakeHeard({ choices: { wake_word: ["on"] }, prefs: { wake_word: false } }), false, "switched off since");
  assert.equal(wakeHeard({ choices: { wake_word: ["off"] }, prefs: { wake_word: true } }), true, "switched on since (at once)");
  assert.equal(wakeHeard({ choices: {}, prefs: { wake_word: true } }), false, "CONTROL: not offered on this device");
  assert.doesNotMatch(card, />Say “(Hey )?Nina”, or tap the mic\.</, "no fixed name in the markup");
});

test("before her personas are known: the name kept from her last run, not a fixed Nina (163 on an AVD: 'Write to Nina…' with Elio here)", () => {
  globalThis.NinaApp = { who: () => "Elio" };
  try {
    const { c, input } = cardWith({ personas: null });
    c.writeWords();
    assert.equal(input.placeholder, "Write to Elio…");
  } finally { delete globalThis.NinaApp; }
  const { c, input } = cardWith({ personas: { active: "nina", list: [{ name: "nina", said: "Nina", stands_in: false }] } });
  globalThis.NinaApp = { who: () => "Elio" };
  try { c.writeWords(); assert.equal(input.placeholder, "Write to Nina…", "CONTROL: Nina here, known: Nina"); } finally { delete globalThis.NinaApp; }
});

// The app's screen has a text box too, and its hint starts as the markup's "Tap the mic.": it follows the wake word
// there as well, "Say “Hey Elio”" (2026-12-18: on the AVD it stayed "Tap the mic." with the wake word on). CONTROL:
// with the wake word off it stays the mic alone.
test("text box and mic hint: Say “Hey Elio” once the wake word listens", () => {
  const hub = { personas: { active: "elio", list: [{ name: "elio", said: "Elio", stands_in: true, face: true }] }, choices: { wake_word: ["on"] }, prefs: { wake_word: true } };
  const { c, h } = cardWith(hub, "Tap the mic.");
  c.writeWords();
  assert.equal(h.textContent, "Say “Hey Elio”, or tap the mic.");
  const off = cardWith({ choices: { wake_word: ["on"] }, prefs: { wake_word: false } }, "Tap the mic.");
  off.c.writeWords();
  assert.equal(off.h.textContent, "Tap the mic.", "CONTROL: the wake word off");
});

// Her camera's numbers on the screen's bottom edge, not in the text box (the user, 2026-12-19: over her page they covered
// its buttons; in the text box they sat "right over the input field ... Move it a bit lower. just on the margin").
// CONTROL: none shown, the line hidden; the text box keeps its own words either way.
test("her camera's line on the bottom edge, through to what is under it; the text box its own words", () => {
  const show = new Function("hub", `return class { ${slice("  showSight() {", "  writeTo() {")} };`);
  const hub = { personas: { active: "nina", list: [{ name: "nina", said: "Nina", stands_in: false }] }, sight: "sight 42% PRESENT" };
  const line = { textContent: "", hidden: true }, C = show(hub), c = new C();
  c.root = { querySelector: (s) => (s === ".sightline" ? line : null) };
  c.showSight();
  assert.equal(line.textContent, "sight 42% PRESENT");
  assert.equal(line.hidden, false);
  hub.sight = "";
  c.showSight();
  assert.equal(line.hidden, true, "CONTROL: none shown, hidden");
  const { c: w, input } = cardWith({ ...hub, sight: "sight 42% PRESENT" }, "");
  w.writeWords();
  assert.equal(input.placeholder, "Write to Nina…", "the text box keeps its own words");
  assert.match(card, /\.sightline \{[^}]*bottom: 1px;[^}]*pointer-events: none;/, "on the bottom edge, taps go through it");
  assert.match(card, /addEventListener\?\.\("nina-sight"/, "Nina Pocket's line is listened for");
});
