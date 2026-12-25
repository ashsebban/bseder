"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api-client";
import type { Quote } from "../content/quotes";

/** Null while loading, when none is approved, and when it didn't load: the day works fine without it. */
export function useDailyQuote(isoDate: string, on: boolean) {
  const [loaded, setLoaded] = useState<{ isoDate: string; quote: Quote | null } | null>(null);
  useEffect(() => {
    if (!on) return;
    let stopped = false;
    fetchApi<{ quote: Quote | null }>(`/api/daily-quote?date=${isoDate}`)
      .then(({ quote }) => { if (!stopped) setLoaded({ isoDate, quote }); }).catch(() => undefined);
    return () => { stopped = true; };
  }, [isoDate, on]);
  return on && loaded?.isoDate === isoDate ? loaded.quote : null;
}

/** Their words are large. Ours are small and lighter, so nobody takes one for the other. */
export function QuoteText({ quote }: { quote: Quote }) {
  const source = [quote.who, quote.source].filter(Boolean).join(" · ");
  return (
    <figure>
      <blockquote className="border-l-2 border-[#b79560] pl-3 font-serif text-base leading-relaxed text-text">{quote.text}</blockquote>
      <figcaption className="mt-1 pl-3.5 text-xs text-text-muted">
        {quote.url ? <a href={quote.url} target="_blank" rel="noreferrer" className="inline-flex min-h-8 items-center underline-offset-2 hover:underline">{source}</a> : <span className="inline-flex min-h-8 items-center">{source}</span>}
        {quote.note && <p className="text-sm leading-relaxed">{quote.noteBy && <span className="font-semibold">{quote.noteBy}: </span>}{quote.note}</p>}
      </figcaption>
    </figure>
  );
}

export function DailyQuoteCard({ quote }: { quote: Quote }) {
  return <section aria-label="Today’s quote" className="rounded-2xl border border-line bg-white px-3 py-3 md:px-4"><QuoteText quote={quote} /></section>;
}
