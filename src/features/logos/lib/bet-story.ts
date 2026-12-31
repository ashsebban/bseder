// How BE SEDER comes together. Every beat is there because of the one before it.
// BESEDER is one word, and it waves. BE tugs once, and then pulls until it snaps off, and jumps on top. It bounces up, and just as it would fall again the side comes down out of
// it and catches it: now it is a bet. A to-do hops in through its open end, and waits. Tap.
// From here there are three moments, and each one gets its time. It is done: nothing moves, and we slowly get closer. It is a rimon: it twitches, shakes
// harder and harder, and a crown shoots out and bumps into BE. And it is somebody: the check bends into a smile, he opens his eyes, looks who is there,
// and sees you. He gives a little hop, and the letters wave once more.
// The letters are soft: each one gives a bit under what lands on it, and passes it on to the next.
import { between, EASE, follow, hump, move, part, spring, wobble, type Pose, type Step } from "./story";

const WAVE = 260, PULL = 760, TUG = PULL + 110, SNAP = PULL + 350, LEAPS = SNAP + 130, TOP = LEAPS + 225, LANDS = TOP + 165, UP = LANDS + 90, POUR = UP + 130, POURED = POUR + 270;
/** When the to-do touches down. Smaller hops are quicker, as they are for a ball. */
const TOUCHES = [0, 300, 530, 680].map(ms => POURED + 150 + ms), STONES = [-98, -40, -16, 0], HEIGHTS = [27, 15.5, 6.5], WAITS = TOUCHES[3]!, DOT = [61.5, 107] as const;
const TAP = WAITS + 440, DONE = TAP + 60, TWITCH = DONE + 900, SHAKE = TWITCH + 380, CROWN = SHAKE + 370, ALIVE = CROWN + 1160, SEES = ALIVE + 820;
export const BET_MS = SEES + 1080, HOPS = SEES + 400;
/** When the check is his face. */
const FACE = ALIVE - 200;
/** How far BE is from its place when BESEDER is one word. */
const BESIDE = [-62.8, 111.5] as const, ON_SEDER = 65;

/** BE up to when it lands on SEDER. Then it squashes, and bounces up a little higher than where it belongs. */
const BE: Record<"x" | "y" | "turn" | "wide" | "high", readonly Step[]> = {
  x: [[PULL, BESIDE[0]], [TUG, BESIDE[0] - 4.5, "out"], [TUG + 90, BESIDE[0] - 0.5], [SNAP, BESIDE[0] - 11, "out"], [SNAP + 50, BESIDE[0] - 13.5, "out"], [LEAPS, BESIDE[0] - 10], [LANDS, 0, "line"]],
  y: [[LEAPS, BESIDE[1]], [TOP, 6, "fall-up"], [LANDS, ON_SEDER, "fall"], [LANDS + 45, ON_SEDER + 7, "out"], [UP, ON_SEDER], [POUR + 110, -5, "fall-up"], [POURED - 30, -4.6], [POURED + 25, 1.6, "fall"], [POURED + 95, -0.6], [POURED + 160, 0]],
  turn: [[PULL, 0], [TUG, -2.5, "out"], [TUG + 90, 0.5], [SNAP, -6, "out"], [SNAP + 60, 4, "out"], [LEAPS, 0], [LEAPS + 90, 10, "out"], [TOP + 40, 2], [LANDS, -3], [LANDS + 45, 0], [UP + 70, 2], [POUR + 30, 0]],
  wide: [[PULL, 1], [SNAP, 1.03, "out"], [SNAP + 75, 1.16, "out"], [LEAPS, 1.05], [LEAPS + 70, 0.9, "out"], [TOP, 1], [LANDS, 0.95], [LANDS + 45, 1.2, "out"], [UP, 1.02], [UP + 70, 0.96], [POUR, 1]],
  high: [[PULL, 1], [SNAP, 0.98, "out"], [SNAP + 75, 0.7, "out"], [LEAPS, 0.96], [LEAPS + 70, 1.18, "out"], [TOP, 1], [LANDS, 1.08], [LANDS + 45, 0.68, "out"], [UP, 1], [UP + 70, 1.08], [POUR, 1]],
};
/** Which way the little drops fly when it is done. */
export const SPARKS = [-168, -132, -92, -50, -14, 24, 158];
/** When his eyes are less open than this, you see his lids. */
const SHUT = 0.16;
/** Where we look from when it becomes a rimon, with him nearly in the middle. */
const CLOSE = { x: 86 - 61.5 * 1.5, y: 102 - 107 * 1.5, scale: 1.5 };
/** The middle of each letter of SEDER, and of BE. */
const SEDER_AT = [38, 70, 102, 134, 164], BE_AT = [38, 69];
const dies = (t: number, lasts: number) => t < 0 ? 0 : Math.exp(-t / lasts);

