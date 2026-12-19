// node --test ha-ui/test/nina-pick-over-stage.test.mjs — the photo picker's QR comes over the slideshow it was asked
// from (Pascal, 2026-12-19, R10 S4: Add photos opened the picker and its QR sat under the stage, half covered: `.pick`
// (z-index 6, absolute) lost to `ha-card > :not(.face)` (z-index 1, relative), the more specific rule). Each rule of
// the card that sets the QR's position or z-index, by CSS specificity: the QR's own must win.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const card = readFileSync(new URL("../www/nina/nina-card.js", import.meta.url), "utf8");
const css = card.slice(card.indexOf("<style>"), card.indexOf("</style>"));

// [ids, classes and pseudo-classes and attributes, types], :not() counted by its argument
function specificity(sel) {
  let s = sel.replace(/:not\(([^)]*)\)/g, " $1 "), n = [0, 0, 0];
  n[0] += (s.match(/#[\w-]+/g) || []).length;
  n[1] += (s.match(/\.[\w-]+|\[[^\]]*\]|:(?!:)[\w-]+/g) || []).length;
  n[2] += (s.replace(/#[\w-]+|\.[\w-]+|\[[^\]]*\]|:[\w-]+/g, " ").match(/(^|[\s>+~])[a-z][\w-]*/gi) || []).length;
  return n;
}
// the cascade: the more specific rule; of two as specific, the later one
const outranks = (a, b) => a.spec[0] - b.spec[0] || a.spec[1] - b.spec[1] || a.spec[2] - b.spec[2] || a.at - b.at;
// the rules that reach the QR (a direct child of ha-card, class pick) and set z-index
function rules(css) {
  const out = [];
  for (const m of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const body = m[2];
    if (!/z-index/.test(body)) continue;
    for (const sel of m[1].split(",").map((x) => x.trim().replace(/^\/\*.*?\*\/\s*/s, ""))) {
      const reaches = /^(ha-card\s*>\s*)?\.pick$/.test(sel) || /^ha-card\s*>\s*:not\(\.(?!pick)[\w-]+\)$/.test(sel);
      if (reaches) out.push({ sel, at: m.index, own: /\.pick$/.test(sel), spec: specificity(sel), z: +body.match(/z-index:\s*(\d+)/)[1] });
    }
  }
  return out;
}

test("the picker's QR: its own rule outranks the card's ha-card > :not(.face), and sets it over the stage", () => {
  const rs = rules(css);
  const own = rs.find((r) => r.own), generic = rs.filter((r) => !r.own);
  assert.ok(own, "no z-index rule of the QR's own");
  assert.ok(generic.length, "the card's ha-card > :not(.face) rule not found: the test reads nothing");
  for (const g of generic) assert.ok(outranks(own, g) > 0, `${own.sel} ${own.spec} loses to ${g.sel} ${g.spec}`);
  const stage = +css.match(/ha-card > \.stage \{[^}]*z-index:\s*(\d+)/)[1];
  assert.ok(own.z > stage, `the QR's z-index ${own.z} is not over the stage's ${stage}`);
});

test("CONTROL: the rule as it was (.pick alone) loses to ha-card > :not(.face)", () => {
  const old = css.replace(/ha-card > \.pick \{/, ".pick {");
  const rs = rules(old), own = rs.find((r) => r.own), g = rs.find((r) => !r.own);
  assert.ok(outranks(own, g) < 0);
});
