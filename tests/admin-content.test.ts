import test from "node:test";
import assert from "node:assert/strict";
import { TODO_GROUPS, TODOS } from "../src/features/admin/content/todos";

test("admin to-dos have their own ids, a reason, and safe links", () => {
  assert.equal(new Set(TODOS.map(t => t.id)).size, TODOS.length);
  for (const t of TODOS) {
    assert.match(t.id, /^[a-z0-9-]{1,64}$/);
    assert.ok(t.title && t.why && TODO_GROUPS.includes(t.group), t.id);
    if (t.url) { assert.match(t.url, /^(https:\/\/|\/)/, t.id); assert.ok(t.urlLabel, t.id); }
  }
});
