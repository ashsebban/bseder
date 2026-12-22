import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { loadServerSyncedRecordIds, rememberServerSyncedRecords } from "../src/lib/server-synced-records";
function browser(t: TestContext) {
  const values = new Map<string, string>();
  const original = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", { configurable: true, value: { localStorage: { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value) } } });
  t.after(() => { if (original) Object.defineProperty(globalThis, "window", original); else Reflect.deleteProperty(globalThis, "window"); });
  return values;
}
test("acknowledged ids remain known after empty server snapshots", (t) => {
  browser(t);
  rememberServerSyncedRecords("u", "goals", [{ id: "g" }]);
  rememberServerSyncedRecords("u", "goals", []);
  assert.deepEqual([...loadServerSyncedRecordIds("u", "goals")], ["g"]);
});
test("acknowledgements are isolated by account and resource", (t) => {
  browser(t);
  rememberServerSyncedRecords("u", "goals", [{ id: "g" }]);
  rememberServerSyncedRecords("u", "assignments", [{ id: "a" }]);
  assert.deepEqual([...loadServerSyncedRecordIds("u", "goals")], ["g"]);
  assert.deepEqual([...loadServerSyncedRecordIds("u", "assignments")], ["a"]);
  assert.equal(loadServerSyncedRecordIds("other", "goals").size, 0);
});
test("malformed browser metadata cannot block subsequent acknowledgements", (t) => {
  const storage = browser(t);
  storage.set("beseder.server-synced-records.v1::u", "invalid");
  assert.equal(loadServerSyncedRecordIds("u", "goals").size, 0);
  rememberServerSyncedRecords("u", "goals", [{ id: "g" }]);
  assert.deepEqual([...loadServerSyncedRecordIds("u", "goals")], ["g"]);
});
