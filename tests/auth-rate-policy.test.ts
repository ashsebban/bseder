import test from "node:test";
import assert from "node:assert/strict";
import { AUTH_RATE_POLICIES, rateBucket, rateAllowed, clientIp } from "../src/lib/auth-rate-policy";

const secret = "test-key";
test("account counters are case-insensitive and separate from IP counters", () => {
  const a = rateBucket("login", "account", " Name@Example.com ", 0, secret);
  assert.equal(a.key, rateBucket("login", "account", "name@example.com", 0, secret).key);
  assert.notEqual(a.key, rateBucket("login", "ip", "name@example.com", 0, secret).key);
  assert.notEqual(a.key, rateBucket("login", "account", "other@example.com", 0, secret).key);
  assert.notEqual(a.key, rateBucket("resetSubmit", "account", "name@example.com", 0, secret).key);
  assert.notEqual(a.key, rateBucket("login", "account", "name@example.com", 0, "other-key").key);
  assert.match(a.key, /^[a-f0-9]{64}$/);
});
test("each scope uses its own limit", () => {
  assert.equal(rateBucket("login", "account", "a@b.c", 0, secret).limit, AUTH_RATE_POLICIES.login.perAccount);
  assert.equal(rateBucket("login", "ip", "203.0.113.7", 0, secret).limit, AUTH_RATE_POLICIES.login.perIp);
});
test("there is no app-wide limit that one visitor could use up for everyone", () => {
  for (const policy of Object.values(AUTH_RATE_POLICIES)) assert.equal("global" in policy, false);
});
test("fixed windows expire at their next boundary", () => {
  const w = AUTH_RATE_POLICIES.login.windowMs;
  const a = rateBucket("login", "account", "name@example.com", w - 1, secret);
  assert.equal(a.expiresAt.getTime(), w);
  assert.notEqual(a.key, rateBucket("login", "account", "name@example.com", w, secret).key);
});
test("attempt limits are inclusive and reject invalid counters", () => {
  assert.equal(rateAllowed(8, 8), true);
  assert.equal(rateAllowed(9, 8), false);
  assert.equal(rateAllowed(0, 8), false);
  assert.equal(rateAllowed(NaN, 8), false);
});
test("client IP comes from X-Real-IP, then X-Forwarded-For, and junk is ignored", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  assert.equal(clientIp(h({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "198.51.100.1" })), "203.0.113.7");
  assert.equal(clientIp(h({ "x-forwarded-for": "198.51.100.1, 10.0.0.1" })), "198.51.100.1");
  assert.equal(clientIp(h({ "x-real-ip": "2001:db8::1" })), "2001:db8::1");
  assert.equal(clientIp(h({ "x-real-ip": "not an ip; drop table" })), "unknown");
  assert.equal(clientIp(h({})), "unknown");
  assert.equal(clientIp(undefined), "unknown");
});