export function betAt(t: number): Pose {
  const camera = (near: number, end: number, close: number) => follow(t, [[LEAPS, near], [POUR + 60, end], [DONE + 380, end], [CROWN, close], [SEES + 330, close], [SEES + 740, end]], "soft");
  const be = Object.fromEntries(Object.entries(BE).map(([what, steps]) => [what, follow(t, steps, "soft")]));
  // The side holds it up from here. When the crown comes out it is pushed up, and falls back. And again when he hops.
  const held = t < POUR ? 0 : be.y!, bumped = -3.6 * hump(part(t, CROWN + 45, CROWN + 235)) + 1.1 * hump(part(t, CROWN + 235, CROWN + 340)) - 3 * hump(part(t, HOPS + 135, HOPS + 315)) + 0.8 * hump(part(t, HOPS + 315, HOPS + 410));
  const poured = part(t, POUR, POURED) ** 1.35, splash = EASE.out(part(t, POURED + 15, POURED + 150));
  const away = Math.max(0, BESIDE[0] - be.x!), snapped = part(t, SNAP, SNAP + 70);

  // What passes through the letters: how much taller one is right now. It starts at `x`, and gets everywhere else a little later, and smaller.
  const passes = (at: number, x: number, much: number, letter: number, slow = 1.15) => { const far = Math.abs(letter - x); return -much * wobble(t - at - far * slow, 36, 85) * Math.exp(-far / 110) * 1.7; };
  const waves = (at: number, much: number, n: number) => much * hump(EASE.soft(part(t, at + n * 48, at + n * 48 + 260)));
  const letter = (high: number, bottom: number, x: number) => ({ transform: move([x, bottom], { wide: 1 - (high - 1) * 0.25, high }) });
  const sederAt = (x: number, n: number) => 1 + waves(WAVE, 0.17, n + 2) + passes(SNAP, 21, 0.05, x) + passes(LANDS, 51, 0.24, x) + passes(POURED, 125, 0.055, x) + passes(TOUCHES[1]!, 30, 0.1, x) + passes(TOUCHES[2]!, 46, 0.08, x) + passes(TOUCHES[3]!, 61, 0.05, x) + passes(TAP, 61, 0.07, x) + passes(CROWN + 250, 61, 0.09, x) + waves(HOPS + 170, 0.075, n);
  const beAt = (x: number, n: number) => 1 + waves(WAVE, 0.17, n) + 0.13 * wobble(t - SNAP - n * 35, 34, 80) + passes(LANDS + 20, 69, 0.12, x, 1.4) + passes(POURED, 82, 0.03, x, 1.4) + passes(CROWN + 70, 69, 0.05, x, 1.4);

  const n = Math.max(0, TOUCHES.findLastIndex(at => t >= at)), hopping = n < 3, k = hopping ? part(t, TOUCHES[n]!, TOUCHES[n + 1]!) : 0, tall = hopping ? HEIGHTS[n]! / 27 : 0;
  const lands = Math.max(0, ...TOUCHES.slice(1).map((at, i) => { const since = t - at; return (since > -26 && since < 0 ? (since + 26) / 26 : dies(since, 45)) * [1, 0.75, 0.45][i]!; }));
  // It waits, and takes a breath: now? Then it is pressed.
  const breath = hump(part(t, WAITS + 90, WAITS + 390)) * 0.1, pressed = follow(t, [[TAP - 80, 0], [TAP, 1, "out"], [TAP + 60, 1]], "soft"), stretch = hopping ? 0.09 * tall * Math.abs(1 - 2 * k) : 0, size = (1 + breath) * (1 - pressed * 0.2);
  const finger = EASE.out(part(t, TAP - 210, TAP)), lifted = part(t, TAP + 70, TAP + 230), ring = part(t, DONE, DONE + 420), rung = 1 + EASE.out(ring) * 1.15;

  const done = t >= DONE, drawn = part(t, DONE + 70, DONE + 260), pop = done ? between(0.8, 1, spring(t - DONE, 48, 95)) : 1;
  // Something wants to come out. One twitch. Nothing. Then it shakes harder and harder, and gets lower, and there it is.
  const twitch = Math.sin((t - TWITCH) / 14) * hump(part(t, TWITCH, TWITCH + 130)) * 0.75, filling = part(t, SHAKE, CROWN), shake = twitch + (t < CROWN ? Math.sin((t - SHAKE) / 13.5) * EASE.both(filling) : 0);
  const crouch = EASE.in(filling) * (t < CROWN ? 1 : 0) * 0.17, shoots = t < CROWN ? 0 : follow(t, [[CROWN, -0.17], [CROWN + 60, 0.15, "out"], [CROWN + 190, 0], [CROWN + 250, -0.07], [CROWN + 350, 0.02], [CROWN + 430, 0]], "soft");
  const hop = 4 * hump(part(t, CROWN + 20, CROWN + 190)), grows = t < CROWN ? -crouch : shoots;
  // He is a little bigger than the to-do he was. For a moment he is still asleep. Then his eyes open wide, he blinks, and looks to the side. Then he sees you, and smiles.
  const lives = spring(t - ALIVE, 50, 105), wakes = EASE.soft(part(t, FACE - 110, FACE)), size2 = 1 + 0.12 * lives, wide = 0.1 * dies(t - ALIVE, 230) * lives;
  const lid = (at: number) => EASE.soft(part(t, at, at + 60)) * (1 - EASE.soft(part(t, at + 80, at + 190))), open = Math.max(0, lives) * (1 - Math.max(lid(ALIVE + 240), lid(SEES - 20) * 0.9)) + wide;
  const looksAt = (t: number) => follow(t, [[ALIVE + 400, 0], [ALIVE + 510, -1.7, "out"], [SEES - 10, -1.7], [SEES + 110, 0, "out"]], "soft"), look = looksAt(t), glad = spring(t - SEES - 130, 60, 110);
  // The check gives way with a little squash, and that is when the face is there.
  const gives = -0.075 * hump(part(t, FACE - 90, FACE + 110)) + 0.02 * hump(part(t, FACE + 110, FACE + 220));
  // He leans a little to where he looks, and his crown comes after.
  const leans = follow(t, [[ALIVE + 430, 0], [ALIVE + 640, -4.5], [SEES + 20, -4.5], [SEES + 190, 1.2], [SEES + 320, 0]], "soft"), trails = follow(t, [[ALIVE + 430, 0], [ALIVE + 540, 7], [ALIVE + 700, -2], [ALIVE + 820, 0], [SEES + 20, 0], [SEES + 130, -8], [SEES + 280, 3], [SEES + 400, 0], [HOPS + 80, 0], [HOPS + 170, 3], [HOPS + 300, 0]], "soft");
  const wakesUp = 0.09 * wobble(t - ALIVE, 42, 110), jumps = follow(t, [[HOPS, 0], [HOPS + 90, -0.13, "out"], [HOPS + 170, 0.07, "out"], [HOPS + 270, 0.02], [HOPS + 330, -0.09, "out"], [HOPS + 430, 0.025], [HOPS + 500, 0]], "soft"), jump = 3.4 * hump(part(t, HOPS + 110, HOPS + 300));
  // He stands on the E, so he goes along with it.
  const rides = t > DONE ? 46.5 * (sederAt(SEDER_AT[1]!, 1) - 1) : 0;
  // The middle leaf shoots up first, and then the other two open.
  const leaf = (side: -1 | 0 | 1) => {
    const since = t - CROWN - (side ? side < 0 ? 85 : 110 : 0), up = side ? spring(since, 50, 130) : spring(since, 48, 120);
    return { opacity: since >= 0 ? 1 : 0, transform: side ? move([100, 66], { turn: -side * 62 * (1 - up) + trails * 1.2, wide: Math.min(1, 0.35 + up * 0.65), high: Math.min(1.15, 0.2 + up * 0.8) }) : move([100, 66], { turn: wobble(since - 90, 60, 140) * 9 + trails, wide: 0.6 + 0.4 * Math.min(1, up), high: Math.max(0, up) }) };
  };
  const thump = follow(t, [[LANDS, 0], [LANDS + 45, 1, "out"], [UP + 30, -0.3], [POURED - 10, 0], [POURED + 50, 0.12, "out"], [POURED + 150, -0.05], [POURED + 240, 0]], "soft");
  return {
    all: { transform: move([100, 100], { wide: 1 - wobble(t - DONE, 50, 100) * 0.03 + 0.028 * wobble(t - CROWN - 10, 50, 100) }) },
    camera: { transform: `translate(${camera(51.5, 0, CLOSE.x)}px, ${camera(-9, 0, CLOSE.y)}px) scale(${camera(0.7, 1, CLOSE.scale)})` },
    top: { transform: `translateY(${held + bumped}px)` },
    // Once it stands on SEDER it stretches, so it never comes off.
    arm: { transform: t < POURED ? `translateY(${held}px)` : move([100, 137.8], { wide: 1, high: 1 - (held + bumped) / 116.8 }) },
    pour: { strokeDashoffset: 1.02 * (1 - poured), strokeWidth: between(49, 118, splash), opacity: poured ? 1 : 0 },
    // The round inside of the corner fills up once the tip has gone by.
    corner: { transform: move([103, 68], { wide: EASE.soft(part(poured, 0.5, 0.82)) }) },
    be: { transform: move([51.7, 67.5], t < POUR ? be : { ...be, y: 0 }) },
    // What makes it one word. It stretches while BE pulls, and snaps back.
    joint: { opacity: t < SNAP + 70 ? 1 : 0, transform: move([42, 156], { wide: between(1 + away / 41, 0.5, snapped), high: (1 - 0.035 * Math.min(11, away)) * (1 - 0.5 * snapped) }) },
    seder: { transform: move([100, 179], { x: 2.6 * wobble(t - SNAP, 32, 70) - 0.16 * away * (1 - snapped), wide: 1 + 0.04 * thump, high: 1 - 0.05 * thump }) },
    todo: {
      opacity: t > TOUCHES[0]! && t < DONE + 130 ? 1 : 0,
      transform: move(hopping ? [DOT[0], DOT[1] + 20] : DOT, {
        x: hopping ? between(STONES[n]!, STONES[n + 1]!, k) : 0, y: hopping ? 6.5 - 4 * HEIGHTS[n]! * k * (1 - k) : between(6.5, 0, spring(t - WAITS - 70, 55, 110)),
        turn: hopping ? (k - 0.5) * 22 * tall : 0, wide: (1 + lands * 0.18 - stretch) * size, high: (1 - lands * 0.22 + stretch) * size,
      }),
    },
    finger: { opacity: finger * (1 - lifted), transform: `translate(${between(96, 64, finger)}px, ${between(152, 111, finger)}px) scale(${between(1.6, 0.8, finger) + lifted * 0.6})` },
    ripple: { opacity: ring && ring < 1 ? 0.75 * (1 - ring) : 0, transform: move(DOT, { wide: rung }), strokeWidth: 4 * (1 - ring) / rung },
    done: { opacity: done ? 1 : 0, transform: move([DOT[0], DOT[1] + 20], { x: shake * 1.9, y: -hop - jump - rides, turn: shake * 8 + leans, wide: pop * size2 * (1 - (grows + gives + wakesUp + jumps) * 0.75), high: pop * size2 * (1 + grows + gives + wakesUp + jumps) }) },
    ...Object.fromEntries(SPARKS.map((turn, n) => { const k = part(t, DONE + 50, DONE + 440 + n % 3 * 50), far = 19 + 17 * EASE.out(k), a = turn * Math.PI / 180; return [`spark-${n}`, { opacity: k && k < 1 ? 1 : 0, transform: `translate(${DOT[0] + far * Math.cos(a)}px, ${DOT[1] + far * Math.sin(a)}px) scale(${(1 - EASE.in(k)) * (n % 2 ? 0.7 : 1)})` }]; })),
    ...Object.fromEntries(SEDER_AT.map((x, n) => [`seder-${n}`, letter(sederAt(x, n), 179, x)])), ...Object.fromEntries(BE_AT.map((x, n) => [`be-${n}`, letter(beAt(x, n), 67.5, x)])),
    fill: { opacity: t < CROWN + 20 ? 1 : 0, transform: move([16, 25], { wide: EASE.out(part(t, DONE, DONE + 110)) }) },
    check: { opacity: drawn && t < FACE ? 1 : 0, strokeWidth: between(3.5, 4.8, wakes), transform: move([16.2, 26], { y: 6.4 * wakes, turn: 9 * wakes, wide: between(1, 0.62, wakes), high: between(1, 0.38, wakes) }), strokeDashoffset: 1.04 * (1 - (drawn < 0.35 ? drawn * 0.9 : 0.315 + 0.685 * EASE.out((drawn - 0.35) / 0.65))) },
    skin: { opacity: t < CROWN + 20 ? 0 : 1 }, smile: { opacity: t < FACE ? 0 : 1, transform: move([16, 31.6], { wide: 0.74 + 0.26 * glad, high: 0.62 + 0.38 * glad }) },
    lids: { opacity: open < SHUT && t >= FACE ? 1 : 0 }, eyes: { opacity: open < SHUT ? 0 : 1, transform: move([16, 23], { wide: 0.8 + 0.2 * lives + wide * 0.6, high: open }) }, look: { transform: `translateX(${look}px)` },
    "leaf-left": leaf(-1), "leaf-middle": leaf(0), "leaf-right": leaf(1),
  };
}

