// The person's own Google projects on her setup card (the user, 2026-12-18): with her setup done, both projects by
// name and id, that she runs on Google's free tier, and each project's dashboard as the signed-in account; no
// billing, no pricing. No projects, or signed out: nothing.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../www/nina/nina-cards.js", import.meta.url), "utf8");
const a = src.indexOf("function googleProjects("), b = src.indexOf("function resultActions(", a);
const googleProjects = new Function(`${src.slice(a, b)}; return googleProjects;`)();
const dash = (id) => `https://console.cloud.google.com/home/dashboard?project=${id}&authuser=someone%40example.com`;
const gv = {
  signed_in: true, account: "someone@example.com", projects_note: "Nina runs on Google's free tier.",
  projects: [
    { role: "voice", title: "Nina voice", id: "nina-voice-ab12", dashboard: dash("nina-voice-ab12") },
    { role: "tasks", title: "Nina tasks", id: "nina-tasks-cd34", dashboard: dash("nina-tasks-cd34") },
  ],
};

test("setup done: both projects, their dashboards as the signed-in account, no billing", () => {
  const p = googleProjects(gv);
  assert.equal(p.text, "Your projects: Nina voice (nina-voice-ab12) · Nina tasks (nina-tasks-cd34). Nina runs on Google's free tier.");
  assert.deepEqual(p.links, [{ title: "Nina voice dashboard", url: dash("nina-voice-ab12") }, { title: "Nina tasks dashboard", url: dash("nina-tasks-cd34") }]);
  assert.doesNotMatch(JSON.stringify(p), /billing|pricing/i);
});

test("no projects, or signed out: nothing shown", () => {
  assert.equal(googleProjects({ signed_in: true, projects: [] }), null);
  assert.equal(googleProjects({ signed_in: true }), null);
  assert.equal(googleProjects({ ...gv, signed_in: false }), null, "CONTROL: signed out, the projects not shown");
});
