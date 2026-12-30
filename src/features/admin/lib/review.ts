import { REPO, REVIEW_AREAS } from "../content/review-areas";

export interface AreaScore { area: string; /** Null: the reviewer didn't look closely enough to say. */ score: number | null; why: string; evidence: string[] }
export interface Problem { title: string; severity: "high" | "medium" | "low"; fix: string; evidence: string[] }
/** What a reviewer's answer says. `overall` is always worked out here, so every review uses the same math. */
export interface ReadReview { reviewer: string; commit: string | null; version: number | null; overall: number; summary: string; limits: string; filesRead: number | null; scores: AreaScore[]; problems: Problem[] }
export interface SavedReview extends ReadReview { id: string; createdAt: string }

/** An answer that scored fewer areas than this can't give a fair overall score. */
const FEWEST = 8;
/** A line only the prompt has. */
export const PROMPT_MARK = "# How to review";
const words = (v: unknown, max: number) => typeof v === "string" ? v.trim().slice(0, max) : "";
const list = (v: unknown, max: number): unknown[] => Array.isArray(v) ? v.slice(0, max) : [];
const evidence = (v: unknown) => list(v, 6).map(e => words(e, 200)).filter(Boolean);
const object = (v: unknown): Record<string, unknown> => v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};

export function overallOf(scores: Pick<AreaScore, "area" | "score">[]): number {
  let sum = 0, weight = 0;
  for (const { id, counts } of REVIEW_AREAS) {
    const score = scores.find(s => s.area === id)?.score;
    if (typeof score === "number") { sum += score * counts; weight += counts; }
  }
  return weight ? Math.round(sum / weight * 10) / 10 : 0;
}

/** Finds the block of scores in a pasted answer, wherever it is and whatever is around it. */
function findBlock(text: string): Record<string, unknown> | null {
  // The last one, because an AI may repeat the example from the prompt first.
  for (let at = text.lastIndexOf("besederReview"); at >= 0; at = at ? text.lastIndexOf("besederReview", at - 1) : -1) {
    const start = text.lastIndexOf("{", at);
    if (start < 0) continue;
    for (let end = text.indexOf("}", at); end >= 0; end = text.indexOf("}", end + 1)) {
      try { return object(JSON.parse(text.slice(start, end + 1))); } catch { /* not the closing one yet */ }
    }
  }
  return null;
}

export function readReview(pasted: string): ReadReview | { error: string } {
  // Some phones and apps turn straight quotes into curly ones, which breaks the block.
  const block = findBlock(pasted) ?? findBlock(pasted.replace(/[“”]/g, '"').replace(/\u00a0/g, " "));
  if (!block) return { error: "The scores aren’t in there. Copy the whole answer, down to the end, and paste it again." };
  const given = object(block.scores);
  const scores = REVIEW_AREAS.map(({ id }): AreaScore => {
    const s = object(given[id]), n = s.score;
    return { area: id, score: typeof n === "number" && n >= 0 && n <= 10 ? Math.round(n * 10) / 10 : null, why: words(s.why, 600), evidence: evidence(s.evidence) };
  });
  const scored = scores.filter(s => s.score !== null).length;
  if (!scored && pasted.includes(PROMPT_MARK)) return { error: "That’s the prompt. Paste it in a chat with an AI first, then paste its answer here." };
  if (scored < FEWEST) return { error: `It scored only ${scored} of ${REVIEW_AREAS.length} areas, which isn’t enough for a fair score. It probably couldn’t open the code.` };
  const commit = words(block.commit, 40).toLowerCase(), files = block.filesRead;
  return {
    reviewer: words(block.reviewer, 80) || "An AI", commit: /^[0-9a-f]{7,40}$/.test(commit) ? commit : null,
    version: Number.isInteger(block.besederReview) ? block.besederReview as number : null, overall: overallOf(scores), summary: words(block.summary, 1200), limits: words(block.couldNotCheck, 1200),
    filesRead: typeof files === "number" && Number.isInteger(files) && files >= 0 && files < 100_000 ? files : null, scores,
    problems: list(block.problems, 10).map(object).flatMap(p => {
      const title = words(p.title, 200), severity = p.severity === "high" || p.severity === "medium" ? p.severity : "low";
      return title ? [{ title, severity, fix: words(p.fix, 600), evidence: evidence(p.evidence) } satisfies Problem] : [];
    }),
  };
}

/** "src/lib/auth.ts:42" as a link to that line, in the version that was reviewed. Null if it isn't a file. */
export function evidenceUrl(where: string, commit: string | null): string | null {
  const m = /^([\w@()[\].-]+(?:\/[\w@()[\].-]+)*\.\w+)(?::(\d+)(?:-(\d+))?)?$/.exec(where);
  if (!m || m[1].split("/").includes("..")) return null;
  return `${REPO}/blob/${commit ?? "main"}/${m[1].split("/").map(encodeURIComponent).join("/")}${m[2] ? `#L${m[2]}${m[3] ? `-L${m[3]}` : ""}` : ""}`;
}
