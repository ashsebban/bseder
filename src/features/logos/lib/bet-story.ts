// How BE SEDER comes together. The name in one line. BE warms up, and jumps on top. The side pours out of it, around the corner and down, and now
// it is a bet. A to-do hops in through its open end, and waits. Tap. It is done. And then it grows a crown, because it is also a rimon.
import { between, EASE, follow, hump, move, part, spring, wobble, type Pose, type Step } from "./story";

const JUMP = 300, JUMPING = 1150, POUR = 1370, HOPS = 1790, HOP = 250, WAITS = HOPS + 3 * HOP + 60, TAP = WAITS + 500, DONE = TAP + 110, CROWN = DONE + 330;
export const BET_MS = CROWN + 820;
/** From here on it is a bet with a to-do in it that is waiting to be done. Enough for every day. */
export const BET_WAITS = WAITS + 60;

/** BE: a little hop, then down, and the big one. */
const LEAP: Record<"x" | "y" | "turn" | "wide" | "high", readonly Step[]> = {
  x: [[0.45, -64.4], [0.6, -19.3, "out"], [0.72, 0, "in"]],
  y: [[0.08, 111.5], [0.17, 97, "out"], [0.25, 111.5, "in"], [0.45, 111.5], [0.6, 10, "out"], [0.72, 63, "in"], [0.78, 71, "out"], [0.92, -6, "out"], [1, 0]],
  turn: [[0.08, 0], [0.17, -6, "out"], [0.25, 0, "in"], [0.31, 0], [0.36, 3, "out"], [0.45, 5], [0.6, -9, "out"], [0.72, 0, "in"]],
  wide: [[0, 1], [0.08, 1.1, "out"], [0.17, 0.97, "out"], [0.25, 1, "in"], [0.31, 1.08, "out"], [0.36, 1.12, "out"], [0.45, 1.18], [0.6, 0.94, "out"], [0.72, 1, "in"], [0.78, 1.18, "out"], [0.92, 0.97, "out"], [1, 1]],
  high: [[0, 1], [0.08, 0.8, "out"], [0.17, 1.05, "out"], [0.25, 1, "in"], [0.31, 0.86, "out"], [0.36, 0.72, "out"], [0.45, 0.56], [0.6, 1.12, "out"], [0.72, 1.04, "in"], [0.78, 0.64, "out"], [0.92, 1.04, "out"], [1, 1]],
};
/** The to-do hops along the top of SEDER, and every hop is smaller. */
const STONES = [-98, -56, -22, 0], HEIGHTS = [27, 17, 7], DOT = [61.5, 107] as const;

