// node --test ha-ui/test/nina-plugins-configure.test.mjs — a plugin's Configure button in her Plugins card: a jump to
// the plugin's own settings card on her Settings page, which side.html tags with the plugin's name (the user, 2026-12-12).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../www/nina/nina-cards.js", import.meta.url), "utf8");
const side = readFileSync(new URL("../www/nina/side.html", import.meta.url), "utf8") + readFileSync(new URL("../www/nina/nina-pages.js", import.meta.url), "utf8") // her pages' definitions (nina-pages.js since 2026-12-18);
const part = src.slice(src.indexOf("const configId = "), src.indexOf("//   type: custom:nina-plugins-card"));
const { configId, configCard, goConfigure } = new Function(`${part}; return { configId, configCard, goConfigure };`)();

// a page with the settings cards of some plugins, as side.html tags them
const page = (...names) => {
  const els = new Map(names.map((n) => [`config-${n}`, { id: `config-${n}`, scrolled: [], cls: new Set(),
    scrollIntoView(o) { this.scrolled.push(o); }, classList: { add(c) { els.get(`config-${n}`).cls.add(c); }, remove(c) { els.get(`config-${n}`).cls.delete(c); } } }]));
  return { getElementById: (id) => els.get(id) || null, els };
};

test("the anchor is the plugin's name; a name that is not a plugin's has none", () => {
  assert.equal(configId("google-services"), "config-google-services");
  for (const bad of ["", undefined, "a b", "../x", "x\"]", "Tuya", "-x"]) assert.equal(configId(bad), "", String(bad));
});

test("a plugin with a settings card on the page is found; one without, or no page, is not", () => {
  const doc = page("tuya", "google-services");
  assert.equal(configCard(doc, "tuya").id, "config-tuya");
  assert.equal(configCard(doc, "feeds"), null); // a plugin with no settings
  assert.equal(configCard(undefined, "tuya"), null);
  assert.equal(configCard({}, "tuya"), null); // a page that is not a document
  assert.equal(configCard(doc, "x\"]"), null);
});

test("Configure scrolls to that plugin's card, and only to it", () => {
  const doc = page("tuya", "prana");
  assert.equal(goConfigure(doc, "prana"), true);
  assert.deepEqual(doc.els.get("config-prana").scrolled, [{ behavior: "smooth", block: "start" }]);
  assert.ok(doc.els.get("config-prana").cls.has("configure"));
  assert.deepEqual(doc.els.get("config-tuya").scrolled, []);
  assert.equal(goConfigure(doc, "feeds"), false);
});

test("her Settings page tags a plugin's settings cards with its name, the first as the anchor", () => {
  assert.match(side, /theirSettings\.push\(\.\.\.\(c\.settings \|\| \[\]\)\.map\(\(\[tag, conf\]\) => \[tag, conf, p\.name\]\)\)/);
  const make = side.slice(side.indexOf("const make = (card) => {"), side.indexOf("const build = (["));
  assert.match(make, /el\.dataset\.plugin = plugin/);
  assert.match(make, /if \(!anchored\.has\(plugin\)\) \{ anchored\.add\(plugin\); el\.id = `config-\$\{plugin\}`; \}/);
  // the tagging as the page does it, on plain objects: two cards of one plugin, one of another, one of hers
  const anchored = new Set(), build = ([tag]) => ({ tag, dataset: {} });
  const run = new Function("anchored", "build", `${make}; return make;`)(anchored, build);
  const out = [["a-card", {}, "tuya"], ["b-card", {}, "tuya"], ["c-card", {}, "google-services"], ["nina-settings-card", {}], ["x", {}, "Not A Name"]].map(run);
  assert.deepEqual(out.map((e) => [e.tag, e.dataset.plugin, e.id]), [["a-card", "tuya", "config-tuya"], ["b-card", "tuya", undefined],
    ["c-card", "google-services", "config-google-services"], ["nina-settings-card", undefined, undefined], ["x", undefined, undefined]]);
});

