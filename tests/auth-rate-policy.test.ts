import test from "node:test";
import assert from "node:assert/strict";
import { AUTH_RATE_POLICIES, rateBucket, rateAllowed } from "../src/lib/auth-rate-policy";

const secret = "test-key";
test("account counters are case-insensitive and separate from endpoint counters", () => {
  const a = rateBucket("login", " Name@Example.com ", 0, secret);
  assert.equal(a.key, rateBucket("login", "name@example.com", 0, secret).key);
  assert.notEqual(a.key, rateBucket("login", null, 0, secret).key);
  assert.notEqual(a.key, rateBucket("login", "other@example.com", 0, secret).key);
  assert.notEqual(a.key, rateBucket("resetSubmit", "name@example.com", 0, secret).key);
  assert.notEqual(a.key, rateBucket("login", "name@example.com", 0, "other-key").key);
  assert.match(a.key, /^[a-f0-9]{64}$/);
});
test("fixed windows expire at their next boundary", () => {
  const w = AUTH_RATE_POLICIES.login.windowMs;
  const a = rateBucket("login", "name@example.com", w - 1, secret);
  assert.equal(a.expiresAt.getTime(), w);
  assert.notEqual(a.key, rateBucket("login", "name@example.com", w, secret).key);
});
test("attempt limits are inclusive and reject invalid counters", () => {
  assert.equal(rateAllowed(8, 8), true);
  assert.equal(rateAllowed(9, 8), false);
  assert.equal(rateAllowed(0, 8), false);
  assert.equal(rateAllowed(NaN, 8), false);
});
