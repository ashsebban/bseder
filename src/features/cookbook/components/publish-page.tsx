"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-bar";
import { cn } from "@/lib/cn";
import { bylineSchema, countText, type BookAction, type Cookbook } from "../lib/books";
import { concern } from "../lib/kashrus";
import type { Recipe } from "../lib/recipe";
import { BookCover } from "./book-cover";

const box = "mt-1 min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base font-normal text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand";

/** Before a cookbook goes in Browse: how it will look, whose recipes they are, and one promise. `recipes` is what is in it, and only their own go out. */
export function PublishPage({ book, recipes, name, onSave, onDone, onClose }: { book: Cookbook; recipes: readonly Recipe[]; name: string; onSave: (body: BookAction) => Promise<boolean>; onDone: () => void; onClose: () => void }) {
  const own = recipes.filter(r => r.from === "you"), others = recipes.length - own.length, hidden = own.filter(r => r.seenBy === "me");
  const [byline, setByline] = useState(name), [about, setAbout] = useState(book.about);
  const [credits, setCredits] = useState<Readonly<Record<string, string>>>(() => Object.fromEntries(own.map(r => [r.id, r.credit ?? ""])));
  const [isSure, setSure] = useState(false), [busy, setBusy] = useState(false), [problem, setProblem] = useState("");
  const odd = own.flatMap(r => { const text = concern(r.course, r.kind, r.ingredients, r.title); return text ? [{ title: r.title, text }] : []; });
  async function publish() {
    if (!bylineSchema.safeParse(byline).success) return setProblem(byline.trim() ? "That name can’t be used. Try another." : "Whose cookbook is it? Write a name.");
    if (!isSure) return setProblem("Check the box above first.");
    setBusy(true);
    setProblem("");
    if (await onSave({ action: "publish", id: book.id, byline, about, credits: own.map(r => ({ id: r.id, credit: credits[r.id]! })), share: true })) return onDone();
    setProblem("That didn’t work. Try again.");
    setBusy(false);
  }
  return (
    <section aria-label="Publish" className="mx-auto w-full max-w-2xl space-y-4">
      <PageHeader title="Publish" back={{ label: "Back to the cookbook", onClick: onClose }} />
      <Card className="flex items-center gap-4 p-4">
        <BookCover name={book.name} cover={book.cover} lettering={book.lettering} className="shrink-0" />
        <div className="min-w-0 space-y-1"><p className="break-words text-base font-semibold text-text">{byline.trim() || "Your name"}</p><p className="text-sm text-text-muted">{countText(own.length)}, free</p>{about.trim() && <p className="break-words text-sm text-text">{about}</p>}</div>
      </Card>
      <p className="text-base leading-relaxed text-text">Anyone with a Beseder account will be able to find it and add it to their kitchen. You can take it down later.</p>
      {others > 0 && <p role="note" className="rounded-2xl border border-line bg-surface px-4 py-3 text-sm text-text">{countText(others)} by other people will come out of it. Only your own recipes can be published.</p>}
      {hidden.length > 0 && <p role="note" className="rounded-2xl border border-line bg-surface px-4 py-3 text-sm text-text"><strong>{hidden.map(r => r.title).join(", ")}</strong> {hidden.length === 1 ? "is" : "are"} private now. Publishing lets everyone see {hidden.length === 1 ? "it" : "them"}.</p>}
      <label className="block text-sm font-semibold text-text">Name on the cookbook<input className={box} maxLength={40} autoComplete="off" value={byline} onChange={e => { setProblem(""); setByline(e.target.value); }} /><span className="mt-1 block font-normal text-text-muted">Strangers will see this. A first name is fine.</span></label>
      <label className="block text-sm font-semibold text-text">What’s it about?<textarea className={cn(box, "resize-none py-2.5")} rows={2} maxLength={200} placeholder="A line or two that helps people decide" value={about} onChange={e => setAbout(e.target.value)} /></label>
      <fieldset className="space-y-2"><legend className="text-sm font-semibold text-text">Did you get any of them from someone?</legend>
        <p className="text-sm text-text-muted">Ask first, then write whose it is, such as my mother. It shows on the recipe. Leave the rest empty.</p>
        <ul className="divide-y divide-line/60 rounded-2xl border border-line bg-surface px-4">{own.map(r => (
          <li key={r.id}><label className="flex min-h-14 items-center gap-3 py-2 text-base text-text"><span className="min-w-0 flex-1 break-words font-serif font-semibold leading-snug">{r.title}</span>
            <input aria-label={`Who ${r.title} is from`} maxLength={60} autoComplete="off" placeholder="Whose?" value={credits[r.id]} onChange={e => setCredits({ ...credits, [r.id]: e.target.value })} className="min-h-11 w-32 shrink-0 rounded-lg border border-line bg-canvas px-3 text-base text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand" /></label></li>
        ))}</ul></fieldset>
      {odd.length > 0 && <div role="note" className="space-y-1 rounded-2xl border border-line-strong p-4 text-sm text-text"><p className="font-semibold">Look at {odd.length === 1 ? "this one" : "these"} again</p>{odd.map(o => <p key={o.title}>{o.title}: {o.text}</p>)}</div>}
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-surface p-4 text-base leading-snug text-text">
        <input type="checkbox" className="peer sr-only" checked={isSure} onChange={e => { setProblem(""); setSure(e.target.checked); }} />
        <span aria-hidden="true" className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-md border peer-focus-visible:ring-2 peer-focus-visible:ring-brand", isSure ? "border-brand bg-brand text-onBrand" : "border-line-strong")}>{isSure && <Check className="h-4 w-4" />}</span>
        <span>These are mine to share, not copied from a book or a website, and I looked over the amounts and the kashrus.</span>
      </label>
      {problem && <p role="alert" className="text-sm font-semibold text-destructive">{problem}</p>}
      <Button className="w-full" disabled={busy || !own.length} onClick={() => void publish()}>{busy ? "Publishing…" : own.length ? "Publish it" : "There’s nothing of yours in it yet"}</Button>
    </section>
  );
}
