// node --test ha-ui/test/nina-tree.test.mjs — a plugin's card as data drawn with her catalog's elements (nina-tree.js;
// nina-live docs/design/qt-view.md step 5): each element's markup, its values named, its actions' calls, words escaped.
import test from "node:test";
import assert from "node:assert/strict";
import { treeHTML, element, KINDS } from "../www/nina/nina-tree.js";
import { readFileSync } from "node:fs";

test("every element of the card's data (panel.proto Element) is drawn, and is in her catalog", () => {
  const proto = ["row", "field", "slider", "toggle", "choice", "switch", "button", "note", "warn", "heading", "text", "list", "pill", "empty", "image", "code"];
  assert.deepEqual([...KINDS].sort(), [...proto].sort());
  const ui = readFileSync(new URL("../www/nina/nina-ui.js", import.meta.url), "utf8");
  for (const k of proto) assert.match(ui, new RegExp(`name: "${k}"`), `${k} is not in her CATALOG`);
});

test("a form: its values named, its numbers' bounds, a choice's option chosen, an action's call", () => {
  const h = treeHTML({ content: [
    { row: { label: "Supervise", items: [{ toggle: { name: "supervise", on: true } }, { text: { text: "watch it" } }] } },
    { row: { label: "Warn at", items: [{ field: { name: "limit", type: "number", value: "75", min: 30, max: 120, step: 0.5 } }] } },
    { row: { label: "Sensor", items: [{ field: { name: "zone", type: "select", value: "b", options: [{ value: "", text: "the warmest" }, { value: "b", text: "B" }] } }] } },
    { row: { items: [{ button: { text: "Save", act: { path: "/ui/settings" } } }, { button: { text: "Read", ghost: true, act: { path: "/ui/read", args: { now: "1" } } } }] } },
  ] });
  assert.match(h, /<label>Supervise<\/label><input type="checkbox" data-name="supervise" checked><span class="u">watch it<\/span>/);
  assert.match(h, /<input data-name="limit" type="number" value="75" min="30" max="120" step="0.5"/);
  assert.match(h, /<option value="b" selected>B<\/option>/);
  assert.match(h, /<button data-act="\{&quot;path&quot;:&quot;\/ui\/settings&quot;,&quot;args&quot;:\{\}\}">Save<\/button>/);
  assert.match(h, /<button class="ghost" data-act="[^"]*now&quot;:&quot;1[^"]*">Read<\/button>/);
});

test("a list: each item's name, words, mark and own action; a code's place, hidden until its event", () => {
  const h = treeHTML({ content: [{ list: { items: [{ what: "cpu", text: "72.5 °C", mark: "chosen" },
    { what: "Ana's phone", at: 1797839408, text: "heard", button: { text: "Remove", ghost: true, act: { path: "/ui/unpair", args: { name: "Ana's phone" } } } }] } },
    { code: { event: "host_pairing" } }] });
  assert.match(h, /<div class="item chosen"><div class="when"><\/div><div class="what"><b>cpu<\/b><div>72.5 °C<\/div><\/div><\/div>/);
  assert.match(h, /<div class="when">\d\d:\d\d<\/div><div class="what"><b>Ana&#39;s phone<\/b>/);
  assert.match(h, /<button class="ghost" data-act="[^"]*unpair[^"]*Ana&#39;s phone[^"]*">Remove<\/button>/);
  assert.match(h, /<div class="code" data-event="host_pairing" hidden>/);
});

test("words are escaped; an element not in her catalog draws nothing", () => {
  assert.equal(element({ note: { text: `<img src=x onerror="a">` } }), `<div class="note">&lt;img src=x onerror=&quot;a&quot;&gt;</div>`);
  assert.equal(element({ marquee: { text: "x" } }), "");
  assert.equal(treeHTML({}), "");
});
