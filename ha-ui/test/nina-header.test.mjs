// Her top bar on a phone (the user, 2026-12-17, a Pixel 7): her name's column grew from 0 (flex: 1), so her buttons
// never went under her name: it was squeezed to "h…" and her name ran under the mic. Seen rendered at 412 px (Chrome
// headless): with a basis of its own her buttons wrap under her name; at a tablet's width, one line as before.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const card = readFileSync(new URL("../www/nina/nina-card.js", import.meta.url), "utf8");
const rule = (sel) => (card.match(new RegExp("\\n\\s*" + sel.replace(".", "\\.") + " \\{([^}]*)\\}")) || [])[1] || "";

test("her name's column keeps room of its own, so her buttons wrap under it on a phone", () => {
  const who = rule(".who");
  assert.match(who, /flex:\s*1 1 (1[2-9]\d|[2-9]\d\d)px/, `.who { ${who} }: a basis of its own, not 0`);
  assert.match(rule(".top"), /flex-wrap:\s*wrap/, "the bar wraps");
});

test("her name never runs over her buttons: one line, cut with …", () => {
  const name = rule(".name");
  for (const p of [/white-space:\s*nowrap/, /overflow:\s*hidden/, /text-overflow:\s*ellipsis/]) assert.match(name, p);
});

// The user, 2026-12-17, on 156: on a phone her buttons always on a line of their own; no People button, and no
// portrait/landscape switch on a phone (a tablet keeps it: the user, 2026-12-03).
test("a phone: all her buttons on a second line of their own", () => {
  const m = card.match(/@media \(max-width: 599px\) \{ \.toggles \{([^}]*)\} \}/);
  assert.ok(m, "a phone's rule for her buttons");
  assert.match(m[1], /flex-basis:\s*100%/);
});

test("no People button on her top bar", () => {
  assert.doesNotMatch(card, /<button class="people"/);
  assert.doesNotMatch(card, /querySelector\("button\.people"\)/);
});

const from = card.indexOf("function onPhone("), to = card.indexOf("\n", card.indexOf("function onPhone("));
const onPhone = new Function(card.slice(from, to) + "; return onPhone;")();
test("the portrait/landscape switch: none on a phone, kept on a tablet", () => {
  assert.equal(onPhone({ width: 412, height: 915 }), true, "a Pixel 7 upright");
  assert.equal(onPhone({ width: 915, height: 412 }), true, "a Pixel 7 on its side");
  assert.equal(onPhone({ width: 600, height: 1024 }), false, "a 7-inch tablet (1024x600 at its density 1)");
  assert.equal(onPhone({ width: 1280, height: 800 }), false, "a tablet on its side");
  assert.match(card, /turnButton\(\) \{\n\s*if \(onPhone\(\)\) return;/, "turnButton asks onPhone first");
});
