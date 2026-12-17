// Her top bar on a phone (the user, 2026-12-17, after 156-158; final): ONE row, on a phone as on a tablet: her orb,
// her name and state, her buttons. Her name and state give way, cut with …, never her buttons over them (a Pixel 7,
// 155: her name ran under the mic). No People button, no portrait/landscape switch on a phone (a tablet keeps it: the
// user, 2026-12-03). Seen rendered at 412 px and 1000 px (Chrome headless).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const card = readFileSync(new URL("../www/nina/nina-card.js", import.meta.url), "utf8");
const rule = (sel) => (card.match(new RegExp("\\n\\s*" + sel.replace(/\./g, "\\.") + " \\{([^}]*)\\}")) || [])[1] || "";

test("one row on a phone as on a tablet: no phone rule puts her buttons on a line of their own", () => {
  assert.doesNotMatch(card, /@media \(max-width: 599px\)/);
  assert.doesNotMatch(card, /order:\s*-1/);
});

test("her name and state give way; her buttons keep their size", () => {
  assert.match(rule(".who"), /flex:\s*1 1 0/);
  assert.match(rule(".who"), /min-width:\s*0/);
  assert.match(rule(".toggles"), /flex:\s*none/);
  assert.match(rule(".state"), /text-overflow:\s*ellipsis/);
});

test("her name is cut with …, her report flag stays whole beside it", () => {
  assert.match(card, /<div class="name"><span class="nm"> <\/span><span class="flag" hidden><\/span><\/div>/);
  const nm = rule(".name .nm");
  for (const p of [/white-space:\s*nowrap/, /overflow:\s*hidden/, /text-overflow:\s*ellipsis/]) assert.match(nm, p);
  assert.match(rule(".name .flag"), /flex:\s*none/);
  assert.match(card, /querySelector\("\.name \.nm"\)\?\.firstChild/, "her name written into its own span");
});

test("no People button on her top bar", () => {
  assert.doesNotMatch(card, /<button class="people"/);
  assert.doesNotMatch(card, /querySelector\("button\.people"\)/);
});

const from = card.indexOf("function onPhone("), to = card.indexOf("\n", from);
const onPhone = new Function(card.slice(from, to) + "; return onPhone;")();
test("the portrait/landscape switch: none on a phone, kept on a tablet", () => {
  assert.equal(onPhone({ width: 412, height: 915 }), true, "a Pixel 7 upright");
  assert.equal(onPhone({ width: 915, height: 412 }), true, "a Pixel 7 on its side");
  assert.equal(onPhone({ width: 600, height: 1024 }), false, "a 7-inch tablet (1024x600 at its density 1)");
  assert.equal(onPhone({ width: 1280, height: 800 }), false, "a tablet on its side");
  assert.match(card, /turnButton\(\) \{\n\s*if \(onPhone\(\)\) return;/, "turnButton asks onPhone first");
});
