// Her setup's first run on a phone (the user, 2026-12-17, Nina Pocket 155): signed in, the same "Sign in with Google"
// was still there beside Next and was pressed again; after her setup, "Back to Nina" stayed though her app comes back
// by itself.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const cards = readFileSync(new URL("../www/nina/nina-cards.js", import.meta.url), "utf8");
const page = readFileSync(new URL("../www/nina/setup.html", import.meta.url), "utf8");
const from = cards.indexOf("function signinActions("), to = cards.indexOf("class NinaSetupCard");
const signinActions = new Function(cards.slice(from, to) + "; return signinActions;")();

test("the sign-in step: its button alone, then signed in, the tick and Next alone", () => {
  const step = { input: "signin" };
  assert.deepEqual(signinActions(step, null), { signin: true, next: false, go: false });
  assert.deepEqual(signinActions(step, { ok: false, detail: "not allowed: tasks" }), { signin: true, next: false, go: false }); // refused: sign in again
  assert.deepEqual(signinActions(step, { ok: true, detail: "signed in as someone" }), { signin: false, next: true, go: true });
});

test("CONTROL: any other step keeps its Next as before, never a sign-in button", () => {
  for (const input of ["services", "cloud", "secret", "text"])
    for (const r of [null, { ok: true }, { ok: false }])
      assert.deepEqual(signinActions({ input }, r), { signin: false, next: true, go: false }, input);
});

// the page's own lines, run with a stand-in link and clock
const from2 = page.indexOf('const back = document.querySelector("a.back");'), to2 = page.indexOf('document.querySelector("main").appendChild(c);');
const run = () => {
  const back = { hidden: true }, timers = [], card = { on: null, addEventListener(_, f) { this.on = f; } };
  const doc = { querySelector: () => back };
  new Function("document", "c", "setTimeout", "clearTimeout", page.slice(from2, to2))(
    doc, card, (f) => { timers.push(f); return timers.length; }, (i) => { if (i) timers[i - 1] = null; });
  const state = (active, restarting) => card.on({ detail: { active, restarting } });
  return { back, timers, state };
};

test("Back to Nina: hidden from the start, while a step is open and while she restarts", () => {
  assert.match(page, /<a class="back"[^>]* hidden>Back to Nina<\/a>/);
  const p = run();
  p.state(true, false); assert.equal(p.back.hidden, true, "a step open");
  p.state(false, true); assert.equal(p.back.hidden, true, "restarting: her app comes back by itself");
});

test("Back to Nina shows when nothing brings her back: a restart not back in time, or her setup ended with no restart", () => {
  const p = run();
  p.state(false, true);
  p.timers.filter(Boolean).forEach((f) => f());
  assert.equal(p.back.hidden, false, "the restart did not bring her back");
  const q = run();
  q.state(false, false); assert.equal(q.back.hidden, false, "finished, no restart");
});
