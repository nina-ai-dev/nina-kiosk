// A finger on the sound bubble's plan: by the edge it moves the bubble, anywhere else it scrolls the page (a low screen is all
// plan: a swipe to the next card made her louder). The class itself runs, over a plan of 100 px a metre.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const cards = readFileSync(new URL("../www/nina/nina-cards.js", import.meta.url), "utf8");
const body = cards.slice(cards.indexOf("const MAX_GAIN = "), cards.indexOf("// ---- photos and videos"));
const PX = 100;

async function plan(prefs = { bubble: 1.6 }) {
  const parts = {}, kept = [];
  const part = (q) => (parts[q] ??= { on: {}, at: {}, textContent: "", setAttribute(n, v) { this.at[n] = v; }, addEventListener(n, f) { this.on[n] = f; } });
  const svg = Object.assign(part(".plan"), {
    setPointerCapture() {}, pauseAnimations() {}, unpauseAnimations() {}, getScreenCTM: () => ({ a: PX, inverse: () => null }),
    createSVGPoint: () => ({ matrixTransform() { return { x: this.x / PX, y: this.y / PX }; } }) });
  const root = { querySelector: part, querySelectorAll: (q) => (q === ".fill, .edge" ? [part(".edge")] : []) };
  class NinaBase { frame() { this.root = root; return { querySelector: () => svg }; } }
  const P = { state: async () => ({ prefs: { ...prefs } }), recent: async () => [], act: async (a) => { if (a === "quieter") prefs.bubble /= 2; return {}; }, prefs: async (v) => { kept.push(v.bubble); return {}; } };
  const Card = new Function("NinaBase", "P", "IntersectionObserver", "setInterval", body + "; return NinaBubbleCard;")(
    NinaBase, P, class { observe() {} }, () => 0);
  const card = new Card(); card.setConfig({});
  await new Promise((r) => setImmediate(r));
  // a place `off` px outside the edge, on her axis
  const place = (off) => ({ clientX: (card.at[0] + 1.6) * PX + off, clientY: card.at[1] * PX, pointerId: 1 });
  const touch = (off) => { // both events of a finger; true: the page may not scroll with it
    let stopped = false;
    svg.on.touchstart({ touches: [place(off)], preventDefault: () => { stopped = true; } });
    svg.on.pointerdown({ ...place(off), pointerType: "touch" });
    return stopped;
  };
  const to = (type, off, pointerType = "touch") => svg.on[type]({ ...place(off), pointerType });
  const quieter = async () => { part(".minus").on.click(); await new Promise((r) => setTimeout(r, 350)); };
  return { card, svg, kept, touch, to, quieter, edge: () => Math.round(part(".edge").at.r * 100) / 100 };
}

test("a finger begun on the edge, or within its reach, moves the bubble and not the page", async () => {
  for (const off of [0, 27, -27]) {
    const p = await plan();
    assert.equal(p.touch(off), true, `${off} px`);
    p.to("pointermove", 50); assert.equal(p.edge(), 2.1);
    await p.to("pointerup", 50); assert.deepEqual(p.kept, [2.1]);
  }
});

test("a finger begun beside it, inside or outside, scrolls: the bubble keeps its numbers", async () => {
  for (const off of [29, 150, -29, -120]) {
    const p = await plan();
    assert.equal(p.touch(off), false, `${off} px`);
    p.to("pointermove", 50); await p.to("pointerup", 50);
    assert.deepEqual([p.edge(), p.kept], [1.6, []], `${off} px`);
  }
  assert.match(body, /\.plan \{[^}]*touch-action: pan-y;/);
});

test("a finger that the system takes away leaves the bubble as her panel has it", async () => {
  const p = await plan();
  p.touch(0); p.to("pointermove", 50); p.to("pointercancel", 50);
  await new Promise((r) => setImmediate(r));
  assert.deepEqual([p.edge(), p.kept], [1.6, []]);
});

test("a mouse puts the edge where it is pressed, as ever", async () => {
  const p = await plan();
  p.to("pointerdown", 100, "mouse"); assert.equal(p.edge(), 2.6);
  await p.to("pointerup", 100, "mouse"); assert.deepEqual(p.kept, [2.6]);
});

// A flat slope lets her carry further than the room is long (12 dB at 2 dB a doubling: 64 m), and the edge is then nowhere on
// the plan. No gesture brings it back: a finger scrolls, and the card's own − does it.
test("a bubble larger than the plan: a finger scrolls everywhere, and − brings the edge back to where it can be held", async () => {
  const prefs = { bubble: 8, bubble_slope: 2 }, p = await plan(prefs);
  assert.equal(p.edge(), 8);
  for (let x = 0; x <= p.card.W; x += 0.1) for (const y of [0, p.card.H / 2, p.card.H]) {
    let stopped = false;
    p.svg.on.touchstart({ touches: [{ clientX: x * PX, clientY: y * PX }], preventDefault: () => { stopped = true; } });
    assert.equal(stopped, false, `${x},${y}`);
  }
  await p.quieter(); assert.equal(p.edge(), 4);
  let stopped = false;
  p.svg.on.touchstart({ touches: [{ clientX: (p.card.at[0] + 4) * PX, clientY: p.card.at[1] * PX }], preventDefault: () => { stopped = true; } });
  assert.equal(stopped, true);
});
