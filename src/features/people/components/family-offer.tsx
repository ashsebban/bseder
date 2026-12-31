"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import type { DirectoryState } from "../lib/api";
import { kidsWith, ownKids } from "../lib/offer";
import { CLOSEST, firstName, kidsText, ORDER, wordFor, type Gender, type Kind } from "../lib/relations";
import { KidsFace, PersonRow, Tick } from "./person-row";
import { RelationSheet } from "./relation-sheet";

/** For a husband or wife: asks first, and only then shows the names. Nothing is added until they say so. */
export function FamilyOffer({ offer, onAnswer, onLater: later }: { offer: NonNullable<DirectoryState["offer"]>; onAnswer: DirectoryState["change"]; onLater: () => void }) {
  const [step, setStep] = useState<"ask" | "list">("ask");
  const [off, setOff] = useState<ReadonlySet<number>>(() => new Set(offer.people.flatMap((o, at) => o.isUnsure ? [at] : []))), [hasKids, setKids] = useState(true);
  const [words, setWords] = useState<ReadonlyMap<number, { kind: Kind; gender: Gender }>>(new Map()), [fixing, setFixing] = useState<number | null>(null);
  const [state, setState] = useState<"" | "busy" | "failed">("");
  const theirKids = ownKids(offer), from = firstName(offer.from), wordOf = (at: number) => words.get(at) ?? offer.people[at]!, kept = offer.people.map((_, at) => at).filter(at => !off.has(at));
  const isKids = theirKids > 0 && hasKids && kept.some(at => wordOf(at).kind === "spouse");
  async function answer(keep: number[]) {
    setState("busy");
    if (!await onAnswer({ action: "answer", id: offer.id, keep: keep.map(at => ({ at, kind: wordOf(at).kind, gender: wordOf(at).gender })), kids: keep.length > 0 && isKids })) setState("failed");
  }
  const failed = state === "failed" && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">That didn’t save. Try again.</p>, isBusy = state === "busy";
  if (step === "ask") return (
    <ResponsiveDialog open onClose={later} title="Want help filling in your family?" footer={<>{failed}<div className="flex gap-2"><Button variant="secondary" className="flex-1" disabled={isBusy} onClick={() => answer([])}>No thanks</Button><Button className="flex-1" onClick={() => setStep("list")}>Show me</Button></div></>}>
      <p className="text-base text-text">{from} can save you some typing. You choose what to keep.</p>
    </ResponsiveDialog>
  );
  const f = fixing === null ? undefined : { at: fixing, name: offer.people[fixing]!.name, ...wordOf(fixing) };
  const noteOn = (at: number) => { const o = offer.people[at]!, n = kidsWith(offer, at); return o.here ? (o.isUnsure ? "Already in your People. Tick if it’s the same person" : "Already in your People") : o.isUnsure ? `You already have a ${wordFor(o.kind, o.gender).toLowerCase()} here` : n ? `and ${kidsText(n)}` : ""; };
  const places = offer.people.map((_, at) => at), isNear = (at: number) => ORDER.indexOf(offer.people[at]!.kind) < CLOSEST;
  const row = (at: number) => { const o = offer.people[at]!; const on = !off.has(at), w = wordOf(at), word = wordFor(w.kind, w.gender); return <PersonRow key={at} person={{ name: o.name }} about={noteOn(at)} pressed={on} onClick={() => setOff(now => { const next = new Set(now); if (!next.delete(at)) next.add(at); return next; })} end={<Tick on={on} />}
          control={<button type="button" aria-label={`${o.name}: ${word}`} onClick={() => setFixing(at)} className="ms-3 inline-flex min-h-9 items-center rounded-full border border-line px-3 text-sm font-semibold text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">{word}</button>} />; };
  return <>
    <ResponsiveDialog open={!f} onClose={later} title="Is this your family?" footer={<>{failed}<Button className="w-full" disabled={isBusy} onClick={() => answer(kept)}>{isBusy ? "Saving…" : !kept.length ? "Keep nobody" : off.size ? `Keep ${kept.length}` : "Yes, keep them all"}</Button></>}>
      <p className="text-sm text-text-muted">Tap a word to fix it. What you keep is yours, and {from} won’t see what you change.</p>
      <ul className="mt-2">
        {places.filter(isNear).map(row)}
        {theirKids > 0 && kept.some(at => wordOf(at).kind === "spouse") && <PersonRow person={{ name: kidsText(theirKids) }} face={<KidsFace count={theirKids} />} pressed={isKids} end={<Tick on={isKids} />} onClick={() => setKids(!hasKids)} />}
      </ul>
      {!places.every(isNear) && <><h3 className="pt-3 text-xs font-semibold text-text-muted">In-laws and wider family</h3><ul>{places.filter(at => !isNear(at)).map(row)}</ul></>}
    </ResponsiveDialog>
    {f && <RelationSheet who={{ id: String(f.at), name: f.name, gender: f.gender }} now={{ kind: f.kind, together: false }} onClose={() => setFixing(null)}
      onSave={async (kind, gender) => { if (kind) setWords(now => new Map(now).set(f.at, { kind, gender })); else setOff(now => new Set(now).add(f.at)); setFixing(null); return true; }} />}
  </>;
}
