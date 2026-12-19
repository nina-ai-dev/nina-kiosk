// node --test ha-ui/test/nina-pick-replaced.test.mjs — a photo picking replaced by a new one does not close the new
// QR (Pascal, 2026-12-19, R10 S4: Add photos again; the old picking's "cancelled" came after the new one's "open" and
// closed it at once). The presenter's photos_pick case as written in nina-presenter.js.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../www/nina/nina-presenter.js", import.meta.url), "utf8");
const from = src.indexOf('          case "photos_pick":'), to = src.indexOf('          case "typed":', from);
const onEv = new Function("e", `switch (e.ev) {\n${src.slice(from, to)}\n}`);
const rig = () => ({ pick: null, pickNote: null, emitted: 0, emit() { this.emitted++; }, on(e) { onEv.call(this, { ev: "photos_pick", ...e }); } });

test("the replaced picking's end (its own id) after the new open: the new QR stays", () => {
  const p = rig();
  p.on({ state: "open", id: "s1", png: "a" });
  p.on({ state: "open", id: "s2", png: "b" });
  p.on({ state: "cancelled", id: "s1" });
  assert.equal(p.pick?.id, "s2", "the new QR was closed");
});

test("the shown picking's own end closes it, and a Nina that names no id still closes it", () => {
  const p = rig();
  p.on({ state: "open", id: "s2" });
  p.on({ state: "done", id: "s2", copied: 3 });
  assert.equal(p.pick, null);
  assert.match(p.pickNote.text, /3 photos added/);
  const q = rig();
  q.on({ state: "open", id: "s1" });
  q.on({ state: "cancelled" }); // a Nina before ids on every state, and her app's own close (app.go): as before
  assert.equal(q.pick, null);
});

test("copying of the shown picking keeps its QR's place, marked copying", () => {
  const p = rig();
  p.on({ state: "open", id: "s3" });
  p.on({ state: "copying", id: "s3" });
  assert.deepEqual([p.pick?.id, p.pick?.copying], ["s3", true]);
});
