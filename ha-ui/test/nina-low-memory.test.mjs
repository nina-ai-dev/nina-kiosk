// node --test ha-ui/test/nina-low-memory.test.mjs — her app says the device runs low (Nina Pocket MainActivity.lowMemory):
// each of her views is told, and whether it is critical
import test from "node:test";
import assert from "node:assert/strict";

const heard = {};
globalThis.window = globalThis.window || {};
globalThis.addEventListener = (name, f) => { heard[name] = f; };
const { hub } = await import("../www/nina/nina-presenter.js");

test("each view is told, with how bad it is; a view with nothing to give up is passed over", () => {
  const got = [];
  hub.cards.add({ lowMemory: (critical) => got.push(critical) });
  hub.cards.add({}); // CONTROL: no lowMemory of its own
  heard["nina-low-memory"]({ detail: "low" });
  heard["nina-low-memory"]({ detail: "critical" });
  assert.deepEqual(got, [false, true]);
});
