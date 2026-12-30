"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { RemoveButton } from "@/components/ui/tick-list";
import type { Family, Person } from "../lib/person";
import { PeoplePicker } from "./people-picker";
import { AddCircle, PersonRow } from "./person-row";
import { Stepper } from "./stepper";

/** "Doe family" for John Doe, and "Rivky’s family" when there is only a first name. */
const familyName = (name: string) => { const parts = name.trim().split(/\s+/); return parts.length > 1 ? `${parts.at(-1)} family` : `${parts[0]}’s family`; };
type Member = Pick<Person, "id" | "name" | "photo" | "avatar">;
interface Props { person: Person; family?: Family; people: readonly Person[]; onOpen: (id: string) => void; onSave: (family: Family, members: { id: string; name: string }[]) => Promise<boolean>; onClose: () => void }

/** Who is in a family: the ones with a card, and a number for everyone. A new card takes one of the places already counted. */
export function FamilySheet({ person, family, people, onOpen, onSave, onClose }: Props) {
  const [members, setMembers] = useState<Member[]>(() => family ? people.filter(p => p.family === family.id) : [person]);
  const [name, setName] = useState(family?.name ?? familyName(person.name));
  const [size, setSize] = useState(family?.size ?? 2);
  const [state, setState] = useState<"" | "saving" | "failed">("");
  const total = Math.max(size, members.length), left = total - members.length;
  const [isPicking, setPicking] = useState(false);
  const add = (m: Member) => { setMembers([...members, m]); setPicking(false); };
  /** Going to someone's card leaves this sheet, so only while there is nothing to lose. */
  const isSaved = !!family && name === family.name && size === family.size && members.every(m => people.some(p => p.id === m.id && p.family === family.id));
  async function save() {
    setState("saving");
    if (await onSave({ id: family?.id ?? crypto.randomUUID(), name: name.trim() || "Family", size: total }, members.map(({ id, name }) => ({ id, name })))) onClose(); else setState("failed");
  }
  return <>
    <ResponsiveDialog open onClose={onClose} title="Family" footer={<>
      {state === "failed" && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">That didn’t save. Try again.</p>}
      <Button className="w-full" disabled={state === "saving" || !members.length} onClick={save}>{state === "saving" ? "Saving…" : "Save family"}</Button>
    </>}>
      <div className="space-y-5">
        <input aria-label="Family name" maxLength={120} value={name} onChange={e => setName(e.target.value)} className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base font-semibold text-text focus:outline-none focus:ring-2 focus:ring-brand" />
        <Stepper label="How many in all" hint={left ? `${left} without a name here, such as children` : "Everyone is here by name"} value={total} min={members.length || 1} max={30} onChange={setSize} />
        <ul>
          {members.map(m => <PersonRow key={m.id} person={m} onClick={isSaved && m.id !== person.id ? () => { onClose(); onOpen(m.id); } : undefined} control={<RemoveButton what={m.name} onClick={() => setMembers(members.filter(x => x.id !== m.id))} />} />)}
          <PersonRow person={{ name: "Add someone" }} face={<AddCircle />} onClick={() => setPicking(true)} />
        </ul>
      </div>
    </ResponsiveDialog>
    {isPicking && <PeoplePicker title="Who’s in the family?" people={people.filter(p => !members.some(m => m.id === p.id))} onClose={() => setPicking(false)} onPick={add} onNew={name => add({ id: crypto.randomUUID(), name, photo: "", avatar: null })} />}
  </>;
}
