import { linesOf } from "./recipe";

/** The steps while they are written: there is always an empty one at the end to write in. */
export const openSteps = (steps: readonly string[]) => steps.at(-1) === "" ? [...steps] : [...steps, ""];

/** `at` is the step to go to, when it isn't the same one. Enter comes in as a line break, on every keyboard. */
export function changeStep(steps: readonly string[], i: number, text: string): { steps: string[]; at: number | null } {
  if (!/[\r\n]/.test(text)) return { steps: openSteps(steps.map((s, n) => n === i ? text : s)), at: null };
  const made = linesOf(text, true), rest = steps.slice(i + 1), isEnter = /[\r\n]\s*$/.test(text);
  if (!made.length) return { steps: openSteps(steps), at: null };
  const next = openSteps([...steps.slice(0, i), ...made, ...(isEnter && rest[0] !== "" ? [""] : []), ...rest]);
  return { steps: next, at: i + made.length - (isEnter ? 0 : 1) };
}
export function dropStep(steps: readonly string[], i: number): { steps: string[]; at: number } {
  return { steps: openSteps(steps.filter((_, n) => n !== i)), at: Math.max(0, i - 1) };
}
