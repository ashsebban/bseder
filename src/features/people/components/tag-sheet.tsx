"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { cn } from "@/lib/cn";
import { isGiven, MAX_TAGS, ownTags, spelled, TAG_IDEAS } from "../lib/tags";
import { tagIcon } from "./tag-icon";

function TagButton({ tag, on, onClick }: { tag: string; on: boolean; onClick: () => void }) {
  const Icon = tagIcon(tag);
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cn("inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand motion-reduce:transition-none motion-reduce:active:scale-100", on ? "border-brand bg-brand-soft text-text" : "border-line bg-surface text-text-muted")}>
      {on ? <Check className="h-4 w-4 text-brand" strokeWidth={3} aria-hidden="true" /> : <Icon className="h-4 w-4 text-info" aria-hidden="true" />}{tag}
    </button>
  );
}

interface TagsProps { value: readonly string[]; /** Tags on anyone, so the ones people made are offered again. */ used: readonly string[]; onSet: (tag: string, on: boolean) => void }
/** The few tags there are, their own, and a box to make another. In a form or in a sheet. */
export function Tags({ value, used, onSet }: TagsProps) {
  const [words, setWords] = useState("");
  const [note, setNote] = useState("");
  const all = [...used, ...value], own = ownTags(all);
  function set(raw: string) {
    const tag = spelled(raw, all), isOn = value.includes(tag);
    if (isGiven(tag)) return setNote(`Beseder adds “${tag}” by itself.`);
    if (!isOn && value.length >= MAX_TAGS) return setNote(`${MAX_TAGS} tags is the most for one person.`);
    setNote("");
    onSet(tag, !isOn);
  }
  const make = () => { if (!words.trim()) return; if (!value.includes(spelled(words, all))) set(words); setWords(""); };
  return (
    <div className="space-y-4">
      {[...TAG_IDEAS, ...(own.length ? [{ group: "Yours", tags: own }] : [])].map(g => (
        <section key={g.group} aria-label={g.group}><h3 className="mb-2 text-sm font-semibold text-text-muted">{g.group}</h3>
          <div className="flex flex-wrap gap-2">{g.tags.map(t => <TagButton key={t} tag={t} on={value.includes(t)} onClick={() => set(t)} />)}</div></section>
      ))}
      <div className="flex gap-2">
        <input aria-label="Your own tag" placeholder="Your own tag" autoComplete="off" maxLength={24} enterKeyHint="done" value={words} onChange={e => { setWords(e.target.value); setNote(""); }} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); make(); } }}
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-base text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand" />
        <Button variant="secondary" size="sm" disabled={!words.trim()} onClick={make}>Add</Button>
      </div>
      {note && <p role="status" className="text-sm font-semibold text-text">{note}</p>}
    </div>
  );
}

/** One person's tags, saved as they are tapped. */
export function TagSheet({ title, value: start, used, onSet, onClose }: { title: string; value: readonly string[]; used: readonly string[]; /** Answers false if it didn't save, and the tag goes back. */ onSet: (tag: string, on: boolean) => Promise<boolean>; onClose: () => void }) {
  const [value, setValue] = useState(start);
  const [failed, setFailed] = useState(false);
  const put = (tag: string, on: boolean) => setValue(now => on ? [...now, tag] : now.filter(t => t !== tag));
  async function set(tag: string, on: boolean) {
    put(tag, on);
    const saved = await onSet(tag, on);
    setFailed(!saved);
    if (!saved) put(tag, !on);
  }
  return (
    <ResponsiveDialog open onClose={onClose} title={title} footer={<>{failed && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">That didn’t save. Try again.</p>}<Button className="w-full" onClick={onClose}>Done</Button></>}>
      <Tags value={value} used={used} onSet={(tag, on) => void set(tag, on)} />
    </ResponsiveDialog>
  );
}
