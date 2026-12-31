// A logo in the colors of the theme. Each one keeps its shape and what it means. Only its colors change, and they are worked out from
// the theme's own, so a new theme needs nothing here. tests/logo-colors.test.ts checks every theme, day and night.
import { contrast, fromLch, isWarm, lch, mix } from "../../settings/lib/theme-tokens";
import type { Picture } from "../content/pictures";

/** The theme, as the page paints it, and the header picture behind the logo if it has one. */
export type ThemeColors = { main: string; second: string; text: string; card: string; dark: boolean; picture?: Picture };
export type LogoPalette = Record<`--${string}`, string>;

const GOLD = "#FFC24A", GREEN = "#17B863", FRUIT = "#7DB93F", CROWN = "#74B03C", DONE = "#3DCB66", RED = 0.35;
const between = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
/** How far apart two hues are, in radians. */
const apart = (a: number, b: number) => Math.abs(toward(a, b));
/** How far to turn from one hue to get to another, the short way. */
const toward = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const gray = (color: string) => lch(color)[1] < 0.03;

export function logoPalette({ main, second, text, card, dark, picture }: ThemeColors): LogoPalette {
  // Behind the logo goes the theme's main color. Orange, gold and pale lime turn brown or olive when they are deep enough for white
  // letters, so those themes use their other color, or else the deep color of their words by day and of their cards by night.
  const deepens = (c: string) => { const [light, strength, hue] = lch(c); return light < 0.62 || strength < 0.03 || hue < 0.55 || hue > 2.2; };
  const chosen = [main, second].find(c => deepens(c) && !gray(c)) ?? (gray(main) && gray(second) ? main : dark ? card : text);
  // A hot tile on a cool sky, with nothing hot below it either, takes the color of the sky.
  const [sky, ground] = picture?.map(lch) ?? [], chosenHue = lch(chosen)[2];
  const clashes = !!sky && !!ground && apart(chosenHue, 0.55) < 0.6 && sky[1] > 0.05 && apart(sky[2], chosenHue) > 1.8 && apart(ground[2], chosenHue) > 0.85;
  const [baseLight, baseStrength, baseHue] = clashes ? [0.52, 0.11, sky[2]] : lch(chosen);
  // Brown is chocolate, not olive. Something with no color of its own takes a little of the sky's.
  const brown = !clashes && baseStrength > 0.012 && baseHue > 0.55 && baseHue < 2.2, tinted = !brown && baseStrength < 0.03 && !!sky;
  const own = brown ? Math.max(baseStrength, 0.07) : tinted ? 0.035 : baseStrength, hue = brown ? Math.min(baseHue, 0.95) : tinted ? sky[2] : baseHue;
  const plain = tinted || own < 0.03, strength = plain ? own : between(own * 1.05, 0.07, 0.2);
  const shade = (light: number, most = 0.2, turn = 0) => fromLch([light, plain ? own : Math.min(most, Math.max(strength, most > 0.1 ? 0.1 : 0)), hue + turn]);
  // The tile goes from the sky to the ground, as the picture does: at the top it leans toward one, and at the bottom toward the other. The
  // more color they have, the more it leans, and never into green or brown. When the two are far apart, such as a blue sky over pink clouds,
  // that is what the picture is about, so the tile goes all the way.
  const two = sky && ground && Math.min(sky[1], ground[1]) > 0.03 && Math.min(sky[0], ground[0]) > 0.85 && [sky, ground].every(c => apart(c[2], 4.9) < 1.4) ? between((apart(sky[2], ground[2]) - 0.8) / 0.5, 0, 1) : 0;
  const lean = (part?: readonly [number, number, number]) => part && !plain && !brown && apart(part[2], 4.7) < 1.7 && apart(part[2], hue) < 1.7
    ? between(toward(hue, part[2]) * (1 + two), -0.75, 0.75) * between((part[1] - 0.02) / 0.04 + two, 0, 1) : 0;
  // A soft, pale picture gets a softer tile, as light as white letters allow. On a dark one the tile is brighter, so it doesn't sink in.
  const soft = sky && ground ? between((Math.min(sky[0], ground[0]) - 0.7) / 0.17, 0, 1) : 0, deep = sky && ground ? between((0.5 - Math.min(sky[0], ground[0])) / 0.15, 0, 1) : 0;
  let top = dark ? 0.4 + deep * 0.07 : Math.max(between(baseLight + 0.04, plain ? 0.3 : 0.46, 0.585), (plain ? 0.36 : 0.5) + soft * (plain ? 0.12 : 0.17) + two * 0.02);
  const stone = (light: number) => fromLch([light, 0.02, 1.4]), most = 0.2 - (dark ? 0 : soft * 0.05 + two * 0.02);
  const high = () => shade(top, most, lean(sky));
  while (contrast(stone(0.925 + two * 0.04), high()) < 3.1 - two * 0.45) top -= 0.01;
  const low = (by: number) => shade(top - by, most, lean(ground)), tile = [high(), low(dark ? 0.17 : 0.15 - soft * 0.05 - two * 0.09)] as const;

  // The light in the bet, the sun and the last check are the highlight: the theme's own if it stands out here, and gold if not.
  const stands = (c: string) => !gray(c) && apart(lch(c)[2], hue) > (plain ? 0 : 0.55);
  const highlight = [second, main].find(stands) ?? GOLD, [, glow, glowHue] = lch(highlight), lively = between(glow * 1.1, isWarm(highlight) ? 0.145 : 0.11, 0.17);
  const bright = (light: number, turn = 0) => fromLch([light, lively, glowHue + turn]);
  // The same on something pale, such as a white tile or the stone of the luchos, where it has to be deeper to be seen.
  const inked = (c: string) => { const [l, s, h] = lch(c); return fromLch([Math.min(l, isWarm(c) ? 0.72 : 0.58), Math.max(s, 0.13), isWarm(c) ? Math.min(h, 1.15) : h]); };
  // A theme without a second color gets a green check, for done. Not a red one: red and green together are somebody else's holiday.
  const mark = [second, main].find(stands), last = mark ? inked(mark) : !plain && apart(hue, RED) < 1.15 ? inked(GOLD) : GREEN, [lastLight, lastStrength, lastHue] = lch(last);

  // A sky goes from the highlight to the main color. From gold to blue it goes by way of pink, as skies do. Anything else is mixed,
  // because going around the color wheel would make it a rainbow.
  const dusk = isWarm(highlight) && !plain && (hue < 0.9 || apart(hue, 2.4) > 1), turn = -(((glowHue - hue) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const glowing = [[0.88, 0], [0.77, 0.3], [0.65, 0.62], [0.5, 0.9]].map(([level, part]) => {
    const light = dark ? level! : level! * 0.75 + 0.23;
    if (dusk) return fromLch([light, 0.15, glowHue + turn * part!]);
    const [, strength, mixed] = lch(mix(bright(0.8), shade(0.5), part!)); return fromLch([light, strength, mixed]);
  });

  // Done is green, like the rimon it also is. On a tile it would get lost on, it is the light instead, with a dark check.
  const green = contrast(DONE, tile[0]) >= 1.9 && apart(lch(DONE)[2], hue) > (plain ? 0 : 0.55);

  // The rimon stays green, like one that isn't ripe yet. Behind it goes whichever theme color is far enough from green.
  const behind = [second, main].find(c => !gray(c) && apart(lch(c)[2], lch(FRUIT)[2]) > 0.8) ?? GOLD, [, behindStrength, behindHue] = lch(behind);
  const rich = between(behindStrength, isWarm(behind) ? 0.135 : dark ? 0.115 : 0.08, 0.15);
  const rimon = (dark && !isWarm(behind) ? [0.5, 0.34] : [0.9, 0.81]).map(light => fromLch([light, rich, behindHue]));

  return {
    "--tile-1": tile[0], "--tile-2": tile[1], "--shade": shade(0.2, 0.08), "--picture": shade(0.33, 0.13),
    "--card-1": shade(0.995, 0.004), "--card-2": shade(0.955 + two * 0.02, 0.018), "--gap-1": shade(0.88, 0.055), "--gap-2": shade(0.83, 0.07), "--side-1": shade(0.86, 0.07), "--side-2": shade(0.75, 0.095),
    "--mark": green ? DONE : bright(0.85), "--mark-tick": green ? "#FFFFFF" : shade(0.24, 0.09), "--skin-1": "#A5D45A", "--skin-2": FRUIT, "--crown": "#6BB03A", "--light-1": bright(0.88 + two * 0.03), "--light-2": bright(0.81 + two * 0.05),
    "--white-tile-1": dark ? tile[0] : shade(0.985, 0.01), "--white-tile-2": dark ? tile[1] : shade(0.915, 0.035),
    "--check-1": dark ? shade(0.995, 0.004) : shade(0.38, 0.12), "--check-2": dark ? shade(0.9, 0.035) : shade(0.24, 0.09),
    "--last-1": dark ? bright(0.87) : fromLch([lastLight + 0.05, lastStrength, lastHue]), "--last-2": dark ? bright(0.77) : fromLch([lastLight - 0.05, lastStrength, lastHue]),
    "--tri-0-1": shade(0.85, 0.1), "--tri-0-2": shade(0.75, 0.13), "--tri-1-1": bright(0.8, -0.35), "--tri-1-2": bright(0.71, -0.4), "--tri-2-1": shade(0.88, 0.11, 0.7), "--tri-2-2": shade(0.79, 0.13, 0.7), "--tri-3-1": bright(0.9), "--tri-3-2": bright(0.82), "--tri-4-1": "#FFFFFF", "--tri-4-2": shade(0.89, 0.04),
    "--night-1": dark ? shade(0.29 + deep * 0.05, 0.1) : high(), "--night-2": dark ? shade(0.16, 0.07) : low(0.17 - two * 0.09), "--sky-1": glowing[0]!, "--sky-2": glowing[1]!, "--sky-3": glowing[2]!, "--sky-4": glowing[3]!,
    "--far-1": shade(0.47, 0.15), "--far-2": shade(0.4, 0.14), "--mid-1": shade(0.38, 0.13), "--mid-2": shade(0.31, 0.12), "--near-1": shade(0.29, 0.1), "--near-2": shade(0.21, 0.09),
    "--stone-1": fromLch([0.99, 0.01, glowHue]), "--stone-2": fromLch([0.925 + two * 0.04, 0.03, glowHue]), "--stone-3": fromLch([0.8, 0.065, glowHue]), "--line-1": fromLch([0.76, 0.07, glowHue]),
    "--tick-1": fromLch([lastLight + 0.05, lastStrength, lastHue]), "--tick-2": fromLch([lastLight - 0.04, lastStrength, lastHue]),
    "--rimon-1": rimon[0]!, "--rimon-2": rimon[1]!, "--edge": dark ? "#FFFFFF55" : "#FFFFFF33",
  };
}
/** What has to be told apart in each logo, for the test: what it is, the color, what it sits on, and how much contrast it needs. Most have
 *  more. Only the softest pictures go down to this, and these are big shapes, not words to read. */
export const logoChecks = (p: LogoPalette): [string, string, string, number][] => [
  ["BE SEDER on its tile", p["--card-2"]!, p["--tile-1"]!, 2.6], ["the side on its tile", p["--side-2"]!, p["--tile-1"]!, 1.3], ["the light on its tile", p["--light-2"]!, p["--tile-1"]!, 1.8], ["the crowned check on its tile", p["--mark"]!, p["--tile-1"]!, 1.8], ["the check on that", p["--mark-tick"]!, p["--mark"]!, 1.9],
  ["the checks on their tile", p["--check-1"]!, p["--white-tile-2"]!, 5], ["the last check on its tile", p["--last-1"]!, p["--white-tile-1"]!, 1.9],
  ["the white triangles on their tile", p["--tri-4-2"]!, p["--tile-1"]!, 2.1], ["the bet of the sunset on its tile", p["--sky-3"]!, p["--night-2"]!, 1.7],
  ["the luchos on their tile", p["--stone-2"]!, p["--tile-1"]!, 2.6], ["the tick on the stone", p["--tick-1"]!, p["--stone-1"]!, 1.9],
  ["the rimon on its tile", FRUIT, p["--rimon-1"]!, 1.25],
  ["the crown of the rimon on its tile", CROWN, p["--rimon-2"]!, 1.25],
];
