"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InviteLink } from "@/components/ui/invite-link";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import type { DirectoryState } from "../lib/api";
import { GIVER, kidsWith, offerFor, ownKids } from "../lib/offer";
import type { Person } from "../lib/person";
import { CLOSEST, firstName, kidsText, ORDER, wordFor } from "../lib/relations";
import { KidsFace, PersonRow, Tick } from "./person-row";

/** Invites someone from their card. Once they are here it says who they really are, and offers a husband or wife the family, showing exactly what goes. */
export function ConnectSheet({ person: p, directory, onClose }: { person: Person; directory: DirectoryState; onClose: () => void }) {
  const [off, setOff] = useState<ReadonlySet<string>>(new Set());
  const [token, setToken] = useState("");
  const [state, setState] = useState<"" | "busy" | "failed">("");
  const name = firstName(p.name), offer = offerFor(p, directory.people!, directory.families, { name: "You", gender: "" }), kids = ownKids(offer);
  const flip = (id: string) => setOff(now => { const next = new Set(now); if (!next.delete(id)) next.add(id); return next; });
  const hasSpouse = offer.people.some(o => o.kind === "spouse" && !off.has(o.id)), isKids = kids > 0 && hasSpouse && !off.has("kids"), give = offer.people.map(o => o.id).filter(id => !off.has(id));
  async function run(body: Parameters<DirectoryState["change"]>[0]) {
    setState("busy");
    const next = await directory.change(body);
    if (!next) return setState("failed");
    setState("");
    if (next.token) setToken(next.token); else onClose();
  }
  if (token) return <ResponsiveDialog open onClose={onClose} title={`Send it to ${name}`}><InviteLink link={`${window.location.origin}/people/join#${token}`} text="Let’s connect on Beseder, for Shabbos and learning" note={`Send it only to ${name}.`} /></ResponsiveDialog>;
  const isBusy = state === "busy", hasFamily = offer.people.length > 0;
  const row = (o: typeof offer.people[number]) => <PersonRow key={o.id} person={directory.people!.find(x => x.id === o.id) ?? { name: o.name }} about={(o.id === GIVER ? `${name}’s ${wordFor(o.kind, o.gender).toLowerCase()}` : wordFor(o.kind, o.gender)) + (kidsWith(offer, offer.people.indexOf(o)) ? `, and ${kidsText(kidsWith(offer, offer.people.indexOf(o)))}` : "")} pressed={!off.has(o.id)} end={<Tick on={!off.has(o.id)} />} onClick={() => flip(o.id)} />;
  const near = offer.people.filter(o => ORDER.indexOf(o.kind) < CLOSEST), wide = offer.people.filter(o => ORDER.indexOf(o.kind) >= CLOSEST);
  return (
    <ResponsiveDialog open onClose={onClose} title={p.connected ? `Connected with ${name}` : p.joined ? `${name} is on Beseder` : `Invite ${name} to Beseder`} footer={<>
      {state === "failed" && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">That didn’t work. Try again.</p>}
      <div className="flex gap-2">
        {p.invited ? <Button variant="secondary" className="flex-1" disabled={isBusy} onClick={() => run({ action: "uninvite", id: p.id })}>{p.joined ? "Take it back" : "Cancel invite"}</Button>
          : p.connected && <Button variant="secondary" className="flex-1" disabled={isBusy} onClick={() => run({ action: "disconnect", id: p.id })}>Disconnect</Button>}
        {p.joined ? hasFamily && !p.invited && <Button className="flex-1" disabled={isBusy || !give.length} onClick={() => run({ action: "offer", id: p.id, give, kids: isKids })}>Offer it</Button>
          : <Button className="flex-1" disabled={isBusy} onClick={() => run({ action: "invite", id: p.id })}>{p.invited ? "New link" : "Make the invite"}</Button>}
      </div>
    </>}>
      {p.joinedAs && <p className="mb-3 text-base text-text">Joined as <strong>{p.joinedAs}</strong>.{p.connected && " If that isn’t who you meant, disconnect."}</p>}
      {p.joined && <p className="mb-3 text-base text-text">{name} can’t see this card or anything you write on it{p.shares ? ", except allergies and food needs if they’re a guest on the plan you share" : ""}.</p>}
      {p.invited && <p className="mb-3 text-base text-text">{p.joined ? `You offered to fill in the family. It’s waiting in ${name}’s People, so let them know.` : "You made a link that hasn’t been used. A new one replaces it."}</p>}
      {p.joined && hasFamily && !p.invited ? <>
        <p className="text-base text-text">We’ll offer to fill in the family for {name}, to save typing. Untick anyone you’d rather leave out.</p>
        <ul className="mt-2">
          {near.map(row)}
          {kids > 0 && hasSpouse && <PersonRow person={{ name: kidsText(kids) }} face={<KidsFace count={kids} />} about="Only how many" pressed={isKids} end={<Tick on={isKids} />} onClick={() => flip("kids")} />}
        </ul>
        {wide.length > 0 && <><h3 className="pt-3 text-xs font-semibold text-text-muted">In-laws and wider family</h3><ul>{wide.map(row)}</ul></>}
        <p className="mt-3 flex items-start gap-2 text-sm text-text-muted"><Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />Only names, how they’re related, and how many kids. Never your notes, tags, or anyone’s phone number, address or allergies.</p>
      </> : !p.joined && <p className="text-base text-text">You’ll see each other’s name and picture, and nothing else.{hasFamily && ` After ${name} joins, come back to this card and you can offer to fill in the family.`}</p>}
    </ResponsiveDialog>
  );
}
