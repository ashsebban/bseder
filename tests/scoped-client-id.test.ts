import test from "node:test";
import assert from "node:assert/strict";
import { validClientId, clientIdentity, indexClientIds } from "../src/lib/scoped-client-id";

test("existing IDs remain stable, and scoped preset IDs can repeat across users", () => {
  const a = { id: "internal-a", clientId: "__pack_tefillin__" };
  const b = { id: "internal-b", clientId: "__pack_tefillin__" };
  assert.equal(clientIdentity({ id: "legacy", clientId: null }), "legacy");
  assert.equal(indexClientIds([a]).get("__pack_tefillin__")?.id, "internal-a");
  assert.equal(indexClientIds([b]).get("__pack_tefillin__")?.id, "internal-b");
  assert.equal(indexClientIds([a]).get("internal-a"), undefined);
});
test("client identifiers reject malformed or oversized strings", () => {
  for (const value of [null, "", " ", "abc ", "a\n", "x".repeat(192)]) assert.equal(validClientId(value), false);
  assert.equal(validClientId("__pack_tefillin__"), true);
  assert.equal(validClientId("x".repeat(191)), true);
});
