// node --test ha-ui/test/nina-screen-shared.test.mjs — what her screens show is kept once, by her panel, and every
// screen draws the same (nina-live docs/design/qt-view.md, step 4): her panel tells every screen the record after each
// write ("screen" events); a page with a change of its own not yet told holds what it hears, and the last write is the
// record. The presenter's part as written in nina-presenter.js (recOf, saveScreen, followScreen, heldScreen,
// showScreen), two pages on one fake panel that keeps the record as fsttm-live's web plugin does (writeScreen).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../www/nina/nina-presenter.js", import.meta.url), "utf8");
const canonSrc = src.slice(src.indexOf("export const canon = "), src.indexOf("\n", src.indexOf("  ? Object.fromEntries")) + 1);
const canon = new Function(`${canonSrc.replace("export const", "const")}; return canon;`)();
const from = src.indexOf("  screenRev: 0,"), to = src.indexOf("  start(panel) {", from);
const methods = new Function("port", "canon", `return {\n${src.slice(from, to)}\n};`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// panel: the record, its revision, its screens (each told every write, as her event stream tells it)
const panel = () => {
  const p = { rec: null, rev: 0, pages: [], writes: 0 };
  p.screen = (v) => {
    assert.ok(!("rev" in v), "her web screens write the last write, with no revision");
    p.writes++;
    const { put, drop, openWas, ...rest } = v; // put and drop: guests by key, against the record as it is (fsttm-live putDrop)
    if ("openWas" in v && (p.rec?.openGuest || null) !== (openWas || null)) delete rest.openGuest; // another card opened meanwhile
    const rec = { ...(p.rec || {}), ...rest };
    delete rec.from; if (v.from) rec.from = v.from;
    if (put || drop) {
      rec.guests = { ...(rec.guests || {}), ...(put || {}) };
      for (const k of drop || []) { delete rec.guests[k]; if (rec.openGuest === k) rec.openGuest = null; }
    }
    p.rec = { ...rec, rev: ++p.rev, at: 1 };
    for (const pg of p.pages) pg.followScreen({ ev: "screen", ...p.rec }); // its event can come before its answer
    return Promise.resolve({ ok: true, rev: p.rev });
  };
  return p;
};
// page: a presenter on the panel, with one card that shares the screen (follow: what it was told to show)
const page = (pn) => {
  const card = { c: { shared: true }, followed: [], follow(rec) { this.followed.push(rec); Object.assign(pg.screen, { guests: rec.guests || {}, openGuest: rec.openGuest || null, stg: rec.stg || null }); } };
  const pg = Object.assign(methods(() => ({ screen: pn.screen }), canon), {
    screen: { guests: {}, openGuest: null, stg: null }, cards: new Set([card]), emitted: 0, emit() { this.emitted++; }, card,
  });
  pn.pages.push(pg);
  return pg;
};

test("one screen opens a card: the other shows it, and does not write it back", async () => {
  const pn = panel(), a = page(pn), b = page(pn);
  a.screen.guests = { weather: { tool: "home_weather" } }; a.screen.openGuest = "weather";
  a.saveScreen();
  await sleep(600);
  assert.equal(pn.writes, 1);
  assert.equal(b.card.followed.length, 1, "the other screen was not told");
  assert.equal(b.card.followed[0].openGuest, "weather");
  assert.equal(a.card.followed.length, 0, "its own write, told back, was shown again");
  b.saveScreen(); // following is no change of its own
  await sleep(600);
  assert.equal(pn.writes, 1, "the record heard was written back");
  assert.deepEqual([a.screenRev, b.screenRev], [1, 1]);
});

test("a person's change on one screen, while the other's write of the same event comes in, is the last write", async () => {
  const pn = panel(), a = page(pn), b = page(pn);
  for (const pg of [a, b]) { pg.screen.guests = { news: {} }; pg.screen.openGuest = "news"; } // both drew her tool's card
  b.saveScreen();
  a.saveScreen();
  await sleep(100);
  a.screen.openGuest = null; // the person docks it on a, before a has told anything
  a.saveScreen();
  await sleep(1300);
  assert.equal(pn.rec.openGuest, null, "the person's change was lost");
  assert.equal(b.card.followed.at(-1)?.openGuest, null, "the other screen does not show it");
  assert.equal(a.card.followed.length, 0, "the record held on a (b's, older) was shown over its own change");
});

test("a record heard while this page's write is on its way is shown when it came after", async () => {
  const pn = panel(), a = page(pn);
  a.screen.openGuest = "x"; a.saveScreen();
  await sleep(550); // a's write sent, its answer not yet in
  a.saving = true;
  a.followScreen({ ev: "screen", rev: 7, openGuest: "later", from: "c" });
  assert.equal(a.card.followed.length, 0, "shown while its own write was on its way");
  a.saving = false; a.heldScreen(1);
  assert.equal(a.card.followed.at(-1)?.openGuest, "later");
  a.followScreen({ ev: "screen", rev: 8, from: "c" }); a.saving = true; a.followScreen({ ev: "screen", rev: 9, from: "c" });
  a.saving = false; a.heldScreen(10); // CONTROL: its write came after: the held one is not shown
  assert.equal(a.card.followed.length, 2);
});

test("her core's write (no page's) is shown by every page; an older record than known is not", async () => {
  const pn = panel(), a = page(pn), b = page(pn);
  a.followScreen({ ev: "screen", rev: 3, stg: { what: "weather", o: {}, min: false } });
  b.followScreen({ ev: "screen", rev: 3, stg: { what: "weather", o: {}, min: false } });
  assert.deepEqual([a.card.followed.length, b.card.followed.length], [1, 1]);
  a.followScreen({ ev: "screen", rev: 2, openGuest: "x" });
  assert.equal(a.card.followed.length, 1, "an older record was shown");
});

test("her core started again (another epoch): its revisions anew, shown though lower than the last known", () => {
  const pn = panel(), a = page(pn);
  a.followScreen({ ev: "screen", rev: 7, epoch: 100, openGuest: "x" });
  a.followScreen({ ev: "screen", rev: 1, epoch: 200, openGuest: "y" });
  assert.deepEqual(a.card.followed.map((r) => r.openGuest), ["x", "y"], "the new run's first record was not shown");
  a.followScreen({ ev: "screen", rev: 1, epoch: 200, openGuest: "z" }); // CONTROL: the same run, not newer
  assert.equal(a.card.followed.length, 2);
});

test("canon: the same record whatever the order of its keys (her panel's Go sorts them)", () => {
  assert.equal(canon({ b: 1, a: { d: [2, { y: 1, x: 2 }], c: null } }), canon({ a: { c: null, d: [2, { x: 2, y: 1 }] }, b: 1 }));
});

// Her core puts a tool's card (nina-live guests, step 5b) while a person docks another on a page: the page tells only
// what it changed (put, drop), so the card her core put a moment before stays, and the page shows it.
test("a card her core puts while a person changes another on a page: both stay", async () => {
  const pn = panel(), a = page(pn);
  pn.screen({ put: { music: { kind: "music" } }, openGuest: "music" }); // her core: the radio's card
  assert.equal(a.card.followed.at(-1)?.openGuest, "music");
  a.screen.guests = { music: { kind: "music", min: true } }; a.screen.openGuest = null; // the person docks it
  a.saveScreen();
  await sleep(100);
  pn.screen({ put: { weather: { kind: "info" } }, openGuest: "weather" }); // her core: the weather's card, before the page's write
  await sleep(600);
  assert.deepEqual(Object.keys(pn.rec.guests).sort(), ["music", "weather"], "a card was lost");
  assert.equal(pn.rec.guests.music.min, true, "the person's dock was lost");
  assert.equal(a.card.followed.at(-1)?.guests?.weather?.kind, "info", "the page does not show her core's card");
  a.screen.guests = { weather: a.screen.guests.weather }; // the person closes the radio's card: a drop
  a.saveScreen();
  await sleep(600);
  assert.deepEqual(Object.keys(pn.rec.guests), ["weather"]);
});
