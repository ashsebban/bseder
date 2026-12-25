import test from "node:test";
import assert from "node:assert/strict";
import { REVIEWS } from "../src/features/admin/content/reviews";
import { TODO_GROUPS, TODOS } from "../src/features/admin/content/todos";

test("admin to-dos have their own ids, a reason, and safe links", () => {
  assert.equal(new Set(TODOS.map(t => t.id)).size, TODOS.length);
  for (const t of TODOS) {
    assert.match(t.id, /^[a-z0-9-]{1,64}$/);
    assert.ok(t.title && t.why && TODO_GROUPS.includes(t.group), t.id);
    if (t.url) { assert.match(t.url, /^(https:\/\/|\/)/, t.id); assert.ok(t.urlLabel, t.id); }
  }
});
test("review scores are out of 10, newest review first", () => {
  for (const r of REVIEWS) for (const n of [r.overall, ...r.scores.map(s => s.score)]) assert.ok(n >= 0 && n <= 10, r.id);
  assert.deepEqual(REVIEWS.map(r => r.date), REVIEWS.map(r => r.date).sort().reverse());
});
