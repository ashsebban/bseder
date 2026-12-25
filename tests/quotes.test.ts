import test from "node:test";
import assert from "node:assert/strict";
import { QUOTES } from "../src/features/quotes/content/quotes";
import { approvedQuotes, quoteFor, tagOf, wordingOf, type SavedTag } from "../src/features/quotes/lib/tags";

const tag = (i: number, status = "reviewed"): SavedTag => ({ quoteId: QUOTES[i]!.id, status, wording: wordingOf(QUOTES[i]!), confirmedBy: null });
const all = QUOTES.map((_, i) => tag(i));
const days = (from: string, n: number) => Array.from({ length: n }, (_, i) => new Date(Date.parse(from) + i * 86400_000).toISOString().slice(0, 10));

test("every quote has its own id, a source, and a safe link", () => {
  assert.equal(new Set(QUOTES.map(q => q.id)).size, QUOTES.length);
  for (const q of QUOTES) {
    assert.ok(q.id.length <= 80 && q.text.length <= 330 && q.source && q.voices.length, q.id);
    assert.ok(!q.url || q.url.startsWith("https://"), q.id);
  }
});
test("our own lines don't tell people what to do or what it means", () => {
  const bad = QUOTES.filter(q => q.note && !q.noteBy && /\b(means|teaches us|try it|you should|remember to|the lesson)\b/i.test(q.note)).map(q => q.id);
  assert.deepEqual(bad, []);
});
test("only approved quotes are used, and changing the words takes approval away", () => {
  assert.deepEqual(approvedQuotes(QUOTES, []), []);
  assert.deepEqual(approvedQuotes(QUOTES, [tag(0), tag(1, "confirmed"), tag(2, "hidden"), tag(3, "nonsense")]).map(q => q.id), [QUOTES[0]!.id, QUOTES[1]!.id]);
  for (const change of [{ text: "Something else" }, { note: "New line" }, { source: "Elsewhere" }]) {
    assert.deepEqual(tagOf({ ...QUOTES[0]!, ...change }, tag(0)), { status: "unreviewed", confirmedBy: null, changed: true });
  }
});
test("nothing repeats until every quote has had a turn", () => {
  const approved = approvedQuotes(QUOTES, all), fridays = approved.filter(q => q.friday).length, others = approved.length - fridays;
  const shown = days("2026-12-25", 7 * 10).map(d => ({ friday: new Date(d + "T00:00:00Z").getUTCDay() === 5, quote: quoteFor(d, approved)! }));
  assert.ok(shown.every(s => Boolean(s.quote.friday) === s.friday));
  assert.equal(new Set(shown.filter(s => s.friday).map(s => s.quote.id)).size, Math.min(10, fridays));
  const weekdays = days("2027-01-01", 400).filter(d => new Date(d + "T00:00:00Z").getUTCDay() !== 5).slice(0, others);
  assert.equal(new Set(weekdays.map(d => quoteFor(d, approved)!.id)).size, others);
});
test("a day with nothing approved for it has no quote, and Fridays fall back to the others", () => {
  assert.equal(quoteFor("2026-12-25", []), null);
  const one = QUOTES.filter(q => !q.friday).slice(0, 1);
  assert.equal(quoteFor("2026-12-25", one)?.id, one[0]!.id);
  assert.equal(quoteFor("2026-12-27", QUOTES.filter(q => q.friday)), null);
});
