"use client";

import { useState } from "react";
import { Plus, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { RemoveButton } from "@/components/ui/tick-list";
import type { Family, Person } from "../lib/person";
import { Face } from "./face";
import { Stepper } from "./stepper";

/** "Doe family" for John Doe, and "Rivky’s family" when there is only a first name. */
const familyName = (name: string) => { const parts = name.trim().split(/\s+/); return parts.length > 1 ? `${parts.at(-1)} family` : `${parts[0]}’s family`; };
type Member = Pick<Person, "id" | "name" | "photo" | "avatar" | "joined">;
interface Props { person: Person; family?: Family; people: readonly Person[]; onSave: (family: Family, members: { id: string; name: string }[]) => Promise<boolean>; onClose: () => void }

/** Who is in a family: the ones with a card, and a number for everyone. A new card takes one of the places already counted. */
export function FamilySheet({ person, family, people, onSave, onClose }: Props) {
  const [members, setMembers] = useState<Member[]>(() => family ? people.filter(p => p.family === family.id) : [person]);
  const [name, setName] = useState(family?.name ?? familyName(person.name));
  const [size, setSize] = useState(family?.size ?? 2);
  const [words, setWords] = useState("");
  const [state, setState] = useState<"" | "saving" | "failed">("");
  const total = Math.max(size, members.length), left = total - members.length, typed = words.trim();
  const matches = typed ? people.filter(p => !members.some(m => m.id === p.id) && p.name.toLowerCase().includes(typed.toLowerCase())).slice(0, 4) : [];
  const add = (m: Member) => { setMembers([...members, m]); setWords(""); };
  const addNew = () => { if (typed) add({ id: crypto.randomUUID(), name: typed, photo: "", avatar: null, joined: false }); };
  async function save() {
    setState("saving");
    if (await onSave({ id: family?.id ?? crypto.randomUUID(), name: name.trim() || "Family", size: total }, members.map(({ id, name }) => ({ id, name })))) onClose(); else setState("failed");
  }
  const line = "flex min-h-12 w-full items-center gap-3 rounded-lg text-left text-base text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";
  return (
    <ResponsiveDialog open onClose={onClose} title="Family" footer={<>
      {state === "failed" && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">That didn’t save. Try again.</p>}
      <Button className="w-full" disabled={state === "saving" || !members.length} onClick={save}>{state === "saving" ? "Saving…" : "Save family"}</Button>
    </>}>
      <div className="space-y-5">
        <input aria-label="Family name" maxLength={120} value={name} onChange={e => setName(e.target.value)} className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base font-semibold text-text focus:outline-none focus:ring-2 focus:ring-brand" />
        <Stepper label="How many in all" hint={left ? `${members.length} by name, and ${left} more such as children` : "Everyone is here by name"} value={total} min={members.length || 1} max={30} onChange={setSize} />
        <div>
          <ul className="divide-y divide-line/60">{members.map(m => <li key={m.id} className="flex items-center gap-3 py-1"><Face person={m} /><span className="min-w-0 flex-1 break-words text-base text-text">{m.name}</span><RemoveButton what={m.name} onClick={() => setMembers(members.filter(x => x.id !== m.id))} /></li>)}</ul>
          <form className="flex min-h-12 items-center gap-3" onSubmit={e => { e.preventDefault(); addNew(); }}>
            <span className="flex w-10 shrink-0 justify-center"><UserPlus className="h-5 w-5 text-brand" aria-hidden="true" /></span>
            <input aria-label="Add someone to the family" placeholder="Add someone by name" maxLength={120} autoComplete="off" value={words} onChange={e => setWords(e.target.value)} className="min-h-11 min-w-0 flex-1 bg-transparent text-base text-text placeholder:text-text-muted focus:outline-none" />
          </form>
          {typed && <ul>
            {matches.map(p => <li key={p.id}><button type="button" className={line} onClick={() => add(p)}><Face person={p} /><span className="min-w-0 flex-1 break-words">{p.name}</span><span className="text-sm text-text-muted">In People</span></button></li>)}
            <li><button type="button" className={line} onClick={addNew}><span className="flex w-10 justify-center"><Plus className="h-5 w-5 text-brand" aria-hidden="true" /></span><span className="min-w-0 break-words font-semibold text-brand">Add {typed} as someone new</span></button></li>
          </ul>}
        </div>
      </div>
    </ResponsiveDialog>
  );
}
