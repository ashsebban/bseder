// How Clean it up comes together, moment by moment. Everything a day is made of clicks into place, and three things don't, each for its own
// reason: love never gets the time to try, rest is almost there when shopping cuts the line, and family fits and then pops out again.
// Times are in milliseconds. What is left at the end is the logo.
import { TRIANGLES } from "../content/shapes";

const LOVE = 1, SHOPPING = 2, REST = 3, FAMILY = 4;
/** When each triangle is in its place, in the same order as TRIANGLES. The three loose ones have a time of their own below. */
const LANDS = [930, 0, 1730, 0, 2090, 1010, 290, 370, 520, 595, 670, 810];
const FLIGHT = 250, SHOPPING_FLIGHT = 360, LOVE_COMES = 520, LOVE_GIVES_UP = 1270, BUMP = LANDS[SHOPPING]! - 205, FITS = LANDS[FAMILY]!, POPS_OUT = FITS + 400;
/** The pictures leave in a wave, once around the star. */
const PICTURES_LEAVE = POPS_OUT + 500;
export const CLEAN_UP_MS = PICTURES_LEAVE + 680;
/** The loose ones rest this much of the way back to their place, and the star is this much bigger than it is drawn. */
const NEAR = 0.42, SIZE = 1.13;
/** Shopping is in a hurry, so it goes over everything else. */
export const DRAWN = [...TRIANGLES.keys()].filter(i => i !== SHOPPING).concat(SHOPPING);

const part = (t: number, from: number, to: number) => Math.max(0, Math.min(1, (t - from) / (to - from))), between = (a: number, b: number, k: number) => a + (b - a) * k;
const EASE = { in: (k: number) => k * k, out: (k: number) => 1 - (1 - k) ** 3, both: (k: number) => k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2 };
/** A wobble that dies down: how quick it is, and how long it lasts. */
const wobble = (t: number, quick: number, lasts: number) => t <= 0 ? 0 : Math.exp(-t / lasts) * Math.sin(t / quick);
const hump = (k: number) => Math.sin(k * Math.PI);
type Step = readonly [at: number, value: number, ease?: keyof typeof EASE];
function follow(t: number, steps: readonly Step[]) {
  if (t <= steps[0]![0]) return steps[0]![1];
  for (let n = 1; n < steps.length; n++) {
    const [from, a] = steps[n - 1]!, [to, b, ease = "both"] = steps[n]!;
    if (t <= to) return between(a, b, EASE[ease](part(t, from, to)));
  }
  return steps.at(-1)![1];
}
/** Drifts closer, and then snaps the rest of the way. */
const snap = (k: number) => k < 0.5 ? k * 0.5 : 0.25 + 0.75 * ((k - 0.5) / 0.5) ** 2.6;
/** From where a triangle rests to its place in the star. The ones that are in it have nowhere to go. */
const homeOf = (i: number) => TRIANGLES[i]!.home ?? { x: 0, y: 0, turn: 0 };
/** How far around the star it is, starting at the left. */
const around = TRIANGLES.map(({ x, y }) => ((Math.atan2(y - 100, x - 100) * 180 / Math.PI + 570) % 360) / 360);

/** The whole star: a happy little hop when family fits, and a kick when it pops out. */
export function starAt(t: number) {
  const joy = Math.max(0, wobble(t - FITS, 60, 140)) * 0.06, kick = wobble(t - POPS_OUT, 50, 110) * 4.5;
  return `translate(${100 + kick}px, ${100 - joy * 30}px) rotate(${kick * 0.6}deg) scale(${SIZE * (1 + joy)}) translate(-100px, -100.5px)`;
}

