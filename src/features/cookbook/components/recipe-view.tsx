"use client";

import { useState } from "react";
import { BookOpen, BookPlus, CalendarPlus, Copy, Pencil, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-bar";
import { cn } from "@/lib/cn";
import { aboutText, recipeText, type Recipe } from "../lib/recipe";
import { CourseArt } from "./course-art";
import { Maker, SEEN_WORDS, SeenIcon, StarButton } from "./dish-card";
import { IngredientText, ingredientRow, noteBox, PartTitle, StepRow, titleText } from "./recipe-page";

interface Props { recipe: Recipe; isSharing: boolean; /** Their cookbooks it is in. */ inBooks: readonly string[]; onStar: () => void; onBooks: () => void; onBack: () => void; onAdd: () => void; onEdit: () => void; onCopy: () => void; onRemove: () => Promise<boolean> }

export function RecipeView({ recipe: r, isSharing, inBooks, onStar, onBooks, onBack, onAdd, onEdit, onCopy, onRemove }: Props) {
  const [note, setNote] = useState("");
  const [removing, setRemoving] = useState(false);
  async function send() {
    const text = recipeText(r);
    if (navigator.share) { await navigator.share({ text }).catch(() => {}); return; }
    await navigator.clipboard.writeText(text).then(() => setNote("Copied. Paste it into a message."), () => setNote("Couldn’t copy it."));
  }
  return (
    <article className="mx-auto w-full max-w-2xl space-y-3">
      <PageHeader title={r.title} back={{ label: "Back to the cookbook", onClick: onBack }}>{r.from === "you" && <Button size="sm" variant="ghost" aria-label="Edit recipe" onClick={onEdit}><Pencil className="h-5 w-5" aria-hidden="true" /></Button>}</PageHeader>
      {r.from === "sample" && <p role="note" className="rounded-2xl border border-line bg-canvas px-4 py-3 text-sm text-text">This is a sample to show how the cookbook works. No one has cooked it yet.</p>}
      <Card className="overflow-hidden">
        <CourseArt course={r.course} className="h-32" iconClassName="h-16 w-16" />
        <div className="space-y-8 p-4 pb-6 sm:p-6">
          <div>
            <h2 className={cn(titleText, "break-words")}>{r.title}</h2>
            <p className="mt-2 text-base text-text">{aboutText(r)}</p>
            <div className="mt-3 flex items-center gap-4"><Maker from={r.from} />{r.from === "you" && isSharing && <span className="flex items-center gap-1 text-sm text-text-muted"><SeenIcon seenBy={r.seenBy} /><span aria-hidden="true">{SEEN_WORDS[r.seenBy]}</span></span>}</div>
            <div className="mt-4 flex gap-2"><StarButton recipe={r} onStar={onStar} /><Button size="sm" variant="secondary" className="min-w-0 flex-1 gap-2" onClick={onBooks}>{inBooks.length ? <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" /> : <BookPlus className="h-4 w-4 shrink-0" aria-hidden="true" />}<span className="truncate">{!inBooks.length ? "Add to a cookbook" : inBooks.length === 1 ? `In ${inBooks[0]}` : `In ${inBooks.length} cookbooks`}</span></Button></div>
            <Button className="mt-2 w-full gap-2" onClick={onAdd}><CalendarPlus className="h-5 w-5" aria-hidden="true" />Add to a Shabbos meal</Button>
          </div>
          <div>
            <PartTitle>Ingredients</PartTitle>
            <ul className="mt-1 divide-y divide-line/60">{r.ingredients.map((i, n) => <li key={n} className={cn(ingredientRow, "py-2.5 text-text")}><IngredientText text={i} /></li>)}</ul>
          </div>
          <div>
            <PartTitle>Steps</PartTitle>
            <ol className="mt-3 space-y-4">{r.steps.map((s, n) => <StepRow key={n} number={n + 1}>{s}</StepRow>)}</ol>
          </div>
          {r.note && <p className={cn(noteBox, "whitespace-pre-line break-words")}>{r.note}</p>}
        </div>
      </Card>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" className="gap-2" onClick={send}><Send className="h-4 w-4" aria-hidden="true" />Send</Button>
        {r.from !== "you" && <Button size="sm" variant="secondary" className="gap-2" onClick={onCopy}><Copy className="h-4 w-4" aria-hidden="true" />Make my own version</Button>}
        {r.from === "you" && !removing && <Button size="sm" variant="ghost" onClick={() => setRemoving(true)}>Delete</Button>}
      </div>
      {removing && <Card className="space-y-3 p-4"><p className="text-sm text-text">Delete this recipe? It can’t be undone. Meals that have it keep the dish’s name.</p>
        <div className="flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onClick={() => setRemoving(false)}>Keep it</Button><Button size="sm" variant="destructive" className="flex-1" onClick={async () => { if (!await onRemove()) setNote("That didn’t work. Try again."); }}>Yes, delete</Button></div></Card>}
      {note && <p role="status" className="text-sm text-text">{note}</p>}
    </article>
  );
}
