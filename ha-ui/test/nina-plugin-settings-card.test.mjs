// A plugin with settings and no card of its own gets her generic settings card on her Settings page (the kitchen's
// Mealie and Grocy, the feeds' list: found on Nina Pocket, 2026-12-12: fields declared, a place in her files, and
// nowhere on her screens to set them, so no Configure either).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const cards = readFileSync(new URL("../www/nina/nina-cards.js", import.meta.url), "utf8");
const side = readFileSync(new URL("../www/nina/side.html", import.meta.url), "utf8") + readFileSync(new URL("../www/nina/nina-pages.js", import.meta.url), "utf8") // her pages' definitions (nina-pages.js since 2026-12-18);
const from = cards.indexOf("function settingsValues("), to = cards.indexOf("class NinaPluginSettingsCard");
const settingsValues = new Function(cards.slice(from, to) + "; return settingsValues;")();

const FIELDS = [{ key: "mealie_url", kind: "url" }, { key: "mealie_token", kind: "secret" }, { key: "note", kind: "text" }];

test("Save sends every plain field as typed and a secret only when one was typed", () => {
  assert.deepEqual(settingsValues(FIELDS, { mealie_url: " http://mealie.local ", mealie_token: "", note: "" }),
    { mealie_url: "http://mealie.local", note: "" });               // the kept secret is not touched, an emptied field is cleared
  assert.deepEqual(settingsValues(FIELDS, { mealie_url: "http://m", mealie_token: " t0ken ", note: "x" }),
    { mealie_url: "http://m", mealie_token: "t0ken", note: "x" });
  assert.deepEqual(settingsValues(undefined, {}), {});
});

// the page's own lines, run on what her panel tells: which plugins get the generic card
const lines = side.slice(side.indexOf("const carded = new Set("), side.indexOf("// her settings page: her own cards"));
const generic = (theirSettings, settings) => {
  new Function("theirSettings", "state", lines)(theirSettings, { facts: { settings: { market: { settings } } } });
  return theirSettings;
};

test("a plugin with fields and no settings card of its own gets her generic card, tagged with its name", () => {
  const got = generic([["nina-prana-card", {}, "prana"]], [
    { name: "kitchen", fields: [{ key: "mealie_url" }] }, { name: "feeds", fields: [{ key: "feeds" }] },
    { name: "prana", fields: [{ key: "address" }] },         // has its own card: not a second one
    { name: "empty", fields: [] }]);                          // nothing to set: no card
  assert.deepEqual(got, [["nina-prana-card", {}, "prana"],
    ["nina-plugin-settings-card", { plugin: "kitchen" }, "kitchen"], ["nina-plugin-settings-card", { plugin: "feeds" }, "feeds"]]);
});

test("a panel that tells no market (an older Nina) adds nothing", () => {
  const theirs = [["nina-tuya-card", {}, "tuya"]];
  new Function("theirSettings", "state", lines)(theirs, {});
  assert.equal(theirs.length, 1);
});

test("the card is defined, never shows a secret's value, and saves through plugin_config", () => {
  assert.match(cards, /customElements\.define\("nina-plugin-settings-card", NinaPluginSettingsCard\)/);
  const body = cards.slice(to, cards.indexOf('customElements.define("nina-plugin-settings-card"'));
  assert.match(body, /if \(f\.kind === "secret"\) i\.placeholder = /);   // a secret's field starts empty
  assert.doesNotMatch(body, /f\.kind === "secret"[^;]*i\.value = f\./);
  assert.match(body, /this\.act\("plugin_config", JSON\.stringify\(\{ plugin: name, values: settingsValues\(card\.fields, typed\) \}\)/);
});

// the class itself, over a document as small as it needs
function drawn(fields) {
  class El {
    constructor(tag) { Object.assign(this, { tag, kids: [], on: {}, dataset: {}, className: "", textContent: "", value: "" }); }
    append(...k) { this.kids.push(...k); }
    replaceChildren(...k) { this.kids = k; }
    addEventListener(n, f) { this.on[n] = f; }
    get all() { return this.kids.flatMap((k) => [k, ...k.all]); }
  }
  const document = { createElement: (t) => new El(t) }, sent = [];
  const Card = new Function("NinaBase", "document", "pluginTitle", cards.slice(from, to)
    + cards.slice(to, cards.indexOf('customElements.define("nina-plugin-settings-card"')) + "; return NinaPluginSettingsCard;")(class {}, document, String);
  const card = new Card(), parts = { ".set": new El("div"), ".row": new El("div"), ".msg": new El("div") };
  Object.assign(card, { c: { plugin: "feeds" }, root: { querySelector: (q) => parts[q] }, act: async (...a) => { sent.push(a); return {}; } });
  card.take({ settings: [{ name: "feeds", fields }] });
  const input = (key) => parts[".set"].all.find((e) => e.dataset.key === key);
  return { card, input, set: parts[".set"], save: async () => { await parts[".row"].kids[0].on.click(); return JSON.parse(sent.at(-1)[1]).values; } };
}

test("a field of the kind switch is her switch on its label's line, and Save sends on or off", async () => {
  const d = drawn([{ key: "bbc", label: "BBC", kind: "switch", value: "on", default: "on" }, { key: "dw", label: "DW", kind: "switch", value: "off", default: "on" },
    { key: "nyt", label: "NYT", kind: "switch", value: "", default: "on" }, { key: "every", label: "Minutes", kind: "text", value: "15" }]);
  assert.deepEqual(["bbc", "dw", "nyt"].map((k) => [d.input(k).type, d.input(k).checked]), [["checkbox", true], ["checkbox", false], ["checkbox", true]]);
  assert.equal(d.set.kids[0].kids[0], d.input("bbc"), "in its label: a tap on the words turns it");
  assert.equal(d.input("every").type, "text");
  assert.equal(d.input("every").value, "15");
  const dw = d.input("dw"); dw.checked = true; dw.on.change();
  assert.equal(d.card.editing, true, "not redrawn before it is saved");
  assert.deepEqual(await d.save(), { bbc: "on", dw: "on", nyt: "", every: "15" });  // what was not touched is not kept for him
});

test("without that kind a field is what it was: its text to type, also when that says on", () => {
  const d = drawn([{ key: "a", label: "A", kind: "text", value: "on" }, { key: "b", label: "B", value: "off" }]);
  assert.deepEqual([d.input("a").type, d.input("a").value, d.input("b").type, d.input("b").value], ["text", "on", "text", "off"]);
  assert.ok(d.set.kids.includes(d.input("a")), "under its label, not in it");
});

test("the Plugins card says which of two unrelated images she runs above the list, and nothing when there is none", () => {
  const body = cards.slice(cards.indexOf("class NinaPluginsCard"), cards.indexOf("class NinaPluginSettingsCard"));
  assert.match(body, /<div class="note prem" hidden><\/div><h4>Available<\/h4>/);
  assert.match(body, /prem\.hidden = !v\.premises; prem\.textContent = v\.premises \|\| "";/);
});

test("an installed plugin without a process has its on/off switch too (the way to choose which image runs); Restart only with one", () => {
  const body = cards.slice(cards.indexOf("class NinaPluginsCard"), cards.indexOf("class NinaPluginSettingsCard"));
  assert.match(body, /top\.append\(plugSwitch\(document, p\.name, !!inst\.off,/); // whatever its process
  assert.match(body, /if \(!inst\.off && inst\.state\) mini\("Restart", "plugin_restart"/);
});
