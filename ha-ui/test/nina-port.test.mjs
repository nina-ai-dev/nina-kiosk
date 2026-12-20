// node --test ha-ui/test/nina-port.test.mjs — her screens reach her panel through one port (nina-port.js; nina-live
// docs/design/qt-view.md, step 2): no view, card or page of hers opens her panel's stream, posts to it or builds its
// URL by itself, so the view protocol is in one place and another transport (Qt's, a car's) can stand in for HTTP.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const WWW = new URL("../www/nina/", import.meta.url);
// the transport itself: the port, and her own pages' first stream (a plain script that runs before any module)
const TRANSPORT = new Set(["nina-port.js", "nina-stream.js"]);
// pages for trying things by hand, not her screens
const BENCH = new Set(["parallax-test.html", "scenes.html", "catalog.html", "preview.html", "blank.html"]);

const code = (src) => src.split("\n").filter((l) => !/^\s*(\/\/|\*)/.test(l)).join("\n") // whole-line comments aside
  .replace(/\/\/[^\n"'`]*$/gm, "");

test("only the port opens her panel's stream, posts to her panel or opens her audio socket", () => {
  const files = readdirSync(WWW).filter((f) => /\.(js|html)$/.test(f) && !TRANSPORT.has(f) && !BENCH.has(f));
  const found = [];
  for (const f of files) {
    const src = code(readFileSync(new URL(f, WWW), "utf8"));
    for (const [what, re] of [
      ["an event stream", /new EventSource\(/],
      ["a socket", /new WebSocket\(/],
      ["a call by URL", /fetch\([^)]*\/api\//],
      ["her panel's address worked out", /:8770`/],
    ]) if (re.test(src)) found.push(`${f}: ${what}`);
  }
  assert.deepEqual(found, [], "use nina-port.js (port(panel).act, .state, .stream, …)");
});

// the port on a fake transport: what each verb sends, and the answers' rules
const sent = [];
globalThis.location = { protocol: "http:", hostname: "screen.test" };
const { port, panelOf, use, http } = await import("../www/nina/nina-port.js");

test("her panel is a view's own, else her page's, else this host's :8770", () => {
  assert.equal(panelOf(), "http://screen.test:8770");
  assert.equal(panelOf({ panel: "http://her.test:9000" }), "http://her.test:9000");
  globalThis.NINA_PANEL = "http://page.test:18880";
  assert.equal(panelOf(), "http://page.test:18880");
  delete globalThis.NINA_PANEL;
});

test("an action is her panel's /api/do: a string as it is, a value as JSON text, none as none", async () => {
  use({ call: async (panel, path, body, opts) => (sent.push({ panel, path, body, opts }), { ok: true }), stream: () => null, socket: () => null });
  const p = port("http://her.test:8770");
  await p.act("type", "hello");
  await p.act("gesture", { item: "lamp" });
  await p.act("sample");
  await p.act("stage_audio", "f1 on", { keepalive: true });
  assert.deepEqual(sent.map((s) => [s.path, s.body]), [
    ["/api/do", { action: "type", arg: "hello" }],
    ["/api/do", { action: "gesture", arg: '{"item":"lamp"}' }],
    ["/api/do", { action: "sample" }],
    ["/api/do", { action: "stage_audio", arg: "f1 on" }],
  ]);
  assert.deepEqual(sent[3].opts, { keepalive: true });
  sent.length = 0;
  await p.state(); await p.conversation(); await p.recent(); await p.prefs({ voice: false }); await p.guest("panel");
  assert.deepEqual(sent.map((s) => [s.path, s.body]), [
    ["/api/state", undefined], ["/api/conversation", undefined], ["/api/recent", undefined],
    ["/api/prefs", { voice: false }], ["/api/guest", { scope: "panel" }],
  ]);
  delete globalThis.__ninaTransport;
});

test("http: a JSON answer as it is, any other as {error}; a panel not reached rejects", async () => {
  const answer = (status, text) => async () => ({ status, statusText: "Bad Gateway", text: async () => text });
  globalThis.fetch = answer(200, '{"prefs":{}}');
  assert.deepEqual(await http.call("http://her.test", "/api/state"), { prefs: {} });
  globalThis.fetch = answer(502, "");
  assert.deepEqual(await http.call("http://her.test", "/api/state"), { error: "Bad Gateway" });
  globalThis.fetch = answer(500, "no such action");
  assert.deepEqual(await http.call("http://her.test", "/api/do", { action: "x" }), { error: "no such action" });
  globalThis.fetch = async () => { throw new TypeError("Failed to fetch"); };
  await assert.rejects(http.call("http://her.test", "/api/state"));
  let init;
  globalThis.fetch = async (u, i) => { init = i; return { text: async () => "{}" }; };
  await http.call("http://her.test", "/api/do", { action: "stage_audio" }, { keepalive: true });
  assert.equal(init.method, "POST"); assert.equal(init.keepalive, true);
  await http.call("http://her.test", "/api/state");
  assert.equal(init.method, undefined);
});
