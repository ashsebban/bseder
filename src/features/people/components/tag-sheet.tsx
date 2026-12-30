"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Check, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { cn } from "@/lib/cn";
import { isGiven, MAX_TAGS, QUICK_TAGS, spelled, tagGroups } from "../lib/tags";
import { tagIcon } from "./tag-icon";

function TagButton({ tag, on, disabled, onClick }: { tag: string; on: boolean; disabled?: boolean; onClick: () => void }) {
  const Icon = tagIcon(tag);
  return (
    <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick}
      className={cn("inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-40 motion-reduce:transition-none motion-reduce:active:scale-100", on ? "border-brand bg-brand-soft text-text" : "border-line bg-surface text-text-muted")}>
      {on ? <Check className="h-4 w-4 text-brand" strokeWidth={3} aria-hidden="true" /> : <Icon className="h-4 w-4 text-info" aria-hidden="true" />}{tag}
    </button>
  );
}

interface SheetProps { title: string; value?: readonly string[]; /** Tags on anyone, so theirs are offered again. */ used: readonly string[]; /** Tapped. Answer false if it didn't save, and it goes back. */ onSet: (tag: string, on: boolean) => void | Promise<boolean>; onClose: () => void; /** For choosing one tag, without a Done. */ isOne?: boolean }
/** Every tag there is, and a box to find one or make a new one. Shown over whatever opened it. */
export function TagSheet({ title, value = [], used, onSet, onClose, isOne }: SheetProps) {
  const [on, setOn] = useState<readonly string[]>(value);
  const [words, setWords] = useState("");
  const [note, setNote] = useState("");
  const typed = words.trim(), all = [...used, ...on], groups = tagGroups(all, words), exists = groups.some(g => g.tags.some(t => t.toLowerCase() === typed.toLowerCase()));
  async function set(raw: string) {
    const tag = spelled(raw, all), isOn = on.includes(tag);
    if (isGiven(tag)) return setNote(`Beseder adds “${tag}” by itself.`);
    if (!isOn && on.length >= MAX_TAGS) return setNote(`${MAX_TAGS} tags is the most for one person.`);
    setNote("");
    setWords("");
    setOn(now => isOn ? now.filter(t => t !== tag) : [...now, tag]);
    if (await onSet(tag, !isOn) === false) { setOn(now => isOn ? [...now, tag] : now.filter(t => t !== tag)); setNote("That didn’t save. Try again."); }
  }
  return createPortal(
    <ResponsiveDialog open onClose={onClose} title={title} footer={!isOne && <Button className="w-full" onClick={onClose}>Done</Button>}>
      {/* What happens here stays here: this can be open over a form of its own. */}
      <form role="search" onSubmit={e => { e.preventDefault(); e.stopPropagation(); if (typed) void set(typed); }} className="flex min-h-11 items-center gap-2 rounded-lg bg-surfaceMuted px-3 focus-within:ring-2 focus-within:ring-brand">
        <Search className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />
        <input data-line aria-label="Find or make a tag" placeholder="Find one, or make your own" autoComplete="off" maxLength={24} enterKeyHint="done" value={words} onChange={e => { setWords(e.target.value); setNote(""); }} className="min-h-11 min-w-0 flex-1 bg-transparent text-base text-text placeholder:text-text-muted focus:outline-none" />
      </form>
      {note && <p role="status" className="mt-3 text-sm font-semibold text-text">{note}</p>}
      <div className="mt-4 min-h-[40vh] space-y-5">
        {typed && !exists && <button type="button" onClick={() => void set(typed)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-dashed border-line-strong px-3.5 text-sm font-semibold text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><Plus className="h-4 w-4" aria-hidden="true" />Make “{typed}”</button>}
        {groups.map(g => <section key={g.group} aria-label={g.group}><h3 className="mb-2 text-sm font-semibold text-text-muted">{g.group}</h3><div className="flex flex-wrap gap-2">{g.tags.map(t => <TagButton key={t} tag={t} on={on.includes(t)} onClick={() => void set(t)} />)}</div></section>)}
      </div>
    </ResponsiveDialog>, document.body);
}

/** In a form: the ones they have, a few likely ones, and the rest behind More. */
export function TagField({ value, used, onChange }: { value: string[]; used: readonly string[]; onChange: (tags: string[]) => void }) {
  const [isOpen, setOpen] = useState(false);
  const set = (tag: string, on: boolean) => onChange(on ? [...value, tag].slice(0, MAX_TAGS) : value.filter(t => t !== tag));
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-text">Tags</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {[...new Set([...value, ...QUICK_TAGS])].map(t => <TagButton key={t} tag={t} on={value.includes(t)} onClick={() => set(t, !value.includes(t))} />)}
        <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-dashed border-line-strong px-3.5 text-sm font-semibold text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><Plus className="h-4 w-4" aria-hidden="true" />More tags</button>
      </div>
      {isOpen && <TagSheet title="Tags" value={value} used={used} onSet={set} onClose={() => setOpen(false)} />}
    </fieldset>
  );
}
