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
