// The person's own Google projects on her setup card (the user, 2026-12-18): with her setup done, both projects by
// name and id, Google's free tier said once, each project's billing and dashboard pages as the signed-in account;
// Google's pricing and data terms linked, no claim of hers. No projects, or signed out: nothing.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../www/nina/nina-cards.js", import.meta.url), "utf8");
const a = src.indexOf("function googleProjects("), b = src.indexOf("function resultActions(", a);
const googleProjects = new Function(`${src.slice(a, b)}; return googleProjects;`)();
const q = "project=nina-voice-ab12&authuser=someone%40example.com";
const gv = {
  signed_in: true, account: "someone@example.com", pricing: "https://ai.google.dev/gemini-api/docs/pricing",
  projects_note: "Nina runs on Google's free tier. For faster answers and higher limits you can add billing to them in Google Cloud.",
  projects: [
    { role: "voice", title: "Nina voice", id: "nina-voice-ab12", billing: `https://console.cloud.google.com/billing/linkedaccount?${q}`, dashboard: `https://console.cloud.google.com/home/dashboard?${q}` },
    { role: "tasks", title: "Nina tasks", id: "nina-tasks-cd34", billing: "https://console.cloud.google.com/billing/linkedaccount?project=nina-tasks-cd34&authuser=someone%40example.com", dashboard: "https://console.cloud.google.com/home/dashboard?project=nina-tasks-cd34&authuser=someone%40example.com" },
  ],
};

test("setup done: both projects, their billing and dashboard pages as the signed-in account", () => {
  const p = googleProjects(gv);
  assert.equal(p.text, "Your projects: Nina voice (nina-voice-ab12) · Nina tasks (nina-tasks-cd34). Nina runs on Google's free tier. For faster answers and higher limits you can add billing to them in Google Cloud.");
  assert.deepEqual(p.links.map((l) => l.title), ["Nina voice: billing", "Nina voice: dashboard", "Nina tasks: billing", "Nina tasks: dashboard"]);
  for (const l of p.links) assert.match(l.url, /^https:\/\/console\.cloud\.google\.com\/.*project=nina-(voice|tasks)-\w+&authuser=someone%40example\.com$/);
  assert.equal(p.pricing, "https://ai.google.dev/gemini-api/docs/pricing");
});

test("no projects, or signed out: nothing shown", () => {
  assert.equal(googleProjects({ signed_in: true, projects: [] }), null);
  assert.equal(googleProjects({ signed_in: true }), null);
  assert.equal(googleProjects({ ...gv, signed_in: false }), null, "CONTROL: signed out, the projects not shown");
});
