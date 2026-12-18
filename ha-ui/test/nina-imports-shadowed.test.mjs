// A name her card files import is never declared again in them (2026-12-18: nina-cards.js's activity card declared a
// local follow, the background's scene, in the function that now also called nina-who.js's follow for its title; the
// call met the local before its line, "Cannot access 'follow' before initialization", and the card drew nothing).
// CONTROL: the scan finds such a shadow in a made-up file.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const dir = new URL("../www/nina/", import.meta.url);

export function shadows(src) {
  const names = new Set();
  for (const m of src.matchAll(/^import\s*\{([^}]*)\}\s*from/gm))
    for (const part of m[1].split(",")) { const n = part.trim().split(/\s+as\s+/).pop(); if (n) names.add(n); }
  for (const m of src.matchAll(/^import\s+(\w+)\s*(?:,|from)/gm)) names.add(m[1]);
  const found = [];
  for (const n of names)
    for (const m of src.matchAll(new RegExp(`(?:\\b(?:const|let|var|function)\\s+${n}\\b)`, "g")))
      found.push(`${n} at line ${src.slice(0, m.index).split("\n").length}`);
  return found;
}

test("no name her card files import is declared again in them", () => {
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".js"))) {
    assert.deepEqual(shadows(readFileSync(new URL(f, dir), "utf8")), [], f);
  }
});

test("CONTROL: a local of an imported name is found", () => {
  const src = 'import { who, follow } from "./nina-who.js";\nclass A { f() {\n  follow(t);\n  const follow = async () => {};\n} }\n';
  assert.deepEqual(shadows(src), ["follow at line 4"]);
});
