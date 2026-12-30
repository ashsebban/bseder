import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { countText, type Cookbook } from "../lib/books";
import { makerOf } from "../lib/recipe";
import { atNight, BookCover, CoverPattern } from "./book-cover";

/** A cookbook as small as an icon. */
export const TinyCover = ({ book, className }: { book: Pick<Cookbook, "cover">; className?: string }) => <CoverPattern cover={book.cover} scale={0.4} className={cn("h-8 w-6 shrink-0 rounded-l-[2px] rounded-r border border-line shadow-soft before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-black/15", book.cover !== "theme" && atNight, className)} />;

/** On a dish: which cookbook it comes from, and whose that is when it isn't theirs. */
export function FromBook({ book }: { book: Cookbook }) {
  return (
    <span className="flex min-w-0 items-center gap-2 text-sm leading-tight text-text-muted">
      <TinyCover book={book} />
      <span className="min-w-0"><span className="block truncate font-semibold text-text">{book.name}</span>{book.from !== "you" && <span className="block truncate">{makerOf(book)}</span>}</span>
    </span>
  );
}
/** The same on the dish's own page, and it opens the cookbook. */
export function BookLink({ book, onOpen }: { book: Cookbook; onOpen: () => void }) {
  return <button type="button" aria-label={`From the cookbook ${book.name}`} onClick={onOpen} className="flex min-h-14 w-full items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><span className="min-w-0 flex-1"><FromBook book={book} /></span><ChevronRight className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" /></button>;
}

/** Cookbooks to choose from, big enough to look at. */
export function BookGrid({ books, onOpen }: { books: readonly Cookbook[]; onOpen: (id: string) => void }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-x-3 gap-y-6">{books.map(b => (
      <li key={b.id}><button type="button" onClick={() => onOpen(b.id)} className="group/book mx-auto block w-[7.75rem] rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-4 focus-visible:ring-offset-canvas">
        <BookCover name={b.name} cover={b.cover} lettering={b.lettering} />
        <span className="mt-2 block truncate text-sm text-text-muted">{makerOf(b)}</span>
        <span className="block text-sm font-semibold text-text">{b.kept ? "In your kitchen" : countText(b.recipeIds.length)}</span>
      </button></li>
    ))}</ul>
  );
}
