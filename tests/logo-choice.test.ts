import test from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { LOGOS, readLogoChoice } from "../src/features/logos/lib/logo-choice";
import { LOGO_KEY, logoPaintScript } from "../src/features/logos/lib/logo-paint";

test("nobody gets a new logo unless they chose one", () => {
  for (const saved of [null, "", "null", "{}", "not json", '{"logo":"something else"}', '{"logo":3}']) assert.equal(readLogoChoice(saved).logo, null);
});
test("a chosen logo and opening are kept, and an unknown opening plays on the whole screen", () => {
  for (const { id } of LOGOS) assert.deepEqual(readLogoChoice(JSON.stringify({ logo: id, opening: "header" })), { logo: id, opening: "header", colors: "theme" });
  assert.equal(readLogoChoice('{"logo":"rimon","opening":"loud"}').opening, "screen");
  assert.equal(readLogoChoice('{"logo":"rimon","colors":"own"}').colors, "own");
});

// What the script in <head> does to the page before the app starts.
function paint(saved: object | null, pathname = "/planner", lessMotion = false) {
  const attributes: string[] = [];
  runInNewContext(logoPaintScript, {
    JSON, location: { pathname }, localStorage: { getItem: (key: string) => key === LOGO_KEY && saved ? JSON.stringify(saved) : null },
    window: { matchMedia: () => ({ matches: lessMotion }) }, document: { documentElement: { setAttribute: (name: string) => attributes.push(name) } },
  });
  return attributes;
}
test("the page is covered first only when the opening is about to play", () => {
  assert.deepEqual(paint(null), []);
  assert.deepEqual(paint({ logo: null, opening: "screen" }), []);
  assert.deepEqual(paint({ logo: "rimon", opening: "screen" }), ["data-logo-test", "data-logo-cover"]);
  assert.deepEqual(paint({ logo: "rimon", opening: "header" }), ["data-logo-test"]);
  assert.deepEqual(paint({ logo: "rimon", opening: "off" }), ["data-logo-test"]);
  assert.deepEqual(paint({ logo: "rimon", opening: "screen" }, "/goals", true), ["data-logo-test"]);
  // These have no header, so nothing would ever take the cover away.
  for (const path of ["/auth/sign-in", "/about", "/join", "/onboarding", "/chavrusas/join"]) assert.deepEqual(paint({ logo: "rimon", opening: "screen" }, path), ["data-logo-test"]);
});
