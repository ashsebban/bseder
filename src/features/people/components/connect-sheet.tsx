"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InviteLink } from "@/components/ui/invite-link";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import type { DirectoryState } from "../lib/api";
import { GIVER, offerFor } from "../lib/offer";
import type { Person } from "../lib/person";
import { firstName, kidsText, wordFor } from "../lib/relations";
import { KidsFace, PersonRow, Tick } from "./person-row";

/** Invites someone from their card, showing exactly what they will be offered. Or, once they joined, what it means and how to stop. */
export function ConnectSheet({ person: p, directory, onClose }: { person: Person; directory: DirectoryState; onClose: () => void }) {
  const [off, setOff] = useState<ReadonlySet<string>>(new Set());
  const [token, setToken] = useState("");
  const [state, setState] = useState<"" | "busy" | "failed">("");
  const name = firstName(p.name), offer = offerFor(p, directory.people!, directory.families, { name: "You", gender: "" });
  const flip = (id: string) => setOff(now => { const next = new Set(now); if (!next.delete(id)) next.add(id); return next; });
  const hasSpouse = offer.people.some(o => o.kind === "spouse" && !off.has(o.id)), isKids = offer.kids > 0 && hasSpouse && !off.has("kids");
  async function run(body: Parameters<DirectoryState["change"]>[0], isDone = true) {
    setState("busy");
    const next = await directory.change(body);
    if (!next) return setState("failed");
    setState("");
    if (next.token) setToken(next.token); else if (isDone) onClose();
  }
  const failed = state === "failed" && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">That didn’t work. Try again.</p>;
  if (p.connected) return (
    <ResponsiveDialog open onClose={onClose} title={`Connected with ${name}`} footer={<>{failed}<Button variant="secondary" className="w-full" disabled={state === "busy"} onClick={() => run({ action: "disconnect", id: p.id })}>Disconnect</Button></>}>
      <p className="text-base text-text">You see each other’s name and picture, and nothing else. {name} can’t see this card or anything you write on it.</p>
      <p className="mt-2 text-sm text-text-muted">If you disconnect, {name} stays in your People.</p>
    </ResponsiveDialog>
  );
  if (token) return <ResponsiveDialog open onClose={onClose} title={`Send it to ${name}`}><InviteLink link={`${window.location.origin}/people/join#${token}`} text="Let’s connect on Beseder, for Shabbos and learning" note={`Send it only to ${name}.`} /></ResponsiveDialog>;
  return (
    <ResponsiveDialog open onClose={onClose} title={`Invite ${name} to Beseder`} footer={<>
      {failed}
      <div className="flex gap-2">
        {p.invited && <Button variant="secondary" className="flex-1" disabled={state === "busy"} onClick={() => run({ action: "uninvite", id: p.id })}>Cancel invite</Button>}
        <Button className="flex-1" disabled={state === "busy"} onClick={() => run({ action: "invite", id: p.id, give: offer.people.map(o => o.id).filter(id => !off.has(id)), kids: isKids })}>{p.invited ? "New link" : "Make the invite"}</Button>
      </div>
    </>}>
      {p.invited && <p className="mb-3 text-sm text-text-muted">You made a link that hasn’t been used. A new one replaces it.</p>}
      {offer.people.length > 0 ? <>
        <p className="text-base text-text">We’ll offer to fill in {name}’s own family, to save typing. Untick anyone you’d rather leave out.</p>
        <ul className="mt-2">
          {offer.people.map(o => <PersonRow key={o.id} person={directory.people!.find(x => x.id === o.id) ?? { name: o.name }} about={o.id === GIVER ? `${name}’s ${wordFor(o.kind, o.gender).toLowerCase()}` : wordFor(o.kind, o.gender)} pressed={!off.has(o.id)} end={<Tick on={!off.has(o.id)} />} onClick={() => flip(o.id)} />)}
          {offer.kids > 0 && hasSpouse && <PersonRow person={{ name: kidsText(offer.kids) }} face={<KidsFace count={offer.kids} />} about="Only how many" pressed={isKids} end={<Tick on={isKids} />} onClick={() => flip("kids")} />}
        </ul>
        <p className="mt-3 flex items-start gap-2 text-sm text-text-muted"><Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />Only names and how they’re related. Never your notes, tags, or anyone’s phone number, address or allergies.</p>
      </> : <p className="text-base text-text">You’ll see each other’s name and picture, and nothing else.</p>}
    </ResponsiveDialog>
  );
}
