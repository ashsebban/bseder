import test from "node:test";
import assert from "node:assert/strict";
import { withTransactionRetry } from "../src/lib/transaction-retry";
test("transient transaction conflicts retry the whole operation", async () => {
  let attempts = 0;
  assert.equal(await withTransactionRetry(async () => { if (++attempts === 1) throw new Error("deadlock"); return "saved"; }), "saved");
  assert.equal(attempts, 2);
});
test("validation failures propagate without retrying", async () => {
  let attempts = 0;
  await assert.rejects(withTransactionRetry(async () => { attempts++; throw new Error("Invalid snapshot"); }), /Invalid snapshot/);
  assert.equal(attempts, 1);
});
test("persistent write conflicts stop after four attempts", async () => {
  let attempts = 0;
  await assert.rejects(withTransactionRetry(async () => { attempts++; throw new Error("write conflict"); }), /write conflict/);
  assert.equal(attempts, 4);
});
