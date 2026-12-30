// What every review of the code scores, so that reviews can be compared. If an area or the prompt
// (../lib/review-prompt.ts) changes enough that old and new scores mean different things, raise REVIEW_VERSION.
export const REVIEW_VERSION = 1;
export const REPO = "https://github.com/ashsebban/bseder";

/** `counts` is its weight in the overall score: 2 where a mistake hurts the people using the app. */
export interface ReviewArea { id: string; name: string; counts: 1 | 2; look: string }
export const REVIEW_AREAS: ReviewArea[] = [
  { id: "security", name: "Security", counts: 2, look: "Sign-in, sessions, password reset, who may read or change what on every route and server action, input checks, secrets, headers, risky dependencies." },
  { id: "privacy", name: "Privacy", counts: 2, look: "Whether the code keeps every promise on the privacy page (app/privacy/page.tsx), what goes to outside services and to logs, and whether deleting an account really erases it." },
  { id: "data", name: "Data integrity", counts: 2, look: "Database design, migrations, transactions, two devices changing the same thing, time zones and Hebrew dates, and ways to lose or duplicate someone's data." },
  { id: "reliability", name: "Reliability", counts: 1, look: "What happens when an outside service is slow, wrong or down, timeouts and retries, error handling, and whether a failure is noticed." },
  { id: "testing", name: "Testing", counts: 1, look: "Whether the tests in tests/ and e2e/ would catch real mistakes in what matters most, and what important behavior has no test." },
  { id: "deployment", name: "Deployment safeguards", counts: 1, look: "The checks before code goes live, migrations on deploy, health checks, rollback, backups and restoring them." },
  { id: "performance", name: "Performance", counts: 1, look: "Database queries, how much is sent to the phone, repeated work, caching, and what would slow down first with 10,000 people." },
  { id: "accessibility", name: "Accessibility and phone use", counts: 1, look: "Screen readers, keyboard, contrast, tap sizes, forms, and loading, empty and error states on a small screen." },
  { id: "architecture", name: "Architecture", counts: 1, look: "Whether the parts have clear jobs and boundaries, and whether the design fits what the app does without being more than it needs." },
  { id: "organization", name: "Code organization", counts: 1, look: "Whether things are where you would look for them, names, duplicated code, and dead code." },
  { id: "maintainability", name: "Maintainability", counts: 1, look: "How easily someone new could change it safely: readability, very long files or lines, types, comments and docs that are true." },
  { id: "technology", name: "Technology choices", counts: 1, look: "Whether the framework, database and libraries suit the job, are kept up to date, and are worth what they cost to keep." },
];
