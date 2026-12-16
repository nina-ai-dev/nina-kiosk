// node --test ha-ui/test/nina-scroll.test.mjs — a swipe on a card scrolls her page (the user, 2026-12-16: in Settings
// "sliding finger and nothing happens"): a card's content box keeps no swipe for itself (overscroll-behavior: contain,
// which Chrome applies even when the box has nothing to scroll); only a card that fills its page, whose page does not
// scroll, keeps it. Read from the card frame's own CSS (nina-ui.js CSS).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../www/nina/nina-ui.js", import.meta.url), "utf8");
const css = src.slice(src.indexOf("export const CSS"), src.indexOf("`;", src.indexOf("export const CSS")))
  .replace(/\/\*[\s\S]*?\*\//g, ""); // its comments are words, not rules
const rules = (sel) => [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => m[1].split(",").some((s) => s.trim() === sel)).map((m) => m[2]);

test("a card's content keeps no swipe: the page scrolls from any card", () => {
  const r = rules(".content");
  assert.ok(r.length > 0, "the frame has a .content rule");
  for (const body of r) assert.doesNotMatch(body, /overscroll-behavior\s*:\s*contain/);
});

test("a card that fills its page keeps its swipes (its page does not scroll)", () => {
  assert.ok(rules(":host([data-fill]) .content").some((b) => /overscroll-behavior\s*:\s*contain/.test(b)));
});
