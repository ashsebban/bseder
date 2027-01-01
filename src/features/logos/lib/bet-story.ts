// How BE SEDER comes together.
// BESEDER pops up, one word. A to-do bounces in like a ball. Its first bounce is on the word, between BE and SEDER: BE flies up and turns over, and the
// side comes down out of it and holds it, so now it is a bet. The ball bounces on, lower and lower, until it is in its place. It stops. Nothing moves.
// Tap. Done: it fills up green, with the check of the app.
// Everything is soft: each letter gives a bit under what lands on it, and passes it on to the next.
import { between, EASE, follow, hump, move, part, spring, wobble, type Pose, type Step } from "./story";

const DROPS = 560, HITS = DROPS + 270, THROWS = HITS + 70;
/** When the ball touches SEDER, and when it leaves it again: it squashes while it lies on it, and only then goes up. Lower bounces are quicker, as they
 *  are for a ball. The second time is together with the side, in one thud. After the last one it lies still. */
const LANDS = [THROWS + 360, THROWS + 650, THROWS + 835] as const, LEAVES = [LANDS[0] + 60, LANDS[1] + 45] as const, STILL = LANDS[2] + 110;
const POURED = LANDS[1], POUR = POURED - 235, TAP = STILL + 580, DONE = TAP + 55, CHEER = DONE + 300;
export const BET_MS = DONE + 1000;
/** For every day: it is already a bet, and the to-do lies there, waiting to be done. */
export const BET_AGAIN = TAP - 480;
/** How far BE is from its place when BESEDER is one word. */
const BESIDE = [-62.8, 111.5] as const;
/** The dot in the bet: its middle, half its size, and how far it is above SEDER when it is in the middle. */
const DOT = [60, 100] as const, HALF = 27, ABOVE = 5.5;

/** The ball: how far it is from its place, how tall it is, and how it leans: along the way it goes. What it gets taller, it gets thinner. */
const BALL: Record<"x" | "y" | "high" | "turn", readonly Step[]> = {
  x: [[THROWS, -40], [LANDS[0], -10, "line"], [LEAVES[0], -10], [LANDS[1], -2, "line"], [LEAVES[1], -2], [LANDS[2], 0, "line"]],
  y: [[DROPS, -200], [HITS, 0, "fall"], [HITS + 40, 6, "out"], [THROWS, 3], [THROWS + 180, -32, "fall-up"], [LANDS[0], 0, "fall"], [LEAVES[0], 0], [LEAVES[0] + 115, -13.5, "fall-up"], [LANDS[1], 0, "fall"], [LEAVES[1], 0], [LEAVES[1] + 70, -5, "fall-up"], [LANDS[2], 0, "fall"]],
  high: [[DROPS, 1.1], [HITS, 1.24], [HITS + 40, 0.6, "out"], [THROWS, 0.92], [THROWS + 45, 1.24, "out"], [THROWS + 180, 1], [LANDS[0] - 60, 1.06], [LANDS[0], 1.13], [LANDS[0] + 30, 0.7, "out"], [LEAVES[0], 0.98], [LEAVES[0] + 35, 1.12, "out"], [LEAVES[0] + 115, 1],
    [LANDS[1], 1.05], [LANDS[1] + 24, 0.84, "out"], [LEAVES[1], 0.99], [LEAVES[1] + 28, 1.04, "out"], [LEAVES[1] + 70, 1], [LANDS[2], 1.01], [LANDS[2] + 26, 0.94, "out"], [LANDS[2] + 68, 1.012], [STILL, 1]],
  turn: [[THROWS, 0], [THROWS + 45, 13, "out"], [THROWS + 180, 0], [LANDS[0] - 30, -9], [LANDS[0], 0], [LEAVES[0], 0], [LEAVES[0] + 35, 6, "out"], [LEAVES[0] + 115, 0], [LANDS[1] - 20, -4], [LANDS[1], 0]],
};
/** BE: it is thrown up to just above its place, turning over quickly and then slower, and hangs there until the side has hold of it. */
const BE: Record<"x" | "y" | "turn" | "wide" | "high", readonly Step[]> = {
  x: [[THROWS, BESIDE[0]], [THROWS + 120, BESIDE[0] - 1, "out"], [POUR + 20, 0]],
  y: [[HITS, BESIDE[1]], [THROWS, BESIDE[1] + 5, "out"], [THROWS + 250, -11, "fall-up"], [POURED - 50, -7], [POURED + 30, 2.4, "fall"], [POURED + 110, -0.9], [POURED + 190, 0], [DONE, 0], [DONE + 70, -3, "out"], [DONE + 190, 0.8], [DONE + 280, 0]],
  turn: [[HITS, 0], [THROWS, 11, "out"], [POUR + 20, 365, "fall-up"], [POUR + 130, 357.5], [POURED, 360]],
  wide: [[HITS, 1], [HITS + 45, 1.07, "out"], [THROWS + 50, 0.88, "out"], [THROWS + 200, 1], [POUR - 10, 1.03], [POUR + 90, 1]],
  high: [[HITS, 1], [HITS + 45, 0.88, "out"], [THROWS + 50, 1.18, "out"], [THROWS + 200, 1], [POUR - 10, 0.96], [POUR + 90, 1]],
};
const all = <K extends string>(steps: Record<K, readonly Step[]>, t: number) => Object.fromEntries(Object.entries<readonly Step[]>(steps).map(([what, s]) => [what, follow(t, s, "soft")])) as Record<K, number>;
/** Which way the little pieces fly when it is done. */
export const SPARKS = [-160, -118, -78, -38, 8, 48, 132, 172];
/** The middle of each letter of SEDER, and of BE. */
const SEDER_AT = [38, 70, 102, 134, 164], BE_AT = [38, 69];

