// A plugin's targets, the devices it is deployed on (the user, 2026-12-19: "we need the tag in plugin, which is
// reflected in marketplace, and installation on device should match this tag"): her store offers on a phone only the
// plugins for Android, on a computer only those for a computer, and says each one's devices on its line.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../www/nina/nina-cards.js", import.meta.url), "utf8");
const fn = (name) => { const a = src.indexOf(`function ${name}(`), b = src.indexOf("\n}\n", a) + 2; return src.slice(a, b); };
const { offeredHere, targetsLine } = new Function(`const TARGET_WORDS = { host: "computers", android: "Android", ios: "iPhone and iPad" };
${fn("offeredHere")}${fn("targetsLine")}; return { offeredHere, targetsLine };`)();
const available = [
  { name: "host", targets: ["host"] },
  { name: "nina-android", targets: ["android"] },
  { name: "feeds", targets: ["host", "android"] },
  { name: "old", targets: undefined }, // a listing from before the tag: every device
];
const names = (v) => offeredHere(v).map((p) => p.name);

test("on a phone: the computer's own plugin is not offered", () => {
  assert.deepEqual(names({ target: "android", available }), ["nina-android", "feeds", "old"]);
});

test("on a computer: the phone's own plugin is not offered", () => {
  assert.deepEqual(names({ target: "host", available }), ["host", "feeds", "old"]);
});

test("installed already: listed whatever its targets, so it can be uninstalled", () => {
  assert.deepEqual(names({ target: "android", available: [{ name: "host", targets: ["host"], installed: true }] }), ["host"]);
});

test("its line says its devices", () => {
  assert.equal(targetsLine(["host"]), " · for computers");
  assert.equal(targetsLine(["host", "android"]), " · for computers and Android");
  assert.equal(targetsLine(undefined), "");
});

test("CONTROL: an older Nina that says no target is offered every plugin", () => {
  assert.deepEqual(names({ available }), ["host", "nina-android", "feeds", "old"]);
});
