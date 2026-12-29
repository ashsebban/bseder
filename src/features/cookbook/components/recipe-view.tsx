"use client";

import { useState } from "react";
import { CalendarPlus, Copy, Pencil, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-bar";
import { KINDS, recipeText, timeText, type Recipe } from "../lib/recipe";
import { CourseArt } from "./course-art";

interface Props { recipe: Recipe; onBack: () => void; onAdd: () => void; onEdit: () => void; onCopy: () => void; onRemove: () => Promise<boolean> }

export function RecipeView({ recipe: r, onBack, onAdd, onEdit, onCopy, onRemove }: Props) {
  const [note, setNote] = useState("");
  const [removing, setRemoving] = useState(false);
  async function send() {
    const text = recipeText(r);
    if (navigator.share) { await navigator.share({ text }).catch(() => {}); return; }
    await navigator.clipboard.writeText(text).then(() => setNote("Copied. Paste it into a message."), () => setNote("Couldn’t copy it."));
  }
  const facts = [KINDS[r.kind], r.serves && `Serves ${r.serves}`, r.minutes && timeText(r.minutes), r.from !== "you" && r.from !== "sample" && `From ${r.from}`].filter(Boolean);
  return (
    <article className="mx-auto w-full max-w-2xl space-y-3">
      <PageHeader title={r.title} back={{ label: "Back to the cookbook", onClick: onBack }}>{r.from === "you" && <Button size="sm" variant="ghost" aria-label="Edit recipe" onClick={onEdit}><Pencil className="h-5 w-5" aria-hidden="true" /></Button>}</PageHeader>
      <Card className="overflow-hidden">
        <CourseArt course={r.course} className="h-32" iconClassName="h-16 w-16" />
        <div className="p-4">
          <h2 className="break-words text-2xl font-bold leading-tight text-text">{r.title}</h2>
          <p className="mt-1 text-sm text-text-muted">{facts.join(" · ")}</p>
          <Button className="mt-4 w-full gap-2" onClick={onAdd}><CalendarPlus className="h-5 w-5" aria-hidden="true" />Add to a Shabbos meal</Button>
        </div>
      </Card>
      {r.from === "sample" && <p role="note" className="rounded-2xl border border-line bg-canvas px-4 py-3 text-sm text-text">This is a sample to show how the cookbook works. No one has cooked it yet.</p>}
      <Card aria-label="Ingredients" className="p-4">
        <h3 className="text-base font-bold text-text">Ingredients</h3>
        <ul className="mt-1 divide-y divide-line/60">{r.ingredients.map((i, n) => <li key={n} className="break-words py-2.5 text-base text-text">{i}</li>)}</ul>
      </Card>
      <Card aria-label="Steps" className="p-4">
        <h3 className="text-base font-bold text-text">Steps</h3>
        <ol className="mt-3 space-y-4">
          {r.steps.map((s, n) => <li key={n} className="flex gap-3 text-base leading-relaxed text-text"><span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-bold tabular-nums text-brand">{n + 1}</span><span className="min-w-0 break-words pt-0.5">{s}</span></li>)}
        </ol>
        {r.note && <p className="mt-4 whitespace-pre-line break-words rounded-2xl bg-accent-soft p-4 text-base text-text">{r.note}</p>}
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
