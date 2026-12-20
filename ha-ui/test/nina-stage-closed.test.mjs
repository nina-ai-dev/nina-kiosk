// node --test ha-ui/test/nina-stage-closed.test.mjs — the person's ✕ on her stage is told to her panel (stage_closed,
// with what was shown), so her voice does not go on believing it shown (Pascal, 2026-12-19, R10 S2/S4: photos closed
// with ✕, then "Show me my photos." was no screen call). stageClose as written in nina-card.js; her own close tells
// nothing (her screen tool knows).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const card = readFileSync(new URL("../www/nina/nina-card.js", import.meta.url), "utf8");
const from = card.indexOf("  stageClose() {"), to = card.indexOf("  stageEnd(quiet) {");
const stageClose = new Function(`return function ${card.slice(from, to).trim()}`)();

function rig(what) {
  const c = { stg: what ? { what } : null, sent: [], ended: 0, stageClose };
  c.stageEnd = () => { c.ended++; c.stg = null; };
  c.act = async (action, arg) => { c.sent.push([action, arg]); return {}; }; // her panel's /api/do, through the port
  return c;
}

test("✕ on the photos: closed, and stage_closed photos sent once", () => {
  const c = rig("photos");
  c.stageClose();
  assert.equal(c.ended, 1);
  assert.deepEqual(c.sent, [["stage_closed", "photos"]]);
});

test("the stage's ✕ goes through stageClose; her own close (the stage event) through stageEnd, telling nothing", () => {
  assert.match(card, /sq\("\.sclose"\)\.addEventListener\("click", \(\) => this\.stageClose\(\)\)/);
  assert.match(card, /if \(s === "close"\) return this\.stageEnd\(\);/);
});

test("CONTROL: nothing shown, nothing sent", () => {
  const c = rig(null);
  c.stageClose();
  assert.deepEqual(c.sent, []);
});
