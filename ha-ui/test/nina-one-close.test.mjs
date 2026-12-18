// A panel opened large keeps one ×, its head's (the user, 2026-12-18: "calendar has 2 close buttons"): the overlay's
// own ✕ is hidden but still closes (closeLarge clicks it). CONTROL: a panel on a page has no overlay to touch.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ui = readFileSync(new URL("../www/nina/nina-ui.js", import.meta.url), "utf8");
const slice = (src, from, to) => { const a = src.indexOf(from); assert.ok(a >= 0, from); return src.slice(a, src.indexOf(to, a)); };
const { oneClose, closeLarge } = new Function(slice(ui, "function oneClose(", "// sceneImg:") +
  "; return { oneClose, closeLarge };")();

const overlay = () => {
  const x = { hidden: false, clicked: 0, click() { this.clicked++; } };
  const n = { id: "nina-expand", isConnected: false, querySelector: (q) => (q === ".bar button:last-child" ? x : null), remove() {} };
  const box = { parentNode: n };
  const root = { host: { parentNode: box } }; // the card's shadow root, its host in the overlay's box
  const card = { parentNode: root };
  return { x, card };
};

test("opened large: the overlay's ✕ is hidden, and the head's × still closes through it", () => {
  const { x, card } = overlay();
  oneClose(card);
  assert.equal(x.hidden, true);
  closeLarge(card);
  assert.equal(x.clicked, 1);
});

test("CONTROL: a panel on a page (no overlay) touches nothing", () => {
  const card = { parentNode: { parentNode: null } };
  assert.doesNotThrow(() => { oneClose(card); closeLarge(card); });
});

test("the panel's head calls oneClose once it is drawn", () => {
  assert.match(slice(ui, "export function panelHead(", "function oneClose("), /requestAnimationFrame\(\(\) => oneClose\(card\)\)/);
});
