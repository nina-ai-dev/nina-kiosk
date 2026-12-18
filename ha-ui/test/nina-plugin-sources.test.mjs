// One card per plugin whichever marketplaces list it (the user's Pixel, 2026-12-18: a test marketplace made every
// plugin two cards): the card's line says where it is installed from, and its marketplaces are a choice, each with
// its version, the one shown chosen. Listed once: no choice.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../www/nina/nina-cards.js", import.meta.url), "utf8");
const a = src.indexOf("function sourceChoice("), b = src.indexOf("\n}\n", a) + 2;
const sourceChoice = new Function(`${src.slice(a, b)}; return sourceChoice;`)();
const two = (installed) => ({ name: "persona-elio", marketplace: installed || "nina-plugins", installed: !!installed, sources: [
  { marketplace: "nina-plugins", version: "0.2.0", official: true, installed: installed === "nina-plugins" },
  { marketplace: "nina-plugins#test/wake-v3", version: "0.2.1-wake3", official: false, installed: installed === "nina-plugins#test/wake-v3" },
] });

test("not installed: from the official one, both offered with their versions", () => {
  const c = sourceChoice(two(""));
  assert.equal(c.mark, "from nina-plugins");
  assert.deepEqual(c.options, [
    { value: "persona-elio@nina-plugins", selected: true, text: "nina-plugins (official) · 0.2.0" },
    { value: "persona-elio@nina-plugins#test/wake-v3", selected: false, text: "nina-plugins#test/wake-v3 · 0.2.1-wake3" },
  ]);
});

test("installed from the test marketplace: marked, it is the one chosen", () => {
  const c = sourceChoice(two("nina-plugins#test/wake-v3"));
  assert.equal(c.mark, "installed from nina-plugins#test/wake-v3");
  assert.deepEqual(c.options.map((o) => [o.selected, o.text]), [
    [false, "nina-plugins (official) · 0.2.0"], [true, "nina-plugins#test/wake-v3 · 0.2.1-wake3 · installed"]]);
});

test("CONTROL: listed by one marketplace: no choice", () => {
  assert.equal(sourceChoice({ name: "weather", marketplace: "nina-plugins", sources: undefined }), null);
  assert.equal(sourceChoice({ name: "weather", marketplace: "nina-plugins", sources: [{ marketplace: "nina-plugins" }] }), null);
});
