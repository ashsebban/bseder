"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { tagQuote } from "@/features/quotes/actions/quote-actions";
import { QuoteText } from "@/features/quotes/components/daily-quote";
import { QUOTES, type Quote } from "@/features/quotes/content/quotes";
import { STATUSES, tagOf, wordingOf, type QuoteStatus, type QuoteTagState, type SavedTag } from "@/features/quotes/lib/tags";
import { cn } from "@/lib/cn";

const LABEL: Record<QuoteStatus, string> = { unreviewed: "Unreviewed", reviewed: "Reviewed", confirmed: "Confirmed", hidden: "Not using" };
const EXPLAIN: Record<QuoteStatus, string> = {
  unreviewed: "Nobody sees these yet.", reviewed: "You read these. People can see them.",
  confirmed: "A rabbi read these. People can see them.", hidden: "Nobody sees these.",
};
const TONE: Record<QuoteStatus, string> = {
  unreviewed: "bg-warning-soft text-warning-strong", reviewed: "bg-brand-soft text-brand", confirmed: "bg-success-soft text-success", hidden: "bg-surfaceMuted text-text-muted",
};
const PAGE = 20;

export function AdminQuotes({ saved }: { saved: SavedTag[] }) {
  const [tags, setTags] = useState(() => {
    const byId = new Map(saved.map(tag => [tag.quoteId, tag]));
    return new Map<string, QuoteTagState>(QUOTES.map(quote => [quote.id, tagOf(quote, byId.get(quote.id))]));
  });
  const [filter, setFilter] = useState<QuoteStatus>("unreviewed");
  const [shown, setShown] = useState(PAGE);
  const [asking, setAsking] = useState<string | null>(null);
  const [rabbi, setRabbi] = useState("");
  const [message, setMessage] = useState("");
  const count = (status: QuoteStatus) => [...tags.values()].filter(tag => tag.status === status).length;
  const list = useMemo(() => QUOTES.filter(quote => tags.get(quote.id)!.status === filter), [tags, filter]);

  async function tag(quote: Quote, status: QuoteStatus) {
    const before = tags.get(quote.id)!, name = rabbi.trim();
    if (status === "confirmed" && !name) { setMessage("Write who confirmed it."); return; }
    setMessage(""); setAsking(null);
    const put = (state: QuoteTagState) => setTags(was => new Map(was).set(quote.id, state));
    put({ status, confirmedBy: status === "confirmed" ? name : null });
    const result = await tagQuote(quote.id, status, wordingOf(quote), name).catch(() => ({ error: "That wasn’t saved. Check your connection and try again." }));
    if (result.error) { put(before); setMessage(result.error); }
  }
  async function copy() {
    const text = list.map((q, i) => `${i + 1}. ${q.text}\n(${[q.who, q.source].filter(Boolean).join(", ")})${q.note ? `\n${q.noteBy ? q.noteBy + ": " : "Our line: "}${q.note}` : ""}`).join("\n\n");
    try { await navigator.clipboard.writeText(text); setMessage(`Copied ${list.length} quotes. Paste them into a message.`); } catch { setMessage("They couldn’t be copied on this device."); }
  }

  return (
    <div className="max-w-2xl space-y-3">
      <div role="group" aria-label="Show quotes" className="flex flex-wrap gap-2">
        {STATUSES.map(status => (
          <button key={status} type="button" aria-pressed={filter === status} onClick={() => { setFilter(status); setShown(PAGE); setAsking(null); setMessage(""); }}
            className={cn("min-h-11 rounded-full border px-4 text-sm font-semibold", filter === status ? "border-brand bg-brand-soft text-brand" : "border-line bg-surface text-text-muted")}>{LABEL[status]} ({count(status)})</button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-text-muted">{EXPLAIN[filter]}</p>
        {list.length > 0 && <Button size="sm" variant="secondary" onClick={() => void copy()}>Copy these to send</Button>}
      </div>
      {message && <p role="status" className="text-sm font-semibold text-text">{message}</p>}
      {!list.length && <p className="text-base text-text-muted">None here.</p>}
      <ul className="space-y-3">
        {list.slice(0, shown).map(quote => {
          const { status, confirmedBy, changed } = tags.get(quote.id)!;
          return (
            <li key={quote.id} className="rounded-2xl border border-line bg-surface p-4">
              <p className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className={cn("rounded-full px-2.5 py-1", TONE[status])}>{LABEL[status]}{confirmedBy && ` by ${confirmedBy}`}</span>
                {quote.friday && <span className="rounded-full bg-surfaceMuted px-2.5 py-1 text-text-muted">Fridays</span>}
                {changed && <span className="text-text-muted">The words changed since it was approved.</span>}
              </p>
              <QuoteText quote={quote} />
              {asking === quote.id ? (
                <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={e => { e.preventDefault(); void tag(quote, "confirmed"); }}>
                  <label className="min-w-0 flex-1 text-sm font-semibold text-text">Which rabbi?
                    <input autoFocus value={rabbi} maxLength={120} onChange={e => setRabbi(e.target.value)} className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base font-normal" /></label>
                  <Button size="sm" type="submit">Confirm</Button><Button size="sm" variant="secondary" onClick={() => setAsking(null)}>Cancel</Button>
                </form>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  {status !== "reviewed" && status !== "confirmed" && <Button size="sm" onClick={() => void tag(quote, "reviewed")}>I reviewed it</Button>}
                  {status !== "confirmed" && <Button size="sm" variant="secondary" onClick={() => setAsking(quote.id)}>A rabbi confirmed it</Button>}
                  {status !== "hidden" && <Button size="sm" variant="secondary" onClick={() => void tag(quote, "hidden")}>Don’t use</Button>}
                  {status !== "unreviewed" && <Button size="sm" variant="ghost" onClick={() => void tag(quote, "unreviewed")}>Back to unreviewed</Button>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {list.length > shown && <Button variant="secondary" onClick={() => setShown(n => n + PAGE)}>Show more</Button>}
    </div>
  );
}
