// node --test ha-ui/test/nina-prefs-order.test.mjs — her prefs written from a page (nina-presenter.js setPrefs): her
// panel's answer and its prefs event come in either order (event first in 45% of rounds through a car's NAT, nina-qt
// 2026-12-21), and two answers in either order. An answer is drawn only when it is the last write's and no prefs
// event came since it was sent: two quick toggles end on the last, never on an older answer drawn over it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../www/nina/nina-presenter.js", import.meta.url), "utf8");
const from = src.indexOf("  prefsHeard: 0,"), to = src.indexOf("  screenRev: 0,", from);

// a panel holding each answer until released (its event sent at once unless quiet); a page on it
function rig({ quiet = false } = {}) {
  const held = [], panel = { prefs: { mic: false } };
  const pg = Object.assign(new Function("port", `return {\n${src.slice(from, to)}\n};`)(() => ({
    prefs: (patch) => {
      panel.prefs = { ...panel.prefs, ...patch };
      const answer = { ...panel.prefs };
      if (!quiet) pg.heard({ ...panel.prefs });
      return new Promise((ok) => held.push(() => ok(answer)));
    },
  })), { prefs: { mic: false }, drawn: [], emit() { this.drawn.push(this.prefs.mic); } });
  pg.heard = (prefs) => { pg.prefsHeard++; pg.prefs = prefs; pg.emit(); }; // her event, as the presenter's case "prefs"
  return { pg, release: async (i) => { held[i](); await new Promise((r) => setImmediate(r)); } };
}

test("her event before its answer: the same value, the answer not drawn again", async () => {
  const { pg, release } = rig();
  const w = pg.setPrefs({ mic: true });
  await release(0); await w;
  assert.equal(pg.prefs.mic, true);
  assert.deepEqual(pg.drawn, [true]);
});

test("two quick toggles, B's answer before A's: ends on B, A never drawn over it", async () => {
  const { pg, release } = rig();
  const a = pg.setPrefs({ mic: true }), b = pg.setPrefs({ mic: false });
  await release(1); await release(0); await Promise.all([a, b]);
  assert.equal(pg.prefs.mic, false);
  assert.deepEqual(pg.drawn, [true, false], "an older answer drawn over the newer");
});

test("two quick toggles, answers in order: ends on B", async () => {
  const { pg, release } = rig();
  const a = pg.setPrefs({ mic: true }), b = pg.setPrefs({ mic: false });
  await release(0); await release(1); await Promise.all([a, b]);
  assert.equal(pg.prefs.mic, false);
  assert.deepEqual(pg.drawn, [true, false]);
});

test("no event (her stream down): the last write's answer drawn, an older late one not", async () => {
  const { pg, release } = rig({ quiet: true });
  const a = pg.setPrefs({ mic: true }), b = pg.setPrefs({ mic: false });
  await release(1); await release(0); await Promise.all([a, b]);
  assert.equal(pg.prefs.mic, false, "a late answer of an older write drawn last");
  assert.deepEqual(pg.drawn, [false]);
});
