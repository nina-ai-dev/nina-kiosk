// Her waves on the sound bubble's plan: drawn on a canvas, only while the plan is seen. As circles with an animated radius they
// filled the page's memory. The class itself runs, over a plan of 100 px a metre.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const cards = readFileSync(new URL("../www/nina/nina-cards.js", import.meta.url), "utf8");
const body = cards.slice(cards.indexOf("const MAX_GAIN = "), cards.indexOf("// ---- photos and videos"));

async function plan() {
  const arcs = [], beats = new Set(), parts = {}, document = { hidden: false };
  let seen, html = "", now = 3500;
  const pen = { clearRect() {}, beginPath() {}, stroke() {}, arc(x, y, r) { arcs.push([x, y, r].map(Math.round)); } };
  const part = (q) => (parts[q] ??= { at: {}, setAttribute(n, v) { this.at[n] = v; }, addEventListener() {}, getContext: () => pen, getScreenCTM: () => ({ a: 100 }) });
  const root = { querySelector: part, querySelectorAll: (q) => (q === ".fill, .edge" ? [part(".edge")] : []) };
  class NinaBase { frame() { this.root = root; return { querySelector: part, set innerHTML(v) { html = v; } }; } }
  const P = { state: async () => ({ prefs: { bubble: 2 } }), recent: async () => [] };
  const Card = new Function("NinaBase", "P", "IntersectionObserver", "setInterval", "clearInterval", "document", "performance", body + "; return NinaBubbleCard;")(
    NinaBase, P, class { constructor(f) { seen = (on) => f([{ isIntersecting: on }]); } observe() {} },
    (f, ms) => { const beat = { f, ms }; beats.add(beat); return beat; }, (beat) => beats.delete(beat), document, { now: () => now });
  const card = new Card(); card.setConfig({});
  await new Promise((r) => setImmediate(r));
  const others = beats.size; // the card's own look at who is here
  return { html, arcs, seen, document, part, beats: () => beats.size - others, beat: () => [...beats].at(-1).f(), at: (ms) => { now = ms; } };
}

test("three waves between her and the edge, and they go outward", async () => {
  const p = await plan(); p.seen(true); p.beat();
  assert.deepEqual(p.arcs.splice(0), [[25, 175, 33], [25, 175, 167], [25, 175, 100]]);
  p.at(3800); p.beat();
  assert.deepEqual(p.arcs, [[25, 175, 53], [25, 175, 187], [25, 175, 120]]);
  assert.deepEqual([p.part(".waves canvas").width, p.part(".waves canvas").height], [500, 350]);
});

test("nothing is drawn where nobody sees it, and one beat runs however often it comes into sight", async () => {
  const p = await plan(); assert.equal(p.beats(), 0);
  p.seen(true); p.seen(true); assert.equal(p.beats(), 1);
  p.document.hidden = true; p.beat(); assert.deepEqual(p.arcs, []);
  p.seen(false); assert.equal(p.beats(), 0);
});

test("no part of the drawing is animated by the engine", async () => {
  assert.doesNotMatch((await plan()).html, /<animate/);
});
