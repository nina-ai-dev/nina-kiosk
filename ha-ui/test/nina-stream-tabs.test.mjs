// node --test ha-ui/test/nina-stream-tabs.test.mjs — one stream for all her tabs (the user, 2026-12-24: six tabs of hers
// in Chrome held all six connections to her panel, and a reload waited a minute): the tab holding the lock opens it and
// passes it on; the next one waiting opens it when that tab goes. Fake tabs, a fake Web Locks and BroadcastChannel.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const SRC = readFileSync(new URL("../www/nina/nina-stream.js", import.meta.url), "utf8");
const settle = () => new Promise((r) => setTimeout(r, 5));

function browser({ shared = true } = {}) {
  const opened = [], timers = [], held = new Map(), channels = new Set();
  class EventSource extends EventTarget {
    constructor(url) { super(); this.url = url; this.closed = false; opened.push(this); }
    close() { this.closed = true; }
    send(kind, data) { this.dispatchEvent(new MessageEvent(kind, { data })); }
  }
  const locks = { // one holder per name, the others waiting in turn; an abort takes a waiter out
    request(name, { signal }, f) {
      return new Promise((resolve, reject) => {
        const q = held.get(name) || held.set(name, []).get(name);
        const me = { run: () => Promise.resolve(f()).then(resolve, reject).finally(() => { q.shift(); q[0]?.run(); }) };
        signal?.addEventListener("abort", () => { const i = q.indexOf(me); if (i > 0) { q.splice(i, 1); reject(new Error("aborted")); } });
        q.push(me);
        if (q.length === 1) me.run();
      });
    },
  };
  class BroadcastChannel {
    constructor(name) { this.name = name; channels.add(this); }
    postMessage(data) { for (const c of channels) if (c !== this && c.name === this.name) setTimeout(() => channels.has(c) && c.onmessage?.({ data })); }
    close() { channels.delete(this); }
  }
  const tab = () => {
    const w = new EventTarget(), origin = "http://localhost:8770";
    Object.assign(w, { location: { origin } });
    w.parent = w;
    if (shared) Object.assign(w, { navigator: { locks }, BroadcastChannel });
    new Function("window", "location", "EventSource", "addEventListener", "setTimeout", "clearTimeout", SRC)(
      w, w.location, EventSource, w.addEventListener.bind(w), (f, ms) => timers.push({ f, ms }), () => {});
    w.hear = (kind) => { const got = []; w.__ninaStreams[origin].addEventListener(kind, (e) => got.push(e.data ?? kind)); return got; };
    w.fire = (kind, persisted) => { const e = new Event(kind); e.persisted = persisted; w.dispatchEvent(e); };
    return w;
  };
  return { opened, timers, tab, live: () => opened.filter((e) => !e.closed) };
}

test("three tabs of hers have one stream, and every tab hears it", async () => {
  const { tab, live } = browser(), a = tab(), b = tab(), c = tab();
  await settle();
  const got = [a.hear("ev"), b.hear("ev"), c.hear("ev")];
  assert.equal(live().length, 1);
  assert.equal(live()[0].url, "http://localhost:8770/api/events");
  live()[0].send("ev", "x");
  await settle();
  assert.deepEqual(got, [["x"], ["x"], ["x"]]);
});

test("a tab come later is told what stands: up, and the last status", async () => {
  const { tab, live } = browser(), a = tab();
  await settle();
  live()[0].onopen(); live()[0].send("status", "s1"); live()[0].send("status", "s2");
  const b = tab(), up = b.hear("up"), status = b.hear("status");
  await settle();
  assert.deepEqual([up.length, status, live().length], [1, ["s2"], 1]);
});

test("the tab that leads goes: the next opens the stream, and the others hear that one", async () => {
  const { tab, live } = browser(), a = tab(), b = tab(), c = tab();
  await settle();
  const first = live()[0], gotC = c.hear("ev");
  a.fire("pagehide");
  await settle();
  assert.equal(first.closed, true);
  assert.equal(live().length, 1, "one stream again, the next tab's");
  live()[0].send("ev", "y");
  await settle();
  assert.deepEqual(gotC, ["y"]);
  b.fire("pagehide"); // that one goes too: the last tab opens its own
  await settle();
  assert.equal(live().length, 1);
});

test("a tab that is not leading goes: the stream stays, and the tab hears no more", async () => {
  const { tab, live } = browser(), a = tab(), b = tab();
  await settle();
  const gotB = b.hear("ev");
  b.fire("pagehide");
  live()[0].send("ev", "z");
  await settle();
  assert.deepEqual([live().length, gotB], [1, []]);
  b.fire("pageshow", true); // the browser brings it back: it listens again, no stream of its own
  await settle();
  live()[0].send("ev", "w");
  await settle();
  assert.deepEqual([live().length, gotB], [1, ["w"]]);
});

test("the stream's error is told to every tab, and the tab that leads opens one again after 5 s", async () => {
  const { tab, live, timers } = browser(), a = tab(), b = tab();
  await settle();
  const down = b.hear("down");
  live()[0].onerror();
  await settle();
  assert.deepEqual([down.length, live().length, timers.at(-1).ms], [1, 0, 5000]);
  timers.at(-1).f();
  assert.equal(live().length, 1);
});

test("CONTROL: a browser without Web Locks (not a secure context): each tab its own stream, as before", async () => {
  const { tab, live } = browser({ shared: false });
  tab(); tab(); tab();
  await settle();
  assert.equal(live().length, 3);
});
