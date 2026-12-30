"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/cn";
import { theirs } from "@/features/shabbos/lib/plan";
import type { Person } from "../lib/person";
import { choices, firstName, isTogether, type Choice, type Gender, type Kind } from "../lib/relations";

interface Props {
  who: Pick<Person, "id" | "name" | "gender">;
  /** Whose relative. Left out: yours. */
  of?: Pick<Person, "name" | "gender">;
  now?: { kind: Kind | null; together: boolean };
  isMarried?: boolean;
  onSave: (kind: Kind | null, gender: Gender, together: boolean) => Promise<boolean>; // closes this when it saved
  onClose: () => void;
}
/** "Aaron is Asher's…". One word, and whether they come together, which are not the same thing. */
export function RelationSheet({ who, of, now, isMarried, onSave, onClose }: Props) {
  const [choice, setChoice] = useState<Pick<Choice, "kind" | "gender"> | null>(now?.kind ? { kind: now.kind, gender: who.gender } : null);
  const [together, setTogether] = useState<boolean | null>(now ? now.together : null);
  const all = choices({ gender: now?.kind ? "" : who.gender, other: of?.gender ?? "", isMarried });
  const [isMore, setMore] = useState(!!now?.kind && !all.first.some(c => c.kind === now.kind) && now.kind !== "spouse");
  const [state, setState] = useState<"" | "saving" | "failed">("");
  const comes = together ?? (choice ? isTogether(choice.kind) : false), name = firstName(who.name);
  async function save(kind: Kind | null, gender: Gender, isTogether: boolean) {
    setState("saving");
    if (!await onSave(kind, gender, isTogether)) setState("failed");
  }
  const word = (c: Choice) => { const on = choice?.kind === c.kind && (choice.gender === c.gender || !c.gender); return <button key={c.word} type="button" aria-pressed={on} onClick={() => setChoice(c)} className={cn("min-h-11 rounded-full border px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", on ? "border-brand bg-brand-soft text-text" : "border-line bg-surface text-text-muted")}>{c.word}</button>; };
  return (
    <ResponsiveDialog open onClose={onClose} title={`${name} is ${of ? theirs(firstName(of.name)) : "your"}…`} footer={<>
      {state === "failed" && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">That didn’t save. Try again.</p>}
      <div className="flex gap-2">
        {now?.kind && <Button variant="secondary" className="flex-1" disabled={state === "saving"} onClick={() => save(null, "", false)}>Not related</Button>}
        <Button className="flex-1" disabled={(!choice && !now) || state === "saving"} onClick={() => save(choice?.kind ?? null, choice?.gender ?? "", comes)}>{state === "saving" ? "Saving…" : "Save"}</Button>
      </div>
    </>}>
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">{all.first.map(word)}{!isMore && <button type="button" onClick={() => setMore(true)} className="min-h-11 rounded-full px-3 text-sm font-semibold text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">More</button>}</div>
        {isMore && all.more.map(g => <section key={g.title} aria-label={g.title}><h3 className="mb-2 text-sm font-semibold text-text-muted">{g.title}</h3><div className="flex flex-wrap gap-2">{g.words.map(word)}</div></section>)}
        {of && (choice || now) && <label className="flex min-h-12 cursor-pointer items-center gap-3 border-t border-line/60 pt-4"><span className="min-w-0 flex-1"><span className="block text-base font-semibold text-text">They come together</span><span className="block text-sm text-text-muted">{comes ? `Inviting ${firstName(of.name)} brings ${name} too` : `${name} is only invited by name`}</span></span><Switch checked={comes} onCheckedChange={setTogether} /></label>}
      </div>
    </ResponsiveDialog>
  );
}
