"use client";

import { useEffect, useState } from "react";
import { NotebookPen, Quote as QuoteIcon, Sun, type LucideIcon } from "lucide-react";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { QuoteText } from "@/features/quotes/components/daily-quote";
import type { Quote } from "@/features/quotes/content/quotes";
import { DayScratchpad, hasNotes } from "./day-scratchpad";

const SEEN = "beseder.quote-seen";
function seenQuote() { try { return localStorage.getItem(SEEN); } catch { return null; } }

/** One small button in the row above the phone timeline. The dot means there is something to see. */
export function DayTool({ label, icon: Icon, dot, name, children, ...button }: { label: string; icon?: LucideIcon; dot?: boolean; name?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" aria-label={name ?? label} {...button} className="flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-semibold text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand aria-expanded:text-brand">
      <span className="relative text-brand">
        {Icon ? <Icon className="h-5 w-5" aria-hidden="true" /> : children}
        {dot && <span className="absolute -right-1.5 -top-0.5 h-2 w-2 rounded-full bg-info" aria-hidden="true" />}
      </span>
      <span className="max-w-full truncate">{label}</span>
    </button>
  );
}

function Ring({ share }: { share: number }) {
  const around = 2 * Math.PI * 8;
  return (
    <svg className="h-5 w-5 -rotate-90" viewBox="0 0 20 20" fill="none" strokeWidth="3" aria-hidden="true">
      <circle cx="10" cy="10" r="8" className="stroke-track" />
      {share > 0 && <circle cx="10" cy="10" r="8" className="stroke-progress" strokeLinecap="round" strokeDasharray={`${around * share} ${around}`} />}
    </svg>
  );
}

interface Props { isoDate: string; done: number; total: number; quote: Quote | null; showNotes: boolean; onGoals: () => void; onZmanim?: () => void }
/** Phones only: what used to be stacked above the timeline. Wider screens show it all beside the day. */
export function DayTools({ isoDate, done, total, quote, showNotes, onGoals, onZmanim }: Props) {
  const [open, setOpen] = useState<"quote" | "notes" | null>(null);
  const [marks, setMarks] = useState({ quote: false, notes: false });
  useEffect(() => { setMarks({ quote: !!quote && seenQuote() !== isoDate, notes: hasNotes(isoDate) }); }, [isoDate, quote, open]);
  function openQuote() {
    try { localStorage.setItem(SEEN, isoDate); } catch { /* The dot stays. */ }
    setOpen("quote");
  }
  return (
    <>
      <DayTool label={`Goals ${done}/${total}`} name={`Goals, ${done} of ${total} done`} aria-haspopup="dialog" onClick={onGoals}><Ring share={total ? done / total : 0} /></DayTool>
      {onZmanim && <DayTool label="Zmanim" icon={Sun} aria-haspopup="dialog" onClick={onZmanim} />}
      {quote && <DayTool label="Quote" icon={QuoteIcon} dot={marks.quote} name={marks.quote ? "Quote, not read yet" : "Quote"} aria-haspopup="dialog" onClick={openQuote} />}
      {showNotes && <DayTool label="Notes" icon={NotebookPen} dot={marks.notes} name={marks.notes ? "Notes, something written" : "Notes"} aria-haspopup="dialog" onClick={() => setOpen("notes")} />}
      <ResponsiveDialog open={open === "quote" && !!quote} onClose={() => setOpen(null)} title="Today’s quote">{quote && <QuoteText quote={quote} />}</ResponsiveDialog>
      <ResponsiveDialog open={open === "notes"} onClose={() => setOpen(null)} title="Notes"><DayScratchpad isoDate={isoDate} className="min-h-[45dvh]" /></ResponsiveDialog>
    </>
  );
}
