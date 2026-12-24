// node --test ha-ui/test/nina-radio-find-typed.test.mjs — her Radio card's search box keeps what the person typed across
// the radio's changes (ivx-plugin, 2026-12-24: a second name typed went back to the first one at the radio's next change),
// and shows a search that came from elsewhere (her voice, ✕).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../www/nina/nina-domain-card.js", import.meta.url), "utf8");
const body = src.slice(src.indexOf("export function findShown(st, query) {"), src.indexOf("\n}\n", src.indexOf("export function findShown(st, query) {")) + 2);
const findShown = new Function(`${body.replace("export ", "")}; return findShown;`)();

test("a second name typed stays while the radio changes; a search from elsewhere is shown", () => {
  const st = {};
  assert.equal(findShown(st, ""), "");
  st.typed = "jazz";                                // typed, then Find: her search stands
  assert.equal(findShown(st, "jazz"), "jazz");
  st.typed = "swiss";                               // a second name typed, not yet found
  assert.equal(findShown(st, "jazz"), "swiss", "the radio's next change does not put the first name back");
  assert.equal(findShown(st, "jazz"), "swiss");
  assert.equal(findShown(st, "kexp"), "kexp", "a search said to her shows its name");
  assert.equal(findShown(st, ""), "", "a search cleared elsewhere empties the box");
  st.typed = "fip";
  assert.equal(findShown(st, undefined), "fip", "no search: what is typed");
});

test("the box takes what it shows from findShown, and ✕ empties what was typed", () => {
  const find = src.slice(src.indexOf("  findBox() {"), src.indexOf("  resultsOf(q, found) {"));
  assert.equal((find.match(/findShown\(this\.find, this\.radio\?\.query\)/g) || []).length, 2);
  assert.doesNotMatch(find, /this\.radio\?\.query \|\| this\.typed/);
  assert.match(find, /this\.find\.typed = i\.value/);
  const res = src.slice(src.indexOf("  resultsOf(q, found) {"), src.indexOf("  connectedCallback()"));
  assert.match(res, /this\.find\.typed = ""/);
});
