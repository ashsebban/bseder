"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { AddBox } from "@/components/ui/tick-list";

const IDEAS = ["Friend", "Relative", "Neighbor", "From shul", "Work"];
/** Tap the ones that fit, or type another. */
export function TagPicker({ value, used, onChange }: { value: string[]; /** The ones on other people. */ used: string[]; onChange: (tags: string[]) => void }) {
  const [own, setOwn] = useState<string[]>([]);
  const all = [...new Set([...IDEAS, ...used, ...value, ...own])];
  const toggle = (tag: string) => onChange(value.includes(tag) ? value.filter(t => t !== tag) : [...value, tag].slice(0, 12));
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-text">Tags</legend>
      <div className="mt-1 flex flex-wrap gap-2">
        {all.map(tag => <button key={tag} type="button" aria-pressed={value.includes(tag)} onClick={() => toggle(tag)} className={cn("min-h-11 rounded-full border px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", value.includes(tag) ? "border-brand bg-brand-soft text-brand" : "border-line bg-surface text-text-muted")}>{tag}</button>)}
      </div>
      <AddBox label="Your own tag" placeholder="Your own tag" maxLength={24} full={value.length >= 12} onAdd={text => {
        const same = all.find(t => t.toLowerCase() === text.toLowerCase()) ?? text;
        setOwn([...own, same]);
        if (!value.includes(same)) onChange([...value, same]);
      }} />
    </fieldset>
  );
}
