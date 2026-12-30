// Reviews of the app, newest first. Copy scores exactly as the reviewer gave them. Never raise one
// because something was fixed: say what changed in `since`, and get a new review for a new score.
export interface Review {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  by: string;
  overall: number;
  /** What to know before trusting the numbers. */
  caution: string;
  scores: { area: string; score: number; since?: string }[];
}
export const REVIEWS: Review[] = [
  {
    id: "2026-12-24-outside-ai", date: "2026-12-24", by: "Outside AI review", overall: 6.8,
    caution: "It read an older version of the code, from December 21, and didn’t run the tests. Its reviewer called the scores provisional.",
    scores: [
      { area: "Deployment safeguards", score: 5, since: "Code goes live by itself, and a failed build is stopped. GitHub won’t let a change in until its tests pass." },
      { area: "Security", score: 6, since: "Sign-in limits are per person, password resets sign out other devices, logins check the account every time, and security headers are on." },
      { area: "Data integrity", score: 6, since: "When two devices disagree, you pick which copy to keep. Deleting an account now erases everything." },
      { area: "Maintainability", score: 6.5 },
      { area: "Testing", score: 7, since: "New tests cover account deletion, switching versions, Shabbos plans and Google Calendar." },
      { area: "Architecture", score: 7.5 },
      { area: "Code organization", score: 8 },
      { area: "Technology choices", score: 8.5 },
    ],
  },
];
