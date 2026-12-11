import test from "node:test";
import assert from "node:assert/strict";
import { isValidEmailInput, isValidPasswordInput, hashResetToken } from "../src/lib/auth-security";

test("rejects malformed emails and non-string credentials", () => {
  assert.equal(isValidEmailInput("person@example.com"), true);
  for (const input of [null, {}, "", "not an email", "a@b"]) assert.equal(isValidEmailInput(input), false);
});
test("requires stronger new passwords and rejects bcrypt truncation", () => {
  assert.equal(isValidPasswordInput("old-pass", false), true);
  assert.equal(isValidPasswordInput("old-pass"), false);
  assert.equal(isValidPasswordInput("twelve-chars"), true);
  assert.equal(isValidPasswordInput("a".repeat(72)), true);
  assert.equal(isValidPasswordInput("a".repeat(73)), false);
  assert.equal(isValidPasswordInput("é".repeat(37)), false);
  assert.equal(isValidPasswordInput({}), false);
});
test("stores reset tokens as deterministic digests rather than plaintext", () => {
  const token = "a".repeat(64);
  assert.match(hashResetToken(token), /^[a-f0-9]{64}$/);
  assert.notEqual(hashResetToken(token), token);
  assert.notEqual(hashResetToken(token), hashResetToken("b".repeat(64)));
});
