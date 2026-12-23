// node --test ha-ui/test/nina-photos-step-shown.test.mjs — the side page's gallery (nina-photos-card, the stage beside
// her pages) steps from the picture shown, not from the one still resolving or loading, as her face's stage does
// (nina-stage-step-shown.test.mjs; R10 S4, 2026-12-23). fsm, step and next as written in nina-cards.js, on a card whose
// pictures resolve (Home Assistant's media) and load when the test says.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const cards = readFileSync(new URL("../www/nina/nina-cards.js", import.meta.url), "utf8");
const at = cards.indexOf("class NinaPhotosCard");
const cut = (start, end) => { // a method's text, its comment lines (the next one's, above it) left out
  const a = cards.indexOf(start, at), b = cards.indexOf(end, a + 1);
  return cards.slice(a, b).split("\n").filter((l) => !l.trim().startsWith("//")).join("\n").trim();
};
const body = [cut("  fsm(ev) {", "  step(d)"), cut("  step(d)", "  pause(on)"), cut("  async next(", "  getCardSize()")].join(",\n");
const make = new Function("NEXT_AGAIN", `return { get mode() { return this.paused ? "browse" : "show"; }, ${body} };`);

function img() {
  const cls = new Set();
  const p = { classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c) }, src: "" };
  p.load = () => p.onload?.();
  return p;
}

// ids: "/…" shown at once; "ha:…" resolved through Home Assistant, when the test resolves it
function rig(ha = false) {
  const [a, b] = [img(), img()], count = { textContent: "" }, pending = [];
  const c = Object.assign(make(2500), { isConnected: true, paused: false, c: { interval: 10 }, i: -1, at: null });
  c.items = Array.from({ length: 10 }, (_, k) => (ha ? `ha:p${k}` : `/p${k}`));
  c._hass = { callWS: ({ media_content_id: id }) => new Promise((ok) => pending.push(() => ok({ url: `/${id.slice(3)}` }))) };
  c.root = { querySelectorAll: () => [a, b], querySelector: () => count };
  c.loading = () => (a.classList.contains("on") ? b : a);
  c.shown = () => (a.classList.contains("on") ? a : b.classList.contains("on") ? b : null)?.src;
  c.resolve = async () => { pending.shift()(); await new Promise((r) => setImmediate(r)); };
  c.resolveAt = async (k) => { pending.splice(k, 1)[0](); await new Promise((r) => setImmediate(r)); };
  c.settle = async () => { while (pending.length) await c.resolve(); c.loading().load(); };
  c.count = count;
  return c;
}

test("its interval's step began, the picture still loading: ⏭ then ⏮ is the picture the person saw", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const c = rig();
  await c.next(); c.loading().load();
  const first = c.shown();
  assert.equal(first, "/p0");
  await c.next(); // its interval's step: p1 on its way
  assert.equal(c.shown(), first);
  await c.fsm("next"); c.loading().load();
  assert.notEqual(c.shown(), first);
  await c.fsm("back"); c.loading().load();
  assert.equal(c.shown(), first, "⏮ back to the picture the person saw");
});

test("⏮ while Home Assistant resolves the next: the picture before the one shown, and the late answer shows nothing", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const c = rig(true);
  for (let k = 0; k < 4; k++) { const s = c.next(); await c.settle(); await s; }
  assert.equal(c.shown(), "/p3");
  const late = c.next(); // its interval's step: p4 asked of Home Assistant, not answered yet
  const back = c.fsm("back");
  await c.resolveAt(1); await back; c.loading().load(); // ⏮'s answer first, its picture shown
  assert.equal(c.shown(), "/p2");
  await c.resolveAt(0); await late; c.loading().load(); // then the step's late answer: nothing of it shown
  assert.equal(c.shown(), "/p2", "the late answer replaced the picture ⏮ showed");
  assert.equal(c.count.textContent, "3 / 10");
});

test("CONTROL: with no step on its way, ⏭ and ⏮ are as they were", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const c = rig();
  await c.next(); c.loading().load();
  await c.fsm("next"); c.loading().load();
  assert.equal(c.shown(), "/p1");
  await c.fsm("back"); c.loading().load();
  assert.equal(c.shown(), "/p0");
  assert.equal(c.mode, "browse", "⏮ holds the show");
  await c.fsm("back"); c.loading().load();
  assert.equal(c.shown(), "/p9");
});
