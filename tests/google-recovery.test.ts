import test from "node:test";
import assert from "node:assert/strict";
import { canRecoverWithGoogle } from "../src/lib/google-recovery";
const email = "example@gmail.com";
const verified = { email, email_verified: true };
test("recovery requires a verified Google-hosted email and explicit exact allowlist", () => {
  assert.equal(canRecoverWithGoogle(email, email, verified), true);
  assert.equal(canRecoverWithGoogle(email, undefined, verified), false);
  assert.equal(canRecoverWithGoogle(email, "other@gmail.com", verified), false);
  assert.equal(canRecoverWithGoogle("other@gmail.com", email, verified), false);
  assert.equal(canRecoverWithGoogle(email, email, { ...verified, email_verified: false }), false);
  assert.equal(canRecoverWithGoogle(email, email, { ...verified, email_verified: "true" }), false);
  assert.equal(canRecoverWithGoogle(email, email, { ...verified, email: "other@gmail.com" }), false);
});
test("third-party addresses require authoritative Workspace domain", () => {
  const e = "example@example.org";
  assert.equal(canRecoverWithGoogle(e,e,{email:e,email_verified:true}),false);
  assert.equal(canRecoverWithGoogle(e,e,{email:e,email_verified:true,hd:"example.org"}),true);
  assert.equal(canRecoverWithGoogle(e,e,{email:e,email_verified:true,hd:"different.org"}),false);
});
