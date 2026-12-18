// node --test ha-ui/test/nina-agenda-coming.test.mjs — her Agenda card is one "what's coming" (choice-cards item A, the
// user: "put timers and routines on the agenda"): her host's coming.nina line, by time; each row its glyph, its words
// and when; a running timer counts down.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pagesOf } from "../www/nina/nina-pages.js";

const src = readFileSync(new URL("../www/nina/nina-domain-card.js", import.meta.url), "utf8");
const from = src.indexOf("export function comingRow(");
const comingRow = new Function(`${src.slice(from, src.indexOf("\n}\n", from) + 2).replace("export ", "")}; return comingRow;`)();

const now = new Date(2027, 2, 8, 9, 0).getTime();
const at = (d, h, m = 0) => new Date(2027, 2, d, h, m).toISOString();
const hm = (iso) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); // this screen's way

test("an event today is its time; tomorrow's says so; an all-day one says the day", () => {
  assert.equal(comingRow({ kind: "event", text: "Invented dentist", at: at(8, 15) }, now).when, hm(at(8, 15)));
  assert.equal(comingRow({ kind: "event", text: "Invented rehearsal", at: at(9, 10) }, now).when, "tomorrow " + hm(at(9, 10)));
  assert.equal(comingRow({ kind: "event", text: "Invented holiday", at: at(8, 0), all_day: true }, now).when, "today");
});

test("a running timer counts down; a task says its due day; one with no date says nothing of when", () => {
  const t = comingRow({ kind: "timer", text: "pasta", at: at(8, 9, 20), live: true }, now);
  assert.deepEqual([t.glyph, t.when, t.live], ["⏱", "20:00", true]);
  assert.equal(comingRow({ kind: "timer", text: "pasta", at: at(8, 9, 20), live: true }, now + 61000).when, "18:59");
  assert.equal(comingRow({ kind: "task", text: "Water the invented ferns", at: at(9, 0) }, now).when, "due tomorrow");
  assert.equal(comingRow({ kind: "task", text: "Call the invented plumber" }, now).when, "");
  assert.equal(comingRow({ kind: "routine", text: "evening lights", at: at(8, 19) }, now).live, false); // CONTROL: no countdown
});

test("her Agenda cards show what's coming, with the old lines for an older host, and one line when nothing is", async () => {
  const pages = await pagesOf({ plugins: [] });
  const agendas = JSON.stringify(pages).match(/"scene":"agenda"[^}]*/g) || [];
  assert.ok(agendas.length >= 1);
  for (const a of agendas) {
    assert.match(a, /"view":"\^coming\\\\\.nina\$"/);
    assert.match(a, /"view_else":"\^\(calendar/);
    assert.match(a, /"empty":"Nothing coming in the next two days\."/);
  }
  assert.match(src, /l\.key === "coming\.nina" && Array\.isArray\(l\.items\)\) return this\.comingOf\(l\)/);
});
