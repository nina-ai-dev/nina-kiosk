// node --test ha-ui/test/nina-plugins-test.test.mjs — every plugin of hers answers Test (G1, for the Play testers):
// her Plugins card offers Test on a plugin's row when the plugin is hers and its settings card has no Test of its own;
// her host answers it (nina-live plugintest.go). CONTROLS: a plugin not hers has none; one whose settings card has its
// own Test keeps that one only (no second button).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../www/nina/nina-cards.js", import.meta.url), "utf8");
const from = src.indexOf("const testHere = ");
const testHere = new Function(`${src.slice(from, src.indexOf("\n", from))}; return testHere;`)();

test("Test on every plugin of hers without a check of its own; none on one not hers; no second one", () => {
  const v = { settings: [{ name: "home-assistant", test: true }, { name: "prana", test: false }] };
  assert.equal(testHere({ name: "tuya", installed: true }, v, false), true); // no settings card at all
  assert.equal(testHere({ name: "prana", installed: true }, v, false), true); // a card with no Test
  assert.equal(testHere({ name: "host" }, v, true), true); // hers by her config
  assert.equal(testHere({ name: "feeds" }, v, false), false); // CONTROL: offered, not installed
  assert.equal(testHere({ name: "home-assistant", installed: true }, v, false), false); // CONTROL: its card's own Test
  assert.equal(testHere({ name: "tuya", installed: true }, undefined, false), true); // an older host: no settings list
  const row = src.slice(src.indexOf("if (testHere(p, v, used))"), src.indexOf("if (testHere(p, v, used))") + 400);
  assert.ok(row.includes('this.act("plugin_test", p.name'), "the row's Test sends plugin_test for its plugin");
});
