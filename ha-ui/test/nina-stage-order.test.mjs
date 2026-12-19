// node --test ha-ui/test/nina-stage-order.test.mjs — her slideshow keeps its order and place when its list comes again
// (R10 S2/S4 on Pocket 175 and 180, 2026-12-19: "Show me my photos", ⏭, ⏮ showed weather/1 at 1 / 26, not the first
// picture: her panel's reply and its album_photos event both hand the list over, and the second put it back unshuffled).
// stagePics as written in nina-card.js, on a card whose stageStep moves the place as the real one does.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const card = readFileSync(new URL("../www/nina/nina-card.js", import.meta.url), "utf8");
const from = card.indexOf("  async stagePics(urls, why, album) {"), to = card.indexOf("  stageStep(d) {");
const src = card.slice(from, to).trim().replace(/^async stagePics/, "async function stagePics");
const stagePics = new Function("ASSETS", "fetch", `return ${src}`)("/nina/", async () => ({ json: async () => ({ frames: { weather: 2, glow: 3, air: 4 } }) }));

function rig() {
  const c = { stg: { what: "photos" }, stagePics, api: async () => ({}) };
  c.root = { querySelector: () => ({ textContent: "" }) };
  c.stageStep = (d) => { const st = c.stg; st.i = (st.i + d + st.urls.length) % st.urls.length; };
  c.shown = () => c.stg.urls[c.stg.i];
  return c;
}

test("her scenes handed over twice (her panel's reply, then its event): ⏭ then ⏮ is the first picture again", async () => {
  for (let run = 0; run < 20; run++) { // the shuffle is random: many orders
    const c = rig();
    await c.stagePics(null, "no album"); // the reply
    const first = c.shown();
    await c.stagePics(null, "no album"); // the event
    assert.equal(c.shown(), first, "the second answer moved the picture shown");
    c.stageStep(1);
    c.stageStep(-1);
    assert.equal(c.shown(), first, "⏮ after ⏭ showed another picture");
  }
});

test("Google's list again within the hour (new addresses, the same photos): the same photo at the same place", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] }); // its 50-minute refresh, not run
  const c = rig();
  const list = (v) => Array.from({ length: 9 }, (_, k) => `https://photos/p${k}?v=${v}`);
  await c.stagePics(list(1));
  c.stageStep(1); c.stageStep(1);
  const at = c.stg.i, photo = c.shown().split("?")[0];
  await c.stagePics(list(2));
  assert.equal(c.stg.i, at);
  assert.equal(c.shown(), `${photo}?v=2`, "the refresh showed another photo at the place");
});

test("a list of another length: a new order, the place kept in range (it was left past the end)", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const c = rig();
  await c.stagePics(Array.from({ length: 9 }, (_, k) => `p${k}`));
  for (let k = 0; k < 7; k++) c.stageStep(1);
  await c.stagePics(["a", "b", "c"]);
  assert.ok(c.stg.i >= 0 && c.stg.i < 3, `place ${c.stg.i} outside the new list`);
  assert.deepEqual([...c.stg.urls].sort(), ["a", "b", "c"]);
});
