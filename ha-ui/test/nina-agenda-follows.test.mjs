// The user (2026-12-19): "I removed the task by opening task list from agenda, but agenda did not update. should be in
// regression test case." Her host reads her agenda again after any change (nina-live procs.touched), and her Tasks and
// Calendar cards follow her agenda's lines: whoever changed her calendars or lists, they read again.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { agendaOf, AGENDA_VIEW, followAgenda } from "../www/nina/nina-pages.js";

const view = (lines) => ({ ev: "view", lines });
const tasks = (t) => ({ key: "todo.my_tasks", text: "tasks: " + t });

test("her agenda's lines are the Agenda card's view, in one text that changes with them", () => {
  const ls = [tasks("Water the invented ferns; Call the invented plumber"), { key: "music.now", text: "radio: off" }, { key: "calendar.nina", text: "Tue 15:00 dentist" }];
  assert.equal(agendaOf(ls), "calendar.nina\tTue 15:00 dentist\ntodo.my_tasks\ttasks: Water the invented ferns; Call the invented plumber");
  assert.ok(new RegExp(AGENDA_VIEW).test("todo.my_tasks") && !new RegExp(AGENDA_VIEW).test("timer.nina"));
  assert.notEqual(agendaOf([tasks("Call the invented plumber")]), agendaOf(ls));
});

test("a card following her agenda reads again when her lists change, and only then", () => {
  let told; const on = (f) => { told = f; };
  let reads = 0;
  followAgenda(() => reads++, on);
  told(view([tasks("Water the invented ferns; Call the invented plumber"), { key: "music.now", text: "radio: off" }]));
  assert.equal(reads, 0, "the first view is what the card read itself");
  told(view([tasks("Water the invented ferns; Call the invented plumber"), { key: "music.now", text: "radio: jazz (playing)" }]));
  assert.equal(reads, 0, "CONTROL: another line changed, not her agenda");
  told({ ev: "tasks", items: [] });
  assert.equal(reads, 0, "CONTROL: not a view");
  told(view([tasks("Call the invented plumber")])); // a task removed, by whoever
  assert.equal(reads, 1);
});

test("her Tasks and Calendar cards follow her agenda", () => {
  const src = readFileSync(new URL("../www/nina/nina-panels.js", import.meta.url), "utf8");
  const card = (name) => src.slice(src.indexOf(`class ${name}`), src.indexOf("\nclass ", src.indexOf(`class ${name}`) + 1));
  assert.match(card("NinaTasksCard"), /follows\(\(\) => this\.read\(/);
  assert.match(card("NinaCalendarCard"), /follows\(\(\) => this\.read\(/);
});
