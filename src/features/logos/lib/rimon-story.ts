// Rimon is hanging upside down, as pomegranates do, and he has no idea. That is the whole joke, so nothing may give it away: he isn't sad, he
// isn't showing off, and nobody points it out. Only his eyes and his mouth move, and never two things at once. Anything more and it stops being
// funny. The timing is what tells you what he is thinking: his eyes are slow when he is only waiting, quick when you catch him, and slow again
// when he comes back to see if you are still there. And they leave before his smile does.
import { between, EASE, move, part, type Pose } from "./story";

/** When his eyes start to move, where to (0 is at you, and the sides are 6.5 away), and how long they take. */
type Look = readonly [at: number, to: number, takes: number];
type Script = { looks: readonly Look[]; blinks: readonly number[]; smile: number; over: number };
const SIDE = 6.5;

function face(t: number, { looks, blinks, smile, over }: Script): Pose {
  const look = looks.reduce((x, [at, to, takes]) => between(x, to, (takes < 200 ? EASE.out : EASE.soft)(part(t, at, at + takes))), 0);
  const lid = Math.max(0, ...blinks.map(at => EASE.soft(part(t, at, at + 130)) * (1 - EASE.soft(part(t, at + 190, at + 380)))));
  // The smile you give a stranger: wide, flat, and gone again.
  const smiling = t > smile && t < over, wide = EASE.soft(part(t, smile, smile + 260)), fading = EASE.soft(part(t, over - 320, over)), cheeks = wide * (1 - EASE.soft(part(t, over - 320, over + 60)));
  return {
    look: { transform: `translateX(${look}px)` }, lid: { transform: `translateY(${between(-10, 30, lid)}px)` },
    rest: { opacity: smiling ? 0 : 1 }, smile: { opacity: smiling ? 1 : 0, transform: move([97, 152], { y: -1, wide: between(0.62, 1.06, wide) - 0.36 * fading, high: 1 }) },
    cheeks: { transform: move([97, 142], { y: -4 * cheeks, wide: 1 + cheeks * 0.09, high: 1 + cheeks * 0.12 }) },
  };
}

/** The opening. He looks off to the side. You. A pause, because now he has to do something. The smile. */
export const RIMON_OPENS_MS = 3800;
const OPENS: Script = { looks: [[-1, -SIDE, 1], [650, 0, 330], [2550, -SIDE, 380], [3430, 0, 350]], blinks: [], smile: 1500, over: 3420 };
export const rimonOpens = (t: number) => face(t, OPENS);

/** Passing the time. One side. The other side. Back. You: that was quick. The other side, for a bit too long. Halfway back... still there. */
export const RIMON_WAITS_MS = 13800;
const WAITS: Script = {
  looks: [[300, -SIDE, 420], [1900, SIDE, 420], [3600, -SIDE, 420], [4850, 0, 330], [5700, SIDE, 150], [7700, 3.1, 380], [8550, 0, 450], [11500, -SIDE, 420], [13250, 0, 420]],
  blinks: [2800, 6600, 10700], smile: 9750, over: 12600,
};
export const rimonWaits = (t: number) => face(t, WAITS);
