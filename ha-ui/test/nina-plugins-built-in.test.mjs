// node --test ha-ui/test/nina-plugins-built-in.test.mjs — a plugin row's Install or Uninstall says what it does: on a
// plugin she ships whose store upgrade is installed, Uninstall takes the upgrade away and the version she ships runs
// again, so the button says "Back to built-in" (claudia, 2026-12-20: a person and the tester read it as removal).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../www/nina/nina-cards.js", import.meta.url), "utf8");
const part = src.slice(src.indexOf("function installButton(p)"), src.indexOf("//   type: custom:nina-plugins-card"));
const installButton = new Function(`${part}; return installButton;`)();

test("a shipped plugin with its upgrade installed goes back to the built-in one, and says so", () => {
  const b = installButton({ name: "google-services", shipped: true, installed: true, version: "1.4.0", shipped_version: "1.3.0" });
  assert.equal(b.label, "Back to built-in");
  assert.match(b.title, /1\.4\.0.*google-services she ships \(1\.3\.0\) runs again/);
  assert.match(b.wait, /built-in google-services/);
});

test("CONTROL: any other plugin's button is as before", () => {
  assert.equal(installButton({ name: "kitchen", installed: true }).label, "Uninstall");
  assert.equal(installButton({ name: "kitchen" }).label, "Install");
  assert.equal(installButton({ name: "maps", builtin: true, installed: true }).label, "Use the app's own");
  assert.equal(installButton({ name: "maps", builtin: true }).label, "Update");
  assert.equal(installButton({ name: "kitchen", installed: true }).title, undefined);
});

test("the row uses it for its label, its hint and what it says while it works", () => {
  assert.match(src, /const ib = installButton\(p\); btn\.textContent = ib\.label; if \(ib\.title\) btn\.title = ib\.title;/);
  assert.match(src, /this\.act\("plugin_uninstall", p\.name, ib\.wait\)/);
});
