import test from "node:test";
import assert from "node:assert/strict";
import { readNote, savedNotes, writeNote } from "../src/features/calendar/lib/day-notes";

test("each day keeps its own note, and the list shows the newest first", () => {
  const map = new Map<string, string>([["something-else", "x"]]);
  const store = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k), key: (i: number) => [...map.keys()][i] ?? null, get length() { return map.size; } };
  writeNote("2026-12-28", "\n  Call the caterer\nand the shul", store);
  writeNote("2026-12-29", "Milk", store);
  assert.deepEqual(savedNotes(store), [{ date: "2026-12-29", firstLine: "Milk" }, { date: "2026-12-28", firstLine: "Call the caterer" }]);
  writeNote("2026-12-29", "", store);
  assert.equal(readNote("2026-12-29", store), "");
  assert.equal(savedNotes(store).length, 1);
});
