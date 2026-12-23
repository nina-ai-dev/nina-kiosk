// node --test ha-ui/test/nina-stage-step-shown.test.mjs — her slideshow steps from the picture shown, not from the one
// still loading (R10 S4 on Pocket 213, 2026-12-23: the 10 s step began, its picture still loading, and ⏭ then ⏮ came
// back to the picture on its way, not to the one the person saw; a ⏮ while it loaded showed the same picture again).
// stageStep and stageAct as written in nina-card.js, on a card whose two pictures load when the test says.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const card = readFileSync(new URL("../www/nina/nina-card.js", import.meta.url), "utf8");
const method = (name, next) => {
  const from = card.indexOf(`  ${name}(`), to = card.indexOf(`  ${next}(`, from);
  return card.slice(from, to).trim();
};
const hub = { keeper: () => ({ touched() {} }) };
const make = new Function("hub", `return { ${method("stageStep", "stageAct")}, ${method("stageAct", "stageMark")} };`);

// a picture: its classes, its address, and its load (or failure) when the test calls it
function img() {
  const cls = new Set();
  const p = { classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c) }, src: "" };
  p.load = () => p.onload?.();
  p.fail = () => p.onerror?.();
  return p;
}

function rig(n = 10) {
  const [a, b] = [img(), img()], count = { textContent: "" };
  const c = Object.assign(make(hub), { stageMark() {} });
  c.root = { querySelectorAll: () => [a, b], querySelector: () => count };
  c.stg = { what: "photos", playing: true, urls: Array.from({ length: n }, (_, k) => `p${k}`), i: -1, at: null };
  c.loading = () => (a.classList.contains("on") ? b : a); // the picture not shown: the one a step loads into
  c.shown = () => (a.classList.contains("on") ? a : b.classList.contains("on") ? b : null)?.src;
  c.step = (d) => { c.stageStep(d); c.loading().load(); }; // a step whose picture loads
  c.press = (f) => { c.stageAct(f); c.loading().load(); }; // a button, its picture loaded
  c.count = count;
  return c;
}

test("the 10 s step began, its picture still loading: ⏭ then ⏮ is the picture the person saw", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const c = rig();
  c.step(1);
  const first = c.shown();
  assert.equal(first, "p0");
  c.stageStep(1); // her own step (what its timer calls): p1 on its way, not loaded yet
  assert.equal(c.shown(), first, "still the first shown while p1 loads");
  c.press("next");
  assert.notEqual(c.shown(), first, "⏭ a picture after it");
  c.press("prev");
  assert.equal(c.shown(), first, "⏮ back to the picture the person saw");
});

test("⏮ while her step's picture loads: the picture before the one shown, not the same one again", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const c = rig();
  for (let k = 0; k < 4; k++) c.step(1);
  assert.equal(c.shown(), "p3");
  c.stageStep(1); // p4 on its way
  c.press("prev");
  assert.equal(c.shown(), "p2");
  assert.equal(c.count.textContent, "3 / 10");
});

test("CONTROL: with no step on its way, ⏭ and ⏮ are as they were", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const c = rig();
  c.step(1);
  c.press("next");
  assert.equal(c.shown(), "p1");
  assert.equal(c.count.textContent, "2 / 10");
  c.press("prev");
  assert.equal(c.shown(), "p0");
  c.press("prev");
  assert.equal(c.shown(), "p9", "⏮ from the first: the last");
});

test("a picture that fails is passed over from its own place, not tried again", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const c = rig();
  c.step(1);
  c.stageStep(1);
  c.loading().fail(); // p1 does not load
  t.mock.timers.tick(1000);
  c.loading().load();
  assert.equal(c.shown(), "p2");
});