test("a link naming the card (#config-NAME) opens her Settings page at it", () => {
  assert.match(side, /const named = \/\^#config-\[a-z0-9-\]\+\$\/\.test\(location\.hash\) && document\.getElementById\(location\.hash\.slice\(1\)\)/);
  assert.match(side, /go\("settings", true\); requestAnimationFrame\(\(\) => named\.scrollIntoView/);
});

test("the plugin's row offers Configure only when the page has its card, first of its buttons", () => {
  const card = src.slice(src.indexOf("class NinaPluginsCard extends NinaBase {"));
  const row = card.slice(card.indexOf("const rowOf = (p) => {"), card.indexOf("// the branches closed at first"));
  assert.match(row, /if \(!configCard\(document, p\.name\)\) return;/);
  assert.match(row, /x\.textContent = "Configure"/);
  assert.match(row, /goConfigure\(document, p\.name\)/);
  // an installed plugin's row: Configure before Restart / Upgrade / Roll back / Uninstall; any other row too
  assert.ok(row.indexOf("row.append(what); configure();") > 0 && row.indexOf("row.append(what); configure();") < row.indexOf('mini("Restart"'));
  assert.match(row, /\} else \{ row\.append\(what\); configure\(\); \}/);
  assert.equal(row.match(/row\.append\(what\)/g).length, 3); // the one she ships, an installed one, any other
  assert.equal(row.match(/row\.append\(what\); configure\(\);/g).length, 3);
});

test("the plugin she ships (her personality) is installed with her: its switch, an upgrade from the store, never Uninstall (K2)", () => {
  const card = src.slice(src.indexOf("class NinaPluginsCard extends NinaBase {"));
  const row = card.slice(card.indexOf("const rowOf = (p) => {"), card.indexOf("// the branches closed at first"));
  const shipped = row.slice(row.indexOf("if (p.shipped && !p.installed) {"), row.indexOf("const inst = byName.get(p.name);"));
  assert.ok(shipped.length > 0);
  assert.match(shipped, /pill\.textContent = "installed"/);
  assert.match(shipped, /top\.append\(plugSwitch\(document, p\.name, !!p\.off,/);
  assert.match(shipped, /"plugin_install"/);
  assert.match(shipped, /return row;/);
  assert.doesNotMatch(shipped, /plugin_uninstall|"Uninstall"/); // its comment may say "never Uninstall"
});

// Its on/off is a switch beside its name that shows the state (the user, 2026-12-20: "now Google say off, but probably
// it's just trigger to make it off"): on, it is drawn on and a tap turns it off; off, the other way. CONTROL: no
// button labelled On or Off is left on a row.
test("a plugin's on/off is a switch beside its name, showing its state", async () => {
  const fn = src.slice(src.indexOf("function plugSwitch("), src.indexOf("const configId = "));
  const plugSwitch = new Function(`${fn}; return plugSwitch;`)();
  const el = () => { const a = {}, cls = new Set(), on = {};
    return { attrs: a, cls, setAttribute(k, v) { a[k] = v; }, addEventListener(t, f) { on[t] = f; }, click() { on.click({ stopPropagation() {} }); },
      set className(v) { cls.clear(); v.split(" ").filter(Boolean).forEach((c) => cls.add(c)); },
      classList: { toggle(c, f) { f ? cls.add(c) : cls.delete(c); } } }; };
  const doc = { createElement: () => el() };
  const asked = [];
  const act = (a, n) => { asked.push([a, n]); return Promise.resolve(); };
  const on = plugSwitch(doc, "google-services", false, act);
  assert.ok(on.cls.has("switch") && on.cls.has("on") && on.attrs["aria-checked"] === "true" && on.attrs.role === "switch");
  on.click();
  assert.deepEqual(asked.at(-1), ["plugin_disable", "google-services"]);
  assert.ok(!on.cls.has("on") && on.disabled, "turned off at the tap, and waits for her panel");
  const off = plugSwitch(doc, "tuya", true, act);
  assert.ok(!off.cls.has("on") && off.attrs["aria-checked"] === "false");
  off.click();
  assert.deepEqual(asked.at(-1), ["plugin_enable", "tuya"]);
  const card = src.slice(src.indexOf("class NinaPluginsCard extends NinaBase {"));
  const row = card.slice(card.indexOf("const rowOf = (p) => {"), card.indexOf("// the branches closed at first"));
  assert.doesNotMatch(row, /mini\("(On|Off)"/);
});
