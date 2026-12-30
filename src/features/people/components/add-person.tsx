"use client";

import { useState } from "react";
import { Plus, UserPlus } from "lucide-react";
import { named, tagsOf, type Person } from "../lib/person";
import { Face } from "./face";

const line = "flex min-h-12 w-full items-center gap-3 rounded-lg text-left text-base text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";

/** The people whose name fits what is being typed, so nobody is added twice. */
export function Matches({ people, words, onPick }: { people: readonly Person[]; words: string; onPick: (person: Person) => void }) {
  const typed = words.trim().toLowerCase(), found = typed ? people.filter(p => p.name.toLowerCase().includes(typed)).slice(0, 4) : [];
  if (!found.length) return null;
  return <ul aria-label="In your People">{found.map(p => <li key={p.id}><button type="button" className={line} onClick={() => onPick(p)}><Face person={p} /><span className="min-w-0 flex-1 break-words">{p.name}</span><span className="max-w-[45%] truncate text-sm text-text-muted">{tagsOf(p)[0] ?? "In People"}</span></button></li>)}</ul>;
}

/** The one way to put a person on something: type a name, then tap someone you have or add someone new. */
export function AddPerson({ label, placeholder, people, onPick, onNew }: { label: string; placeholder: string; /** The ones who aren't on it yet. */ people: readonly Person[]; onPick: (person: Person) => void; onNew: (name: string) => void }) {
  const [words, setWords] = useState("");
  const typed = words.trim();
  const pick = (p: Person) => { onPick(p); setWords(""); };
  const addNew = () => { if (typed) { onNew(typed); setWords(""); } };
  return (
    <div>
      <form className="flex min-h-12 items-center gap-3" onSubmit={e => { e.preventDefault(); const known = named(people, typed); if (known) pick(known); else addNew(); }}>
        <span className="flex w-10 shrink-0 justify-center"><UserPlus className="h-5 w-5 text-brand" aria-hidden="true" /></span>
        <input aria-label={label} placeholder={placeholder} maxLength={120} autoComplete="off" enterKeyHint="done" value={words} onChange={e => setWords(e.target.value)} className="min-h-11 min-w-0 flex-1 rounded-lg bg-transparent text-base text-text placeholder:text-text-muted focus:outline-none" />
      </form>
      <Matches people={people} words={words} onPick={pick} />
      {typed && <button type="button" className={line} onClick={addNew}><span className="flex w-10 justify-center"><Plus className="h-5 w-5 text-brand" aria-hidden="true" /></span><span className="min-w-0 break-words font-semibold text-brand">Add {typed} as someone new</span></button>}
    </div>
  );
}
