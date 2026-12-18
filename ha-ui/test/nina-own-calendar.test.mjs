// Her own Calendar panel where Google's embed shows nothing (the controller, 2026-12-18, the user's Pixel: Pocket's
// web view is signed in to no Google account, so the embed said "no permission"): there her week, Google's schedule's
// shape, from her host's calendar_read (no Google call from the page); ↗ opens Google's calendar outside the app.
// CONTROLS: a page with no app bridge (a desktop browser) keeps Google's embed; a link's tap without a bridge is the
// browser's own.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panels = readFileSync(new URL("../www/nina/nina-panels.js", import.meta.url), "utf8");
const ui = readFileSync(new URL("../www/nina/nina-ui.js", import.meta.url), "utf8");
const slice = (src, from, to) => { const a = src.indexOf(from); assert.ok(a >= 0, from); return src.slice(a, src.indexOf(to, a)); };
const fns = new Function(slice(panels, "export function ownCalendar(", "class NinaCalendarCard").replaceAll("export function", "function") +
  "; return { ownCalendar, weekHTML };")();
const openOutside = new Function(slice(ui, "export function openOutside(", "// panelHead:").replace("export function", "function") + "; return openOutside;")();
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

test("in an app's web view, her own week: seven days from today, all-day first, a day with none said", () => {
  const now = new Date(2026, 11, 18, 20, 0); // a Friday
  const html = fns.weekHTML({ from: "2026-12-18", days: 7, events: [
    { date: "2026-12-18", time: "18:00", title: "Invented rehearsal" },
    { date: "2026-12-19", all_day: true, title: "Invented <fair>" },
    { date: "2026-12-24", time: "08:00", title: "Invented breakfast" },
    { date: "2026-12-24", all_day: true, title: "Invented holiday" }] }, esc, now);
  const days = [...html.matchAll(/<h3>([^<]*)<\/h3>/g)].map((m) => m[1]);
  assert.equal(days.length, 7);
  assert.deepEqual(days.slice(0, 2), ["Today", "Tomorrow"]);
  assert.match(html, /<section class="day today" aria-label="Today"><h3>Today<\/h3><div class="ev"><span class="t">18:00<\/span><span class="what">Invented rehearsal/);
  assert.match(html, /<div class="ev allday"><span class="t">All day<\/span><span class="what">Invented &lt;fair&gt;/, "escaped, all day");
  assert.ok(html.indexOf("Invented holiday") < html.indexOf("Invented breakfast"), "a day's all-day event before its timed one");
  assert.equal((html.match(/No events/g) || []).length, 4, "the four days with none");
  assert.match(fns.weekHTML({ error: "No plugin keeps your calendar here." }, esc, now), /class="empty">No plugin keeps your calendar here\./);
});

test("her own week only in an app's web view; CONTROL: a browser keeps Google's embed", () => {
  assert.equal(fns.ownCalendar({ open() {} }), true);
  assert.equal(fns.ownCalendar(undefined), false);
  const card = slice(panels, "class NinaCalendarCard", "class NinaTasksCard");
  assert.match(card, /if \(ownCalendar\(window\.NinaApp\)\) \{[^]*send\("calendar_read", \{\}\)[^]*return;\s*\}/);
  assert.match(card, /plugin:google_calendar_embed/, "the embed stays for a signed-in browser");
});

test("↗ opens outside the app through its bridge; CONTROL: without one, the browser's own link", () => {
  let opened = "", prevented = false;
  const e = { currentTarget: { href: "https://calendar.google.com/" }, preventDefault() { prevented = true; } };
  assert.equal(openOutside(e, { open(u) { opened = u; } }), true);
  assert.equal(opened, "https://calendar.google.com/");
  assert.equal(prevented, true);
  prevented = false;
  assert.equal(openOutside(e, undefined), false);
  assert.equal(prevented, false, "CONTROL: the browser opens its new window");
  assert.match(ui, /h\.querySelector\("a\.open"\)\?\.addEventListener\("click", \(e\) => openOutside\(e, window\.NinaApp\)\)/);
});
