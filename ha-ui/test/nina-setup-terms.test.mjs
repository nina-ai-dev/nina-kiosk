// Google Cloud's terms not accepted (every new account; nina-controller, 2026-12-17): the step's result carries its way
// on: a button to the console, and Check's words for after ("I accepted, go on"). CONTROLS: a result without a page, a
// result that is ok, and none: Check as it was, no button.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../www/nina/nina-cards.js", import.meta.url), "utf8");
const a = src.indexOf("function resultActions(");
const resultActions = new Function(src.slice(a, src.indexOf("\n}\n", a) + 2) + "; return resultActions;")();

test("the terms refused: Open Google Cloud, and I accepted, go on", () => {
  const r = { ok: false, detail: "Google Cloud's terms of service are not accepted for this account yet",
    open: "https://console.cloud.google.com/?authuser=v%40example.org", open_title: "Open Google Cloud", retry: "I accepted, go on" };
  assert.deepEqual(resultActions(r), { open: r.open, openTitle: "Open Google Cloud", check: "I accepted, go on" });
  assert.match(src, /b\.addEventListener\("click", \(\) => this\.open\(ra\.open\)\)/, "the button opens it (in her browser, NinaApp.open)");
  assert.match(src, /q\("\.check"\)\.textContent = ra\.check/);
});

test("CONTROL: no page, ok, or no result: Check, no button", () => {
  for (const r of [{ ok: false, detail: "Google refused: x", hint: "Press Check" }, { ok: true, open: "https://x", retry: "go" }, null, undefined])
    assert.deepEqual(resultActions(r), { open: "", openTitle: "Open the page", check: "Check" });
});
