// Her choice cards in her chat (choice-cards s-eeceac6b step 2): a card's view (her panel's event "card") drawn in the
// conversation, updated in place by card and generation; a tap names the card, its generation and the option
// (choice_answer), a card of several ticks (choice_tick) then Done; closed, it says why in words. CONTROLS: a closed
// card's tap asks nothing; Done is not tappable with nothing ticked; another generation is another entry; no id is
// shown as words.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cardHTML, tapOf, upsert, closedWords } from "../www/nina/nina-choice.js";

const which = (o = {}) => ({ card: "which", generation: "which-1", kind: "which", question: "Which Erin?", state: "open", none: "None of these",
  options: [{ id: "o1", label: "Erin Cooper", detail: "erin.cooper@example.org" }, { id: "o2", label: "Erin Shaw" }], opened: 1000, ...o });

test("an open card: the question, each option in words with its detail, None of these; no id shown as words", () => {
  const h = cardHTML(which());
  assert.match(h, /role="group" aria-label="Which Erin\?"/);
  assert.match(h, /<p class="q">Which Erin\?<\/p>/);
  assert.match(h, /data-act="answer" data-opt="o1" aria-pressed="false"><span class="l">Erin Cooper<\/span><span class="d">erin\.cooper@example\.org<\/span>/);
  assert.match(h, /data-opt="none">None of these</);
  assert.doesNotMatch(h.replace(/data-[a-z]+="[^"]*"/g, ""), />[^<]*\b(o1|o2|which-1)\b/, "CONTROL: no id among the words");
  assert.doesNotMatch(h, /disabled/);
});

test("a tap answers with the card, its generation and the option; CONTROL: a closed card's tap asks nothing", () => {
  assert.deepEqual(tapOf(which(), "answer", "o2"), { action: "choice_answer", arg: { card: "which", generation: "which-1", option: "o2" } });
  assert.deepEqual(tapOf(which(), "answer", "none").arg.option, "none");
  assert.equal(tapOf(which({ state: "answered", chosen: "o2", by: "tapped" }), "answer", "o1"), null);
});

test("closed: the chosen one marked with the word, how it was answered, the buttons off", () => {
  const h = cardHTML(which({ state: "answered", chosen: "o2", by: "said" }));
  assert.match(h, /class="opt on" data-act="answer" data-opt="o2" aria-pressed="true" disabled><span class="mark">✓ Chosen<\/span>/);
  assert.match(h, /<p class="state">Chosen: Erin Shaw \(said\)<\/p>/);
  assert.doesNotMatch(h, /data-opt="none"/, "no None of these on a closed card");
  assert.equal(closedWords(which({ state: "lapsed" })), "No longer asked: nobody answered");
  assert.equal(closedWords(which({ state: "replaced" })), "Replaced by a newer question");
  assert.equal(closedWords(which({ state: "answered", chosen: "none", by: "tapped" })), "Chosen: None of these (tapped)");
});

test("a card of several: tick boxes, a tick toggles, Done only with one ticked, answered with the set", () => {
  const v = which({ multiple: true, done: "Done", options: [{ id: "o1", label: "Erin Cooper" }, { id: "o2", label: "Mara Lind", ticked: true }, { id: "o3", label: "Ines Vale" }] });
  const h = cardHTML(v);
  assert.match(h, /data-act="tick" data-opt="o1" role="checkbox" aria-checked="false"><span class="box"/);
  assert.match(h, /class="opt on" data-act="tick" data-opt="o2" role="checkbox" aria-checked="true"><span class="mark" aria-hidden="true">✓<\/span><span class="vh">Ticked<\/span>/);
  assert.match(h, /data-act="done" data-opt="done">Done</);
  assert.deepEqual(tapOf(v, "tick", "o1").arg, { card: "which", generation: "which-1", option: "o1", on: true });
  assert.deepEqual(tapOf(v, "tick", "o2").arg.on, false, "a ticked one unticks");
  assert.deepEqual(tapOf(v, "done", "done"), { action: "choice_answer", arg: { card: "which", generation: "which-1", option: "done" } });
  const none = which({ multiple: true, options: v.options.map((o) => ({ ...o, ticked: false })) });
  assert.match(cardHTML(none), /data-act="done" data-opt="done" disabled>/, "CONTROL: nothing ticked, Done is off");
  const shut = which({ multiple: true, state: "answered", chosen: "done", chosen_set: ["o1", "o3"], by: "tapped", options: v.options });
  assert.match(cardHTML(shut), /<p class="state">Chosen: Erin Cooper, Ines Vale \(tapped\)<\/p>/);
  assert.doesNotMatch(cardHTML(shut), /data-act="done"/);
});

test("more than four: the first four and Show N more", () => {
  const opts = [1, 2, 3, 4, 5, 6].map((i) => ({ id: "o" + i, label: "Option " + i }));
  const h = cardHTML(which({ options: opts }));
  assert.equal((h.match(/data-act="answer" data-opt="o\d"/g) || []).length, 4);
  assert.match(h, /data-act="more">Show 2 more</);
  assert.equal((cardHTML(which({ options: opts }), true).match(/data-opt="o\d"/g) || []).length, 6);
});

test("a view told again updates its entry in place; CONTROL: another generation is another entry", () => {
  const msgs = [{ cls: "user", text: "mail Erin" }];
  const m = upsert(msgs, which());
  upsert(msgs, which({ state: "answered", chosen: "o1", by: "tapped" }));
  assert.equal(msgs.length, 2);
  assert.equal(m.card.state, "answered");
  assert.equal(m.t, 1000 * 1000, "drawn at the time it was asked");
  upsert(msgs, which({ generation: "which-2" }));
  assert.equal(msgs.length, 3);
});

test("the chat draws card events live and from the kept conversation, and keeps an open card past the cap", () => {
  const p = readFileSync(new URL("../www/nina/nina-presenter.js", import.meta.url), "utf8");
  const c = readFileSync(new URL("../www/nina/nina-card.js", import.meta.url), "utf8");
  assert.match(p, /case "card": if \(e\.card\) \{ upsert\(this\.msgs, e\.card\)/);
  assert.match(p, /else if \(e\.ev === "card" && e\.card\) upsert\(msgs, e\.card, t\)/);
  assert.match(p, /const i = this\.msgs\.findIndex\(\(m\) => !\(m\.card && m\.card\.state === "open"\)\)/);
  assert.match(c, /if \(m\.card\) \{ b\.innerHTML = cardHTML\(m\.card, m\.more\); return b; \}/);
  assert.match(c, /this\.act\(tap\.action, JSON\.stringify\(tap\.arg\)\)/); // her panel's /api/do, through the port
});

test("the shell's overlays are retired with the chat card: a card opened lights the screen and brings her up; CONTROL: a closed one does not", () => {
  const sh = readFileSync(new URL("../www/nina/shell.html", import.meta.url), "utf8");
  assert.doesNotMatch(sh, /id="confirm"|id="choices"|confirm_answer|confirmCards|choiceCards/);
  assert.match(sh, /if \(e\.ev === "card" && e\.card\?\.state === "open"\) \{ lit\(\); if \(document\.body\.classList\.contains\("ha"\)\) mode\("nina"\); \}/);
});