export function betAt(t: number): Pose {
  const camera = (near: number, end: number) => follow(t, [[THROWS + 170, near], [POURED, end]], "soft");
  const ball = all(BALL, t), be = all(BE, t), wide = ball.high ** -0.75;
  const held = t < POUR ? 0 : be.y, poured = part(t, POUR, POURED) ** 1.3, splash = EASE.out(part(t, POURED + 15, POURED + 140)), bent = follow(t, [[HITS, 0], [HITS + 45, 1, "out"], [THROWS + 90, -0.3], [THROWS + 190, 0.08], [THROWS + 270, 0]], "soft");

  // What passes through the letters: how much taller one is right now. It starts at `x`, and gets everywhere else a little later, and smaller.
  const passes = (at: number, x: number, much: number, letter: number) => { const far = Math.abs(letter - x); return -much * wobble(t - at - far * 1.15, 36, 85) * Math.exp(-far / 110) * 1.7; };
  const pops = (n: number) => Math.max(0, spring(t - 70 - n * 38, 46, 105)), cheers = (n: number) => 0.13 * hump(EASE.soft(part(t, CHEER + n * 48, CHEER + n * 48 + 260)));
  const letter = (high: number, bottom: number, x: number) => ({ transform: move([x, bottom], { wide: 1 - (high - 1) * 0.25, high }) });
  const sederAt = (x: number, n: number) => pops(n + 2) + cheers(n + 2) + passes(HITS, 21, 0.22, x) + passes(LANDS[0], 48, 0.15, x) + passes(LANDS[1], 57, 0.07, x) + passes(LANDS[2], 60, 0.03, x) + passes(POURED, 125, 0.05, x) + passes(TAP, 60, 0.09, x);
  const beAt = (x: number, n: number) => pops(n) + cheers(n) + passes(HITS, 82, 0.12, x);

  // While the ball lies on a letter it goes down and up with it.
  const on = DOT[0] + ball.x < 55.8 ? 0 : 1, lies = t > THROWS && !(t > DONE) ? 1 - Math.min(1, -ball.y / 5) : 0, ground = 46.5 * (1 - sederAt(SEDER_AT[on]!, on)) * lies;
  // It is pressed, and it is done as it comes back up. That is lighter than having to be done, so it goes up to the middle.
  const finger = EASE.out(part(t, TAP - 190, TAP)), lifted = part(t, DONE, DONE + 100), pressed = follow(t, [[TAP - 70, 0], [TAP, 1, "out"]], "soft");
  const done = t >= DONE, filled = spring(t - DONE, 54, 120), rises = between(ABOVE, 0, spring(t - DONE, 50, 110));
  const drawn = part(t, DONE + 60, DONE + 230), stamp = 1 + 0.26 * wobble(t - DONE - 140, 48, 105), ring = part(t, DONE, DONE + 360);
  return {
    all: { transform: move([100, 100], { wide: 1 - 0.035 * wobble(t - HITS, 40, 80) - 0.035 * wobble(t - DONE, 48, 95) }) },
    camera: { transform: `translate(${camera(51.5, 0)}px, ${camera(-9, 0)}px) scale(${camera(0.7, 1)})` },
    top: { transform: `translateY(${held}px)` },
    // Once it stands on SEDER it stretches, so it never comes off.
    arm: { transform: t < POURED ? `translateY(${held}px)` : move([100, 137.8], { wide: 1, high: 1 - held / 116.8 }) },
    pour: { strokeDashoffset: 1.02 * (1 - poured), strokeWidth: between(49, 118, splash), opacity: poured ? 1 : 0 },
    // The round inside of the corner fills up once the tip has gone by.
    corner: { transform: move([103, 68], { wide: EASE.soft(part(poured, 0.5, 0.82)) }) },
    be: { transform: move([51.7, 67.5], t < POUR ? be : { ...be, y: 0 }) },
    // What makes it one word, until the to-do is through it.
    joint: { opacity: t > 400 && t < THROWS ? 1 : 0, transform: move([21, 179], { y: bent * 3, high: 1 - bent * 0.35, wide: 1 }) },
    seder: { transform: move([179, 179], { turn: -2.5 * bent }) },
    todo: { opacity: t > DROPS && !done ? 1 : 0, transform: move([DOT[0], DOT[1] + HALF], { x: ball.x, y: ball.y + ABOVE + ground, turn: ball.turn, wide: wide * (1 + 0.12 * pressed), high: ball.high * (1 - 0.26 * pressed) }) },
    finger: { opacity: finger * (1 - lifted), transform: `translate(${between(92, 64, finger)}px, ${between(150, 104, finger) + 9 * pressed * (1 - lifted)}px) scale(${between(1.5, 0.85, finger) + lifted * 0.5})` },
    ripple: { opacity: ring && ring < 1 ? 0.8 * (1 - ring) : 0, transform: move(DOT, { y: rises, wide: 1 + EASE.out(ring) * 0.85 }), strokeWidth: 7 * (1 - ring) },
    done: { opacity: done ? 1 : 0, transform: move([DOT[0], DOT[1] + HALF], { y: rises, wide: between(1.12, 1, filled), high: between(0.74, 1, filled) }) },
    // The ring gets thinner as the green fills it up.
    fill: { transform: move(DOT, { wide: between(0.8, 1, spring(t - DONE, 46, 90)) }) },
    check: { opacity: drawn ? 1 : 0, strokeDashoffset: 1.04 * (1 - (drawn < 0.35 ? drawn * 0.9 : 0.315 + 0.685 * EASE.out((drawn - 0.35) / 0.65))), transform: move(DOT, { wide: stamp, turn: (stamp - 1) * 30 }) },
    ...Object.fromEntries(SPARKS.map((way, n) => { const k = part(t, DONE + 50, DONE + 480 + n % 3 * 60), far = 31 + (n % 2 ? 18 : 12) * EASE.out(k), a = way * Math.PI / 180; return [`spark-${n}`, { opacity: k && k < 1 ? 1 : 0, transform: `translate(${DOT[0] + far * Math.cos(a)}px, ${DOT[1] + far * Math.sin(a) + 7 * k * k}px) rotate(${way + k * 50}deg) scale(${1 - EASE.in(k)})` }]; })),
    ...Object.fromEntries(SEDER_AT.map((x, n) => [`seder-${n}`, letter(sederAt(x, n), 179, x)])), ...Object.fromEntries(BE_AT.map((x, n) => [`be-${n}`, letter(beAt(x, n), 67.5, x)])),
  };
}
