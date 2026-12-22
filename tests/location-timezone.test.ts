import test from "node:test";
import assert from "node:assert/strict";
import { timezoneForCoordinates } from "../src/features/settings/lib/location-timezone";

test("ZIP coordinates choose timezone independently of the browser", () => {
  assert.equal(timezoneForCoordinates(40.75, -73.997), "America/New_York");
  assert.equal(timezoneForCoordinates(34.05, -118.25), "America/Los_Angeles");
});
test("GPS coordinates choose IANA zones across regions", () => {
  assert.equal(timezoneForCoordinates(31.778, 35.235), "Asia/Jerusalem");
  assert.equal(timezoneForCoordinates(35.67, 139.65), "Asia/Tokyo");
});
test("invalid coordinates cannot reach the timezone calculator", () => {
  assert.throws(() => timezoneForCoordinates(NaN, 0));
  assert.throws(() => timezoneForCoordinates(91, 0));
  assert.throws(() => timezoneForCoordinates(0, 181));
});