export function betAt(t: number): Pose {
  const j = (t - JUMP) / JUMPING, camera = (near: number, mid: number, end: number) => follow(j, [[0.5, near], [0.74, mid], [0.8, mid], [0.97, end]], "soft");
  const be = Object.fromEntries(Object.entries(LEAP).map(([what, steps]) => [what, follow(j, steps, "soft")]));
  const poured = EASE.soft(part(t, POUR, POUR + 320));

  const hops = (t - HOPS) / HOP, hopping = hops < 3, n = Math.min(2, Math.max(0, Math.floor(hops))), k = part(hops, n, n + 1);
  const lands = Math.max(0, ...[1, 2, 3].map(h => { const since = t - HOPS - HOP * h; return since > -28 && since < 150 ? since < 0 ? (since + 28) / 28 : Math.exp(-since / 45) : 0; }));
  // It waits, and once it takes a breath. Then it is pressed.
  const breath = hump(part(t, WAITS + 60, WAITS + 330)) * 0.1, pressed = follow(t, [[TAP - 70, 0], [TAP, 1, "out"], [TAP + 50, 1], [TAP + 130, 0]], "soft"), stretch = hopping ? 0.06 * hump(k) : 0, size = (1 + breath) * (1 - pressed * 0.17);
  const finger = EASE.out(part(t, TAP - 190, TAP)), lifted = part(t, TAP + 70, TAP + 230), ring = part(t, TAP + 20, TAP + 420), rung = 1 + EASE.out(ring) * 1.3;

  const done = t >= DONE, drawn = part(t, DONE + 90, DONE + 290), pop = 1 + wobble(t - DONE, 46, 120) * 0.2, grows = wobble(t - CROWN - 60, 46, 120) * 0.09 - hump(part(t, CROWN - 90, CROWN + 10)) * 0.07;
  // The middle leaf pushes up first, and then the other two open.
  const leaf = (side: -1 | 0 | 1) => {
    const since = t - CROWN - (side ? side < 0 ? 130 : 165 : 0), up = side ? spring(since, 58, 135) : spring(since, 62, 120);
    return { opacity: since >= 0 ? 1 : 0, transform: side ? move([100, 66], { turn: -side * 62 * (1 - up), wide: Math.min(1, 0.35 + up * 0.65), high: Math.min(1.15, 0.2 + up * 0.8) }) : move([100, 66], { turn: wobble(since - 90, 60, 140) * 9, wide: 0.6 + 0.4 * Math.min(1, up), high: Math.max(0, up) }) };
  };
  return {
    all: { transform: move([100, 100], { wide: 1 - wobble(t - DONE, 50, 100) * 0.035 }) },
    camera: { transform: `translate(${camera(52.5, 0, 0)}px, ${camera(-6.9, -31, 0)}px) scale(${camera(0.7, 1, 1)})` },
    pour: { strokeDashoffset: 1.02 * (1 - poured), strokeWidth: between(48, 112, part(poured, 0.36, 0.56)) },
    be: { transform: move([51.7, 67.5], be) },
    seder: { transform: move([100, 179], { wide: follow(j, [[0.72, 1], [0.78, 1.055, "out"], [0.88, 0.98], [1, 1]], "soft"), high: follow(j, [[0.72, 1], [0.78, 0.82, "out"], [0.88, 1.05], [1, 1]], "soft") }) },
    todo: {
      opacity: t > HOPS && t < DONE + 140 ? 1 : 0,
      transform: move(hopping ? [DOT[0], DOT[1] + 20] : DOT, {
        x: hops < 0 ? STONES[0] : hopping ? between(STONES[n]!, STONES[n + 1]!, k) : 0, y: hopping ? 6.5 - (hops < 0 ? 0 : 4 * HEIGHTS[n]! * k * (1 - k)) : between(6.5, 0, spring(t - HOPS - 3 * HOP - 90, 55, 110)),
        turn: hopping && hops > 0 ? (k - 0.5) * 16 : 0, wide: (1 + lands * 0.17 - stretch) * size, high: (1 - lands * 0.2 + stretch) * size,
      }),
    },
    finger: { opacity: finger * (1 - lifted), transform: `translate(${between(92, 64, finger)}px, ${between(146, 111, finger)}px) scale(${between(1.6, 0.8, finger) + lifted * 0.6})` },
    ripple: { opacity: ring && ring < 1 ? 0.7 * (1 - ring) : 0, transform: move(DOT, { wide: rung }), strokeWidth: 3.5 * (1 - ring) / rung },
    done: { opacity: done ? 1 : 0, transform: move([DOT[0], DOT[1] + 20], { wide: pop * (1 - grows * 0.6), high: pop * (1 + grows) }) },
    fill: { transform: move([16, 25], { wide: EASE.out(part(t, DONE, DONE + 130)) }) },
    check: { opacity: drawn ? 1 : 0, strokeDashoffset: 1.04 * (1 - (drawn < 0.35 ? drawn * 0.9 : 0.315 + 0.685 * EASE.out((drawn - 0.35) / 0.65))) },
    "leaf-left": leaf(-1), "leaf-middle": leaf(0), "leaf-right": leaf(1),
  };
}
