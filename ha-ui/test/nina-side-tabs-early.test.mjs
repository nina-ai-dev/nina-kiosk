// node --test ha-ui/test/nina-side-tabs-early.test.mjs — a tab tapped while her side page still loads (T9, the phone's
// baseline 2026-12-19: "Cannot access 'crumb' before initialization"). Her tabs call go() from the moment they exist;
// go() reads the page's state (crumb, home, cur, the timer, arm), declared further down the same module script. An
// await between the two let a tap run go() first. So: no await in the script from the first tab's click handler to the
// last declaration go() reads. CONTROL: the order the bug had (views.json awaited below the tabs) is caught.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const side = readFileSync(new URL("../www/nina/side.html", import.meta.url), "utf8");
const script = (html) => html.slice(html.indexOf('<script type="module">'), html.indexOf("</script>", html.indexOf('<script type="module">')));

// the awaits between her tabs' click handler and go()'s state; [] when a tab can never run go() too soon
function awaitsBetween(html) {
  const s = script(html);
  const tabs = s.indexOf('b.addEventListener("click", () => go(p.path, true))');
  const state = Math.max(...["let timer, crumb", "let cur = home", "const arm = ", "const crumbBtn = "].map((d) => s.indexOf(d)));
  assert.ok(tabs > 0 && state > 0, "her tabs and go()'s state found");
  return [...s.slice(tabs, state).matchAll(/\bawait\b[^;\n]*/g)].map((m) => m[0]);
}

test("her tabs exist only once go()'s state is declared: no await between them", () => {
  assert.deepEqual(awaitsBetween(side), []);
});

test("CONTROL: views.json awaited below her tabs, as it was, is caught", () => {
  const bad = side.replace('let timer, crumb', 'const late = await fetch("views.json");\n    let timer, crumb');
  assert.equal(awaitsBetween(bad).length, 1);
});
