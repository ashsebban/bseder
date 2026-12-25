import type { Quote } from "../content/quotes";

export const STATUSES = ["unreviewed", "reviewed", "confirmed", "hidden"] as const;
export type QuoteStatus = (typeof STATUSES)[number];
export interface SavedTag { quoteId: string; status: string; wording: string; confirmedBy: string | null }
export interface QuoteTagState { status: QuoteStatus; confirmedBy: string | null; changed?: boolean }

function hash(text: string, seed: number) {
  let h = 0x811c9dc5 ^ seed;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return ((h ^ (h >>> 15)) >>> 0).toString(16).padStart(8, "0");
}
/** Changes when anything a reader sees changes, so an old approval can't cover new words. */
export function wordingOf(quote: Quote) {
  const words = JSON.stringify([quote.text, quote.who ?? "", quote.source, quote.note ?? "", quote.noteBy ?? ""]);
  return hash(words, 0) + hash(words, 7919);
}
export function tagOf(quote: Quote, saved: SavedTag | undefined): QuoteTagState {
  if (!saved || !(STATUSES as readonly string[]).includes(saved.status)) return { status: "unreviewed", confirmedBy: null };
  // "Hidden" holds even if the words change. The other two have to be given again.
  if (saved.status !== "hidden" && saved.wording !== wordingOf(quote)) return { status: "unreviewed", confirmedBy: null, changed: true };
  return { status: saved.status as QuoteStatus, confirmedBy: saved.confirmedBy };
}
export function approvedQuotes(quotes: readonly Quote[], saved: readonly SavedTag[]) {
  const tags = new Map(saved.map(tag => [tag.quoteId, tag]));
  return quotes.filter(quote => ["reviewed", "confirmed"].includes(tagOf(quote, tags.get(quote.id)).status));
}

/** The quote for a day, the same for everyone. Each one comes up once before any comes up again. */
export function quoteFor(isoDate: string, approved: readonly Quote[]): Quote | null {
  const days = Math.floor(Date.parse(isoDate + "T00:00:00Z") / 86400_000); // day 0 was a Thursday
  if (Number.isNaN(days)) return null;
  const fridays = approved.filter(quote => quote.friday), others = approved.filter(quote => !quote.friday);
  const isFriday = ((days % 7) + 7) % 7 === 1;
  const useFridays = isFriday ? fridays.length > 0 : false;
  const pool = useFridays ? fridays : others;
  if (!pool.length) return null;
  const mixed = [...pool].sort((a, b) => hash(a.id, 0).localeCompare(hash(b.id, 0)) || a.id.localeCompare(b.id));
  // Counts only the days that use this pool, so Fridays don't make the others skip one.
  const turn = useFridays ? Math.floor(days / 7) : fridays.length ? days - Math.floor((days + 6) / 7) : days;
  return mixed[((turn % mixed.length) + mixed.length) % mixed.length]!;
}
