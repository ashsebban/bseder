import test from "node:test";
import assert from "node:assert/strict";
import type { Prisma } from "@prisma/client";
import { RESERVED_GOAL_IDS, apiGoalIdFromDb, apiGoalIdToDb, resolveGoalDbIds } from "../src/features/goals/lib/goal-api-ids";
test("every builtin has stable independent account database ids and a reversible UI alias", () => {
  for (const id of RESERVED_GOAL_IDS) {
    const first = apiGoalIdToDb(id, "user-a");
    assert.equal(first.length, 36);
    assert.equal(first, apiGoalIdToDb(id, "user-a"));
    assert.notEqual(first, apiGoalIdToDb(id, "user-b"));
    assert.equal(apiGoalIdFromDb(first, "user-a"), id);
  }
});
test("followup aliases survive changed due dates and custom ids remain unchanged", () => {
  const id = "__maariv_shema_followup__:2026-06-04";
  assert.equal(apiGoalIdFromDb(apiGoalIdToDb(id, "u"), "u", new Date("2027-01-01")), id);
  assert.equal(apiGoalIdToDb("custom", "u"), "custom");
});
test("only the owner can reuse a legacy unscoped builtin row", async () => {
  const id = "__pack_tefillin__";
  const tx = { goal: { findMany: async ({ where }: { where: { userId: string } }) => where.userId === "legacy-owner" ? [{ id }] : [] } } as unknown as Prisma.TransactionClient;
  assert.equal((await resolveGoalDbIds(tx, "legacy-owner", [id])).get(id), id);
  assert.equal((await resolveGoalDbIds(tx, "other", [id])).get(id), apiGoalIdToDb(id, "other"));
});
