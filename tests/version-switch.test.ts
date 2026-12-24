import test from "node:test";
import assert from "node:assert/strict";
import { openUndo } from "../src/features/settings/lib/version-switch";

const at = new Date("2026-12-24T04:00:00Z");
const hours = (n: number) => new Date(at.getTime() + n * 3600_000);
test("a switch can be undone for 24 hours and not after", () => {
  assert.equal(openUndo({ at, from: "male" }, hours(23.99))?.from, "male");
  assert.equal(openUndo({ at, from: "male" }, hours(24)), null);
  assert.equal(openUndo({ at: null, from: null }, at), null);
});
