import assert from "node:assert/strict";
import test from "node:test";
import { BET_AGAIN, BET_MS, betAt } from "../src/features/logos/lib/bet-story";

const numbers = (pose: ReturnType<typeof betAt>) => Object.entries(pose).filter(([, { opacity }]) => opacity !== 0)
  .map(([name, look]) => [name, Object.values(look).flatMap(value => String(value).match(/-?\d+(\.\d+)?(e-?\d+)?/g)!.map(Number))] as const);

test("the bet stands still by the time its opening is over, because that is how it stays in the header", () => {
  const later = new Map(numbers(betAt(BET_MS + 5000)));
  for (const [name, values] of numbers(betAt(BET_MS))) values.forEach((value, n) => assert.ok(Math.abs(value - later.get(name)![n]!) < 0.02, `${name}: ${value} is still on its way to ${later.get(name)![n]}`));
});
test("every letter ends up as tall as the others", () => {
  const pose = betAt(BET_MS);
  for (const name of Object.keys(pose).filter(name => /^(be|seder)-\d$/.test(name))) assert.match(pose[name]!.transform!, /scale\((1|1\.000\d*|0\.999\d*), (1|1\.000\d*|0\.999\d*)\)/, name);
});
test("the short opening is short", () => assert.ok(BET_MS - BET_AGAIN < 2000, String(BET_MS - BET_AGAIN)));