/** One triangle, and how big the picture on it is. */
export function triangleAt(i: number, t: number) {
  const { x: ownX, y: ownY, loose } = TRIANGLES[i]!, home = homeOf(i), near = loose ? NEAR : 0;
  const restX = ownX + home.x * near, restY = ownY + home.y * near, angle = Math.atan2(restY - 100, restX - 100), since = t - LANDS[i]!;
  let x = restX, y = restY, turn = 0, size = 1, squash = 0, shown = 1;
  /** `way`: 0 where it rests, 1 in its place. */
  const put = (way: number) => { const k = NEAR + (1 - NEAR) * way; x = ownX + home.x * k; y = ownY + home.y * k; turn = home.turn * k; };

  if (i === LOVE) { // The only slow one in a rush. It leans toward its place, never gets there, and waits.
    const far = 1 - EASE.out(part(t, LOVE_COMES, LOVE_COMES + 560));
    put(follow(t, [[LOVE_COMES, -0.5], [LOVE_COMES + 500, -0.1, "out"], [LOVE_GIVES_UP - 60, 0.8], [LOVE_GIVES_UP, 0.8], [LOVE_GIVES_UP + 270, -0.24, "out"], [LOVE_GIVES_UP + 620, 0]]));
    x += 42 * far; y -= 16 * far; turn += 22 * far + Math.sin(t / 210) * 2.4 * (1 - part(t, PICTURES_LEAVE - 200, PICTURES_LEAVE + 200));
    shown = +(t > LOVE_COMES);
  } else if (i === REST) { // A hair away when shopping cuts in and sends it spinning.
    const near = 1 - (1 - part(t, BUMP - 430, BUMP)) ** 2, hit = t >= BUMP;
    put(hit ? follow(t, [[BUMP, 0.8], [BUMP + 90, 0.35], [BUMP + 260, -0.7, "out"], [BUMP + 600, 0]]) : 0.8 * near);
    x += 26 * (1 - near) + (hit ? hump(part(t, BUMP, BUMP + 520)) * 8 : 0); y += 40 * (1 - near) + (hit ? hump(part(t, BUMP, BUMP + 460)) * 13 : 0);
    turn += 18 * (1 - near) + (hit ? 360 * EASE.out(part(t, BUMP, BUMP + 720)) : 0) + wobble(t - BUMP - 600, 70, 120) * 6;
    squash = wobble(t - BUMP, 24, 65) * 0.13; shown = +(t > BUMP - 430);
  } else if (i === SHOPPING) { // Straight through, along a curve.
    const k = part(since, -SHOPPING_FLIGHT, 0), curve = (from: number, bend: number, to: number) => (1 - k) ** 2 * from + 2 * k * (1 - k) * bend + k * k * to;
    x = curve(-4, 96, restX); y = curve(163, 153, restY); turn = -14 * (1 - k) - hump(k) * 8 + wobble(since, 40, 90) * 5;
    squash = wobble(since, 24, 65) * 0.15; shown = part(since, -SHOPPING_FLIGHT, 60 - SHOPPING_FLIGHT);
  } else {
    const far = 1 - snap(part(since, -FLIGHT, 0)), spin = i === FAMILY ? -40 : i % 2 ? 24 : -24, out = t - POPS_OUT;
    if (i === FAMILY) put(out < 0 ? 1 : follow(out, [[0, 1], [190, -0.55, "out"], [430, 0]]));
    x += Math.cos(angle) * 36 * far; y += Math.sin(angle) * 36 * far; turn += spin * far;
    size = since < 0 ? follow(since, [[-FLIGHT, 0.4], [130 - FLIGHT, 1.12, "out"], [-50, 1.08], [0, 1]]) : 1;
    squash = wobble(since, 24, 65) * 0.15; shown = part(since, -FLIGHT, 60 - FLIGHT);
    if (i === FAMILY) { // It clicks right in, gets squeezed, and pops out.
      y -= hump(part(out, 0, 290)) * 9; turn += wobble(out - 50, 65, 190) * 22; size *= 1 + hump(part(out, 0, 260)) * 0.12;
      if (out < 0) squash -= part(out, -120, 0) * 0.1;
    }
  }
  // When one clicks in, the ones it touches feel it.
  if (since > 0 && !loose) LANDS.forEach((lands, j) => {
    const felt = t - lands;
    if (j === i || j === LOVE || j === REST || felt <= 0 || felt > 260) return;
    const dx = x - TRIANGLES[j]!.x - homeOf(j).x, dy = y - TRIANGLES[j]!.y - homeOf(j).y, distance = Math.hypot(dx, dy);
    if (distance < 34) { const push = wobble(felt, 24, 60) * 2.8 / distance; x += dx * push; y += dy * push; }
  });
  // The other two feel it when family pops out.
  if (i === LOVE || i === REST) turn += wobble(t - POPS_OUT - 40, 70, 150) * (i === LOVE ? -9 : 9);
  // Its picture pops away, and it hops.
  const leaving = t - PICTURES_LEAVE - around[i]! * 300, hop = hump(part(leaving, 0, 190));
  size *= 1 + hop * 0.12; y -= hop * 2.5;
  return {
    transform: `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${size * (1 + squash)}, ${size * (1 - squash)}) translate(${-ownX}px, ${-ownY}px)`, opacity: shown,
    picture: `scale(${leaving < 0 ? 1 : follow(leaving, [[0, 1], [70, 1.25, "out"], [190, 0, "in"]])})`,
  };
}
