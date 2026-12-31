// A story is a function of time: where every part of a logo is at that moment. It is for what a stylesheet can't say, such as twelve triangles
// that bump into each other. All of it is worked out ahead of time, and then the browser plays it by itself.
export type Pose = Record<string, { transform?: string; opacity?: number; strokeDashoffset?: number; strokeWidth?: number }>;

const FRAME = 1000 / 60;
/** Plays a story on everything in `root` that has a `data-part`, starting `from` that many milliseconds in. Returns how to stop it. */
export function playStory(root: Element, at: (t: number) => Pose, ms: number, from = 0) {
  const poses = Array.from({ length: Math.ceil(ms / FRAME) + 1 }, (_, n) => { const t = Math.min(n * FRAME, ms); return { offset: t / ms, pose: at(t) }; });
  const started = [...root.querySelectorAll<SVGElement>("[data-part]")].map(element => {
    const frames = poses.map(({ offset, pose }) => ({ ...pose[element.dataset.part!], offset })), same = (a: object, b?: object) => !!b && JSON.stringify({ ...a, offset: 0 }) === JSON.stringify({ ...b, offset: 0 });
    // While a part keeps still, only the first and the last moment of that are needed.
    const animation = element.animate(frames.filter((frame, n) => !n || n === frames.length - 1 || !same(frame, frames[n - 1]) || !same(frame, frames[n + 1])), { duration: ms, fill: "both" });
    animation.currentTime = from;
    return animation;
  });
  const finished = Promise.all(started.map(a => a.finished));
  finished.catch(() => { /* It was stopped halfway, which is fine. */ });
  return { stop: () => started.forEach(a => a.cancel()), finished };
}

/** How much of the time between `from` and `to` has gone by, from 0 to 1. */
export const part = (t: number, from: number, to: number) => Math.max(0, Math.min(1, (t - from) / (to - from)));
export const between = (a: number, b: number, k: number) => a + (b - a) * k;
/** `fall` and `fall-up` are how something moves that was thrown: slow at the top, quick at the bottom. */
export const EASE = { line: (k: number) => k, fall: (k: number) => k * k, "fall-up": (k: number) => 1 - (1 - k) ** 2, in: (k: number) => k * k, out: (k: number) => 1 - (1 - k) ** 3, both: (k: number) => k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2, soft: (k: number) => k * k * (3 - 2 * k) };
/** A wobble that dies down: how quick it is, and how long it lasts. */
export const wobble = (t: number, quick: number, lasts: number) => t <= 0 ? 0 : Math.exp(-t / lasts) * Math.sin(t / quick);
/** Goes to 1, a little past it, and settles. */
export const spring = (t: number, quick: number, lasts: number) => t <= 0 ? 0 : 1 - Math.exp(-t / lasts) * Math.cos(t / quick);
export const hump = (k: number) => Math.sin(k * Math.PI);
export type Step = readonly [at: number, value: number, ease?: keyof typeof EASE];
/** The value at this moment, on the way from one step to the next. */
export function follow(t: number, steps: readonly Step[], usual: keyof typeof EASE = "both") {
  if (t <= steps[0]![0]) return steps[0]![1];
  for (let n = 1; n < steps.length; n++) {
    const [from, a] = steps[n - 1]!, [to, b, ease = usual] = steps[n]!;
    if (t <= to) return between(a, b, EASE[ease](part(t, from, to)));
  }
  return steps.at(-1)![1];
}
/** Moves something, and turns and stretches it around one of its points. */
export const move = (around: readonly [number, number], { x = 0, y = 0, turn = 0, wide = 1, high = wide }: { x?: number; y?: number; turn?: number; wide?: number; high?: number }) =>
  `translate(${x + around[0]}px, ${y + around[1]}px) rotate(${turn}deg) scale(${wide}, ${high}) translate(${-around[0]}px, ${-around[1]}px)`;
