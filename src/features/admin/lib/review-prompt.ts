import { REPO, REVIEW_AREAS, REVIEW_VERSION } from "../content/review-areas";
import { PROMPT_MARK, type SavedReview } from "./review";

const SCALE = `- 10: You looked hard and found nothing worth improving. Almost never given.
- 9: Excellent. Only small things.
- 8: Ready for thousands of people. Some real improvements left, none urgent.
- 7: Solid for a small beta. Clear gaps to close before growing.
- 5 to 6: Works, with important gaps that will cause trouble.
- 3 to 4: Serious problems now.
- 0 to 2: Broken or unsafe.`;

/** The same words for every AI. Only the version of the code changes, and the earlier scores if they are asked for. */
export function reviewPrompt({ commit, earlier = [] }: { commit: string | null; earlier?: SavedReview[] }): string {
  const at = commit ?? "main";
  const example = {
    besederReview: REVIEW_VERSION, reviewer: "your model name and version", commit: commit ?? "the full commit id you read", filesRead: 0,
    couldNotCheck: "what you couldn't open, run or check", summary: "two or three sentences in plain English",
    scores: Object.fromEntries(REVIEW_AREAS.map(a => [a.id, { score: null, why: "one or two sentences", evidence: ["path/to/file.ts:12"] }])),
    problems: [{ title: "what is wrong and what it could cause", severity: "high", fix: "what to do", evidence: ["path/to/file.ts:12"] }],
  };
  return `You are an independent senior engineer reviewing the code of a web app. Be fair, strict and specific. Several AIs get this same request, and their scores are kept side by side, so follow the scale and the format exactly.

# The code

Repository (public): ${REPO}
Review exactly this version: ${at}
Browse it: ${REPO}/tree/${at}
Download it: ${REPO}/archive/${at}.zip
One file: https://raw.githubusercontent.com/ashsebban/bseder/${at}/AGENTS.md (change the path at the end)

If I attached the code as a file, use that. If you can't open the code, say so and stop. Don't guess and don't give scores.

# What it is

Beseder is a planner for Jewish life: goals, a calendar with Hebrew dates and zmanim, Shabbos planning, shopping, recipes, chavrusas, and finding shuls and mikvahs. People use it mostly on phones. It is an early beta with very few users, made by one person, a beginner, who works with AI. It should be judged by whether it is safe and sound for that, and by how ready it is to grow to thousands of people.

It uses Next.js (App Router), React, TypeScript, Prisma, MySQL, next-auth and Tailwind. It runs as one server on Railway.

Things you can't see in the code (from the owner):
- Merging to main puts it live. GitHub only allows a merge after the unit tests, the build and the browser tests pass.
- The database is backed up every night, kept 30 days, and monthly for a year. Restoring one hasn't been practiced.

${PROMPT_MARK}

1. Read AGENTS.md, docs/DEPLOYMENT.md, docs/DESIGN.md, package.json, prisma/schema.prisma, middleware.ts and .github/workflows first.
2. Then read real code for every area below: the pages and routes in app/, the features in src/features/, the shared code in src/lib/, and the tests in tests/ and e2e/. Follow at least these from the screen to the database: signing in and resetting a password, saving a goal, sharing a Shabbos plan, and deleting an account.
3. Comments, docs and test names are claims, not proof. Check the code.
4. Every score needs evidence: at least two places as path:line that you really opened. Never make one up.
5. If you didn't read enough to score an area, use null instead of a number. That is better than a guess.
6. Check that a problem is real before you list it. Look for the code that may already handle it.
7. Don't raise or lower a score to be kind, or because of how much work was done.
8. This repository may contain earlier scores, in old commits or in a migration. Don't look for them, and don't let them affect yours.
9. Only read. Don't open issues or pull requests, and don't test the live site.

# The scale

Whole or half points, the same scale for every area:
${SCALE}

If someone could use a hole today to see or change another person's data, Security can't be above 4.

# The areas

${REVIEW_AREAS.map(a => `- ${a.name} ("${a.id}"): ${a.look}`).join("\n")}
${earlier.length ? `
# Earlier scores

Decide your own scores first. Then compare, and don't move yours toward these.
${earlier.map(r => `- ${r.createdAt.slice(0, 10)}, ${r.reviewer}, overall ${r.overall}: ${r.scores.map(s => `${s.area} ${s.score ?? "not scored"}`).join(", ")}`).join("\n")}
` : ""}
# Your answer

First, for the owner, in plain English and under 500 words: what is good, the most important problems and what each could cause, and what to fix first.${earlier.length ? " Where a score differs from the latest earlier one by more than 1 point, say why." : ""}

Then end with one JSON block, exactly in this shape, with all ${REVIEW_AREAS.length} areas and up to 10 problems, worst first. Severity is "high", "medium" or "low". Put nothing after it. Don't add an overall score: it is worked out the same way for every review.

\`\`\`json
${JSON.stringify(example, null, 1).replace(/\[\n\s+("path[^\n]+)\n\s+\]/g, "[$1]")}
\`\`\``;
}
