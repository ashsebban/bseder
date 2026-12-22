import test from "node:test";
import assert from "node:assert/strict";
import { isValidPasswordVersionProof, loginStillValid, passwordVersionProof } from "../src/lib/password-version";

const secret = "test-key";
test("a login stays valid only while the password version matches", () => {
  assert.equal(loginStillValid({ deletedAt: null, passwordVersion: 2 }, 2), true);
  assert.equal(loginStillValid({ deletedAt: null, passwordVersion: 3 }, 2), false);
});
test("logins issued before versions existed count as version 0, so nobody is signed out on deploy", () => {
  assert.equal(loginStillValid({ deletedAt: null, passwordVersion: 0 }, undefined), true);
  assert.equal(loginStillValid({ deletedAt: null, passwordVersion: 1 }, undefined), false);
});
test("deleted or missing accounts are signed out", () => {
  assert.equal(loginStillValid({ deletedAt: new Date(), passwordVersion: 0 }, 0), false);
  assert.equal(loginStillValid(null, 0), false);
});
test("the keep-me-signed-in proof is tied to the account, the version and the server secret", () => {
  const proof = passwordVersionProof("user-1", 4, secret);
  assert.equal(isValidPasswordVersionProof(proof, "user-1", 4, secret), true);
  assert.equal(isValidPasswordVersionProof(proof, "user-2", 4, secret), false);
  assert.equal(isValidPasswordVersionProof(proof, "user-1", 5, secret), false);
  assert.equal(isValidPasswordVersionProof(proof, "user-1", 4, "other-key"), false);
  assert.equal(isValidPasswordVersionProof("not-a-proof", "user-1", 4, secret), false);
  assert.equal(isValidPasswordVersionProof(undefined, "user-1", 4, secret), false);
  assert.equal(passwordVersionProof("user-1", 4, ""), null);
});
