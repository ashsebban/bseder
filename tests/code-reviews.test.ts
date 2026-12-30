import test from "node:test";
import assert from "node:assert/strict";
import { REVIEW_AREAS, REVIEW_VERSION } from "../src/features/admin/content/review-areas";
import { evidenceUrl, overallOf, readReview, type SavedReview } from "../src/features/admin/lib/review";
import { reviewPrompt } from "../src/features/admin/lib/review-prompt";

const commit = "5f5e3184264daba9b32c2246b98790e336a1e6aa";
const answer = (change: object = {}, score: unknown = 7) => JSON.stringify({
  besederReview: 1, reviewer: "Some AI 5", commit, filesRead: 40, couldNotCheck: "Didn't run the tests.", summary: "Good {mostly}.",
  scores: Object.fromEntries(REVIEW_AREAS.map(a => [a.id, { score, why: "Because.", evidence: ["src/lib/auth.ts:42"] }])),
  problems: [{ title: "Something", severity: "high", fix: "Fix it", evidence: [] }], ...change,
}, null, 2);
const ok = (text: string) => { const r = readReview(text); assert.ok(!("error" in r), JSON.stringify(r)); return r; };
const no = (text: string) => { const r = readReview(text); assert.ok("error" in r); return r.error; };

test("the scores are found in a whole pasted answer", () => {
  const r = ok(`Here is my review of {the app}.\n\n\`\`\`json\n${answer()}\n\`\`\`\nHope that helps {really}!`);
  assert.equal(r.reviewer, "Some AI 5"); assert.equal(r.overall, 7); assert.equal(r.commit, commit); assert.equal(r.filesRead, 40);
  assert.equal(r.scores.length, REVIEW_AREAS.length); assert.equal(r.problems[0].severity, "high"); assert.equal(r.summary, "Good {mostly}.");
  assert.equal(ok(answer({ summary: "Fine." }).replace(/"/g, (_, at: number) => at % 2 ? "“" : "”")).overall, 7, "curly quotes");
  assert.equal(ok(`${answer({}, 3)}\nCorrected:\n${answer({}, 8)}`).overall, 8, "the last one counts");
});
test("an answer without enough scores isn't saved", () => {
  assert.match(no("I can't open that repository."), /aren’t in there/);
  assert.match(no(answer().slice(0, -30)), /aren’t in there/);
  assert.match(no(answer({}, null)), /scored only 0/);
  assert.match(no(answer({}, 11)), /scored only 0/);
  assert.match(no(answer({}, "9")), /scored only 0/);
  assert.match(no(reviewPrompt({ commit })), /That’s the prompt/, "the prompt itself, pasted by mistake");
});
test("the overall score counts what can hurt people double, and skips what wasn't scored", () => {
  assert.equal(overallOf([{ area: "security", score: 4 }, { area: "testing", score: 10 }]), 6);
  assert.equal(overallOf([{ area: "security", score: 4 }, { area: "testing", score: null }]), 4);
});
test("the prompt asks every AI for the same areas, and holds earlier scores only when asked", () => {
  const prompt = reviewPrompt({ commit });
  for (const a of REVIEW_AREAS) { assert.ok(prompt.includes(`("${a.id}")`)); assert.match(a.id, /^[a-z]+$/); }
  assert.ok(prompt.includes(commit) && prompt.includes(`"besederReview": ${REVIEW_VERSION}`));
  assert.ok(!prompt.includes("# Earlier scores"));
  const saved: SavedReview = { ...ok(answer({}, 6.5)), id: "1", createdAt: "2026-12-24T17:00:00.000Z" };
  assert.match(reviewPrompt({ commit, earlier: [saved] }), /2026-12-24, Some AI 5, overall 6\.5: security 6\.5/);
});
test("evidence links only to files in the repository", () => {
  assert.equal(evidenceUrl("src/lib/auth.ts:42", commit), `https://github.com/ashsebban/bseder/blob/${commit}/src/lib/auth.ts#L42`);
  assert.equal(evidenceUrl("app/shabbos/parsha/[slug]/page.tsx:8-10", null), "https://github.com/ashsebban/bseder/blob/main/app/shabbos/parsha/%5Bslug%5D/page.tsx#L8-L10");
  assert.ok(evidenceUrl(".github/workflows/security-checks.yml", commit));
  for (const bad of ["../../evil/x.ts", "https://evil.test/a.js", "javascript:alert(1)", "no file here", ""]) assert.equal(evidenceUrl(bad, commit), null, bad);
});
