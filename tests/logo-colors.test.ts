import test from "node:test";
import assert from "node:assert/strict";
import { catalogThemes } from "../src/features/settings/content/themes";
import { designOf } from "../src/features/settings/lib/design";
import { contrast, lch } from "../src/features/settings/lib/theme-tokens";
import { PICTURES } from "../src/features/logos/content/pictures";
import { logoChecks, logoPalette, type LogoPalette } from "../src/features/logos/lib/logo-colors";

const hex = (value = "") => "#" + value.split(" ").map(n => Number(n).toString(16).padStart(2, "0")).join("").toUpperCase();
const all: [string, LogoPalette][] = catalogThemes.flatMap(theme => [false, true].map((dark): [string, LogoPalette] => {
  const { values } = designOf(theme, dark), color = (name: string) => hex(values[`--color-${name}`]);
  return [`${theme.name}, ${dark ? "night" : "day"}`, logoPalette({ main: color("brand"), second: color("info-solid"), text: color("text"), card: color("surface"), dark, picture: PICTURES[theme.name.toLowerCase()]?.[dark ? "dark" : "light"] })];
}));

test("every logo can be made out in the colors of every theme", () => {
  assert.ok(all.length > 60);
  const lost = all.flatMap(([theme, palette]) => logoChecks(palette).filter(([, color, on, least]) => contrast(color, on) < least).map(([what, color, on, least]) => `${theme}: ${what}, ${contrast(color, on).toFixed(2)} of ${least}`));
  assert.deepEqual(lost, []);
});
test("every color is a real one", () => {
  for (const [theme, palette] of all) for (const [name, color] of Object.entries(palette)) assert.match(color, /^#[0-9A-F]{6}([0-9A-F]{2})?$/, `${theme} ${name}`);
});
test("a red logo never gets the plain green check: together they are another holiday", () => {
  for (const [theme, palette] of all) {
    const [, strength, hue] = lch(palette["--tile-1"]!), red = strength > 0.06 && Math.abs(hue) < 0.8;
    if (red) assert.notEqual(palette["--tick-1"], all.find(([name]) => name === "Default Blue, day")![1]["--tick-1"], theme);
  }
});
