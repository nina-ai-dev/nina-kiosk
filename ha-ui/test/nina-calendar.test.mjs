// Her calendar as Google's calendar embed shows one, the same on every screen (the user, 2026-12-18: "use the same
// design"; "same code on Pascal and on the Pixel"): nina-calendar.js's views from her host's days. CONTROLS: an error is
// said, not drawn as an empty calendar; words are escaped; an answer for other days is not drawn.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as gc from "../www/nina/nina-calendar.js";

const now = new Date(2026, 11, 18, 21, 0); // Friday, December 18
const week = { from: "2026-12-13", days: 7, calendar: "Invented Pero", events: [
  { date: "2026-12-14", time: "10:00", end: "10:15", title: "Invented standup" },
  { date: "2026-12-14", time: "13:00", end: "14:00", title: "Invented <lunch>" },
  { date: "2026-12-14", time: "13:30", end: "15:00", title: "Invented overlap", where: "Hall" },
  { date: "2026-12-15", all_day: true, title: "Invented fair" }] };

test("the periods the views show: a week from its Sunday, a month's whole weeks, four weeks of schedule", () => {
  let r = gc.range("week", now);
  assert.equal(gc.key(r.from), "2026-12-13"); assert.equal(r.days, 7);
  r = gc.range("month", now);
  assert.equal(gc.key(r.from), "2026-11-29"); assert.equal(r.days, 35);
  r = gc.range("month", new Date(2026, 1, 10)); // February 2026 starts a Sunday, 28 days
  assert.equal(gc.key(r.from), "2026-02-01"); assert.equal(r.days, 28);
  r = gc.range("schedule", now);
  assert.equal(gc.key(r.from), "2026-12-18"); assert.equal(r.days, 28);
  assert.equal(gc.key(gc.step("month", now, 1)), "2027-01-01");
  assert.equal(gc.period("week", now), "December 2026");
  assert.equal(gc.period("week", new Date(2026, 11, 30)), "Dec 2026 – Jan 2027");
  assert.equal(gc.period("month", now), "December 2026");
});

test("times as the embed writes them", () => {
  assert.equal(gc.span("13:00", "14:00"), "1 – 2pm");
  assert.equal(gc.span("11:00", "11:45"), "11 – 11:45am");
  assert.equal(gc.span("16:30", "17:30"), "4:30 – 5:30pm");
  assert.equal(gc.span("11:30", "13:00"), "11:30am – 1pm");
  assert.equal(gc.span("22:00", "24:00"), "10pm – 12am");
  assert.equal(gc.clock("10:00"), "10am");
});

test("overlapping events side by side; one after them alone", () => {
  const l = gc.lanes([{ time: "13:00", end: "14:00" }, { time: "13:30", end: "15:00" }, { time: "16:00", end: "17:00" }]);
  assert.deepEqual(l.map((x) => [x.col, x.cols]), [[0, 2], [1, 2], [0, 1]]);
});

test("the week: today's circle and red line, blocks placed by the hour, a short one on one line, all day in a strip", () => {
  const h = gc.weekHTML(week, now);
  assert.equal((h.match(/class="gc-dh today"/g) || []).length, 1);
  assert.match(h, /gc-dh today"><div class="gc-dn">FRI<\/div><div class="gc-dd">18</);
  assert.equal((h.match(/class="gc-now"/g) || []).length, 1, "the line now, on today only");
  assert.match(h, new RegExp(`top:${13 * gc.HOUR}px;height:${gc.HOUR - 2}px;left:calc\\(0% \\+ 1px\\);width:calc\\(50% - 6px\\)">` +
    `<span class="gc-tt">Invented &lt;lunch&gt;</span><span class="gc-tm">1 – 2pm</span>`));
  assert.match(h, /<span class="gc-t1">Invented standup, 10am<\/span>/);
  assert.match(h, /class="gc-alls"[^]*Invented fair/);
  assert.match(h, /Invented overlap, Hall/);
});

test("the month: the first of a month named, today's number, more than fit counted", () => {
  const evs = ["08:00", "09:00", "10:00", "11:00"].map((t) => ({ date: "2026-12-16", time: t, end: t, title: "Invented " + t }));
  const h = gc.monthHTML({ from: "2026-11-29", days: 35, events: evs }, now);
  assert.match(h, />Dec 1</); assert.match(h, />Jan 1</);
  assert.match(h, /class="gc-num today">18</);
  assert.match(h, /<div class="gc-more" data-date="2026-12-16">1 more<\/div>/);
  assert.match(h, /repeat\(5, /);
});

test("the schedule: days with events and today, the red line at now, how far it shows", () => {
  const h = gc.scheduleHTML({ from: "2026-12-18", days: 28, events: [
    { date: "2026-12-18", time: "09:00", end: "10:00", title: "Invented earlier" },
    { date: "2026-12-18", time: "22:00", end: "23:00", title: "Invented later" },
    { date: "2026-12-22", all_day: true, title: "Invented fair" }] }, now);
  assert.equal((h.match(/class="gc-sd( today)?"/g) || []).length, 2, "today and the 22nd; empty days left out");
  assert.ok(h.indexOf("Invented earlier") < h.indexOf("gc-snow") && h.indexOf("gc-snow") < h.indexOf("Invented later"));
  assert.match(h, /DEC, FRI/);
  assert.match(h, /Showing events until Jan 14, 2027\./);
});

test("CONTROLS: an error is said in every view; the + form starts at the next hour", () => {
  for (const f of [gc.weekHTML, gc.monthHTML, gc.scheduleHTML]) assert.match(f({ error: "No plugin keeps your calendar here." }, now), /gc-empty">No plugin keeps your calendar here\./);
  assert.match(gc.addHTML(now), /name="start" type="time" value="22:00"[^]*name="end" type="time" value="23:00"/);
  assert.match(gc.addHTML(now), /name="date" type="date" value="2026-12-18"/);
});

test("the card: one code on every screen, the days asked drawn only from their own answer; no Google page framed", () => {
  const panels = readFileSync(new URL("../www/nina/nina-panels.js", import.meta.url), "utf8");
  const card = panels.slice(panels.indexOf("class NinaCalendarCard"), panels.indexOf("class NinaTasksCard"));
  assert.match(card, /e\.from !== this\.q\.from \|\| e\.days !== this\.q\.days\) return/);
  assert.match(card, /send\(add \? "calendar_add" : "calendar_read", \{ \.\.\.this\.q, \.\.\.\(add \|\| \{\}\) \}\)/);
  assert.doesNotMatch(card, /iframe|NinaApp|calendar\/embed/, "no embed and no screen of its own");
});
