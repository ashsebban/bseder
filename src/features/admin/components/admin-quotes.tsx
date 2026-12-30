"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { tagQuote } from "@/features/quotes/actions/quote-actions";
import { QuoteText } from "@/features/quotes/components/daily-quote";
import { QUOTES, type Quote } from "@/features/quotes/content/quotes";
import { STATUSES, tagOf, wordingOf, type QuoteStatus, type QuoteTagState, type SavedTag } from "@/features/quotes/lib/tags";
import { cn } from "@/lib/cn";
import { Chips } from "./chips";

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
  const [asList, setAsList] = useState(false);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [last, setLast] = useState<{ quote: Quote; status: QuoteStatus } | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const [rabbi, setRabbi] = useState("");
  const [message, setMessage] = useState("");
  const count = (status: QuoteStatus) => [...tags.values()].filter(tag => tag.status === status).length;
  const list = useMemo(() => QUOTES.filter(quote => tags.get(quote.id)!.status === filter), [tags, filter]);

  // New ones come one at a time. Skipped ones wait until the rest are done.
  const single = filter === "unreviewed" && !asList && list.length > 0;
  const next = list.find(q => !skipped.includes(q.id)) ?? list[0];
  const showing = single ? [next!] : list.slice(0, shown), looked = QUOTES.length - count("unreviewed");
  const skip = (quote: Quote) => { setAsking(null); setLast(null); setSkipped(was => list.every(q => q.id === quote.id || was.includes(q.id)) ? [quote.id] : [...was, quote.id]); };

  async function tag(quote: Quote, status: QuoteStatus) {
    const before = tags.get(quote.id)!, name = rabbi.trim();
    if (status === "confirmed" && !name) { setMessage("Write who confirmed it."); return; }
    setMessage(""); setAsking(null);
    setLast(before.status === "unreviewed" && status !== "unreviewed" ? { quote, status } : null);
    const put = (state: QuoteTagState) => setTags(was => new Map(was).set(quote.id, state));
    put({ status, confirmedBy: status === "confirmed" ? name : null });
    const result = await tagQuote(quote.id, status, wordingOf(quote), name).catch(() => ({ error: "That wasn’t saved. Check your connection and try again." }));
    if (result.error) { put(before); setLast(null); setMessage(result.error); }
  }
  async function copy() {
    const text = list.map((q, i) => `${i + 1}. ${q.text}\n(${[q.who, q.source].filter(Boolean).join(", ")})${q.note ? `\n${q.noteBy ? q.noteBy + ": " : "Our line: "}${q.note}` : ""}`).join("\n\n");
    try { await navigator.clipboard.writeText(text); setMessage(`Copied ${list.length} quotes. Paste them into a message.`); } catch { setMessage("They couldn’t be copied on this device."); }
  }

  const tools = (
      <div className="flex flex-wrap items-center justify-between gap-2">
        {!single && <p className="text-sm text-text-muted">{EXPLAIN[filter]}</p>}
        {list.length > 0 && <div className="flex flex-wrap gap-2">
          {filter === "unreviewed" && <Button size="sm" variant="secondary" onClick={() => setAsList(was => !was)}>{asList ? "One at a time" : "See the list"}</Button>}
          <Button size="sm" variant="secondary" onClick={() => void copy()}>Copy all to send</Button>
        </div>}
      </div>
  );

  return (
    <div className="max-w-2xl space-y-3">
      <Chips label="Show quotes" value={filter} options={STATUSES.map(status => ({ value: status, label: `${LABEL[status]} (${count(status)})` }))}
        onChange={status => { setFilter(status); setShown(PAGE); setAsking(null); setMessage(""); setLast(null); }} />
      {!single && tools}
      {single && <div>
        <p className="text-sm text-text-muted"><span className="font-semibold text-text">{looked} of {QUOTES.length}</span> read. {EXPLAIN.unreviewed}</p>
        <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-track"><div className="h-full rounded-full bg-progress transition-[width]" style={{ width: `${looked / QUOTES.length * 100}%` }} /></div>
      </div>}
      {last && <p role="status" className="flex min-h-11 items-center justify-between gap-3 rounded-lg bg-surfaceMuted px-3 text-sm text-text"><span className="min-w-0 truncate"><span className="font-semibold">{LABEL[last.status]}:</span> {last.quote.text}</span>
        <button type="button" onClick={() => void tag(last.quote, "unreviewed")} className="min-h-11 shrink-0 rounded-lg px-2 font-semibold text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">Undo</button></p>}
      {message && <p role="status" className="text-sm font-semibold text-text">{message}</p>}
      {!list.length && <p className="text-base text-text-muted">None here.</p>}
      <ul className="space-y-3">
        {showing.map(quote => {
          const { status, confirmedBy, changed } = tags.get(quote.id)!;
          return (
            <li key={quote.id} className="rounded-2xl border border-line bg-surface p-4">
              <p className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold empty:hidden">
                {!single && <span className={cn("rounded-full px-2.5 py-1", TONE[status])}>{LABEL[status]}{confirmedBy && ` by ${confirmedBy}`}</span>}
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
                <div className={cn("mt-4 gap-2", single ? "grid grid-cols-2 sm:flex" : "flex flex-wrap")}>
                  {status !== "reviewed" && status !== "confirmed" && <Button size="sm" onClick={() => void tag(quote, "reviewed")}>I reviewed it</Button>}
                  {status !== "confirmed" && <Button size="sm" variant="secondary" onClick={() => setAsking(quote.id)}>Rabbi confirmed</Button>}
                  {status !== "hidden" && <Button size="sm" variant="secondary" onClick={() => void tag(quote, "hidden")}>Don’t use</Button>}
                  {single && list.length > 1 && <Button size="sm" variant="ghost" onClick={() => skip(quote)}>Skip</Button>}
                  {status !== "unreviewed" && <Button size="sm" variant="ghost" onClick={() => void tag(quote, "unreviewed")}>Back to unreviewed</Button>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {single && tools}
      {!single && list.length > shown && <Button variant="secondary" onClick={() => setShown(n => n + PAGE)}>Show more</Button>}
    </div>
  );
}