/** For every day: it is already a bet, with a to-do in it that is waiting to be done, and the pauses are short. Each step is a moment in this one, and which
 *  moment of the whole story that is. */
const AGAIN = ([[0, WAITS + 60], [WAITS + 60, DONE + 380], [130, TWITCH], [130, TWITCH + 130], [70, SHAKE], [SHAKE, CROWN + 460], [110, ALIVE - 290], [ALIVE - 290, ALIVE + 250], [260, SEES - 30], [SEES - 30, BET_MS]] as const)
  .reduce<Step[]>((steps, [takes, to]) => [...steps, [(steps.at(-1)?.[0] ?? 0) + (takes < 300 ? takes : to - takes), to, "line"]], []);
/** It ends when the whole one does, so it starts this far into it. */
export const BET_AGAIN = BET_MS - AGAIN.at(-1)![0];
export const betAgain = (t: number) => betAt(follow(t - BET_AGAIN, AGAIN));

/** What he does in the header, now and then. A blink, a look at what else is up there, and another blink when he comes back to you. */
export const BET_IDLES_MS = 3400;
export function betIdles(t: number): Pose {
  const lid = Math.max(...[120, 420, 2900].map(at => EASE.soft(part(t, at, at + 70)) * (1 - EASE.soft(part(t, at + 100, at + 230)))));
  return { lids: { opacity: 1 - lid < SHUT ? 1 : 0 }, eyes: { opacity: 1 - lid < SHUT ? 0 : 1, transform: move([16, 23], { wide: 1, high: 1 - lid }) }, look: { transform: `translateX(${follow(t, [[1100, 0], [1300, 1.7], [2650, 1.7], [2900, 0]], "soft")}px)` } };
}
