"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Chips } from "@/components/ui/chips";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { theirs } from "@/features/shabbos/lib/plan";
import type { DirectoryState } from "../lib/api";
import { about, guesses, keyOf, YOU, type Guess } from "../lib/guesses";

import { firstName, wordFor, type Kind } from "../lib/relations";
import { PersonRow, Tick } from "./person-row";

type Answer = Kind | "no";
/** What follows from what was just said. All of it is ticked, one tap adds it, and a wrong one is unticked and not suggested again. */
export function GuessSheet({ ids, directory, onClose }: { /** Whose card it is, and anyone just added to it. */ ids: readonly string[]; directory: DirectoryState; onClose: () => void }) {
  const people = directory.people!, all = about(guesses(people), ids);
  const [answers, setAnswers] = useState<ReadonlyMap<string, Answer>>(new Map());
  const [state, setState] = useState<"" | "saving" | "failed">("");
  const person = (id: string) => people.find(p => p.id === id)!;
  const answer = (g: Guess) => answers.get(keyOf(g)) ?? (g.or ? undefined : g.kind), say = (g: Guess, a: Answer) => setAnswers(now => new Map(now).set(keyOf(g), a));
  const said = all.filter(answer), count = said.filter(g => answer(g) !== "no").length;
  async function save() {
    setState("saving");
    const next = await directory.change({ action: "relate", ties: said.slice(0, 60).map(g => {
      const who = person(g.who), of = g.of === YOU ? undefined : person(g.of), a = answer(g)!;
      return { ...(of ? { of: of.id } : {}), who: { id: who.id, name: who.name }, kind: a === "no" ? null : a, gender: who.gender, together: !!of?.family && of.family === who.family, apart: a === "no" };
    }) });
    if (!next) return setState("failed");
    // One thing leads to another: his father's father is only known once his father is.
    const seen = new Set(all.map(keyOf));
    if (!about(guesses(next.people), ids).some(g => !seen.has(keyOf(g)))) return onClose();
    setAnswers(new Map()); setState("");
  }
  const whose = (g: Guess) => g.of === YOU ? "Your" : theirs(firstName(person(g.of).name));
  return (
    <ResponsiveDialog open onClose={onClose} title="That also means…" footer={<>
      {state === "failed" && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">That didn’t save. Try again.</p>}
      <Button className="w-full" disabled={!said.length || state === "saving"} onClick={save}>{state === "saving" ? "Saving…" : count > 1 ? `Yes, add ${count}` : count ? "Yes, add" : "Save"}</Button>
    </>}>
      <ul>{all.map(g => {
        const who = person(g.who), now = answer(g), word = (kind: Kind) => wordFor(kind, who.gender);
        if (!g.or) return <PersonRow key={keyOf(g)} person={who} about={`${whose(g)} ${word(g.kind).toLowerCase()}`} pressed={now !== "no"} end={<Tick on={now !== "no"} />} onClick={() => say(g, now === "no" ? g.kind : "no")} />;
        return [<PersonRow key={keyOf(g)} person={who} about={`${whose(g)} ${word(g.kind).toLowerCase()} or ${word(g.or).toLowerCase()}?`} />,
          <li key={keyOf(g) + " which"} className="border-b border-line/50 pb-3 pt-2 ps-[52px] last:border-0"><Chips label={`What is ${who.name}?`} value={now ?? ""} onChange={a => say(g, a as Answer)} options={[{ value: g.kind, label: word(g.kind) }, { value: g.or, label: word(g.or) }, { value: "no", label: "Neither" }]} /></li>];
      })}</ul>
    </ResponsiveDialog>
  );
}
