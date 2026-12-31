"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card as Box } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-bar";
import { Select } from "@/components/ui/select";
import { todayIso } from "@/lib/date";
import { thumbnail } from "../lib/api";
import { cardOf, STATUSES, type Card, type Person } from "../lib/person";
import { Face } from "./face";
import { Tags } from "./tag-sheet";

const field = "mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-line bg-surface px-3 py-2 text-base font-normal text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand";
const Label = ({ text, children }: { text: string; children: ReactNode }) => <label className="block text-sm font-semibold text-text">{text}{children}</label>;

interface Props { person: Person; usedTags: string[]; onSave: (card: Card) => Promise<boolean>; onRemove: () => Promise<boolean>; onClose: () => void }
export function PersonForm({ person, usedTags, onSave, onRemove, onClose }: Props) {
  const [card, setCard] = useState(() => cardOf(person));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [isRemoving, setRemoving] = useState(false);
  const set = (part: Partial<Card>) => setCard(now => ({ ...now, ...part }));
  const isConnected = person.learning.length > 0 || !!person.link;
  async function run(work: () => Promise<boolean>) {
    setBusy(true);
    setError("");
    if (!await work()) { setError("That didn’t save. Check your connection and try again."); setBusy(false); }
  }
  function save(e: FormEvent) {
    e.preventDefault();
    if (!card.name.trim()) return setError("They need a name.");
    void run(() => onSave(card));
  }
  return (
    <form onSubmit={save} className="mx-auto w-full max-w-2xl space-y-4">
      <PageHeader title={`Edit ${person.name}`} back={{ label: "Back without saving", onClick: onClose }}><Button type="submit" size="sm" disabled={busy}>Save</Button></PageHeader>
      {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
      <Box className="space-y-4 p-4">
        <div className="flex items-center gap-4">
          <Face person={{ name: card.name || person.name, photo: card.photo, avatar: person.avatar }} size="lg" />
          <label className="inline-flex min-h-11 cursor-pointer items-center rounded-lg text-sm font-semibold text-brand focus-within:ring-2 focus-within:ring-brand">
            {card.photo ? "Change photo" : "Add a photo"}
            <input type="file" className="sr-only" accept="image/*" disabled={busy} onChange={async e => {
              const file = e.target.files?.[0];
              if (!file) return;
              setError("");
              try { set({ photo: await thumbnail(file) }); } catch { setError("That picture didn’t open. Try another."); }
            }} />
          </label>
          {card.photo && <button type="button" className="min-h-11 text-sm font-semibold text-text-muted" onClick={() => set({ photo: "" })}>Clear photo</button>}
        </div>
        <Label text="Name"><input className={field} maxLength={120} autoComplete="off" value={card.name} onChange={e => set({ name: e.target.value })} /></Label>
        <Label text="Phone number"><input className={field} type="tel" autoComplete="off" maxLength={40} value={card.phone} onChange={e => set({ phone: e.target.value })} /></Label>
        <Label text="Address"><input className={field} autoComplete="off" maxLength={200} placeholder="For finding their house" value={card.address} onChange={e => set({ address: e.target.value })} /></Label>
        <Label text="City"><input className={field} autoComplete="off" maxLength={80} placeholder="Such as Brooklyn, NY" value={card.city} onChange={e => set({ city: e.target.value })} /></Label>
        <Tags value={card.tags} used={usedTags} onSet={(tag, on) => set({ tags: on ? [...card.tags, tag] : card.tags.filter(t => t !== tag) })} />
      </Box>
      <Box className="space-y-4 p-4">
        <Label text="Allergies"><textarea rows={2} className={field} maxLength={500} placeholder="Such as nuts or sesame" value={card.allergies} onChange={e => set({ allergies: e.target.value })} /></Label>
        <Label text="Notes"><textarea rows={3} className={field} maxLength={2000} placeholder="Foods they like, how you met" value={card.notes} onChange={e => set({ notes: e.target.value })} /></Label>
        {/* From before families: shown only where something was written. */}
        {person.status && <Label text="Relationship status"><Select wrapperClassName="mt-1" value={card.status} onChange={e => set({ status: e.target.value as Card["status"] })}>{STATUSES.map(s => <option key={s} value={s}>{s || "Not specified"}</option>)}</Select></Label>}
        {person.relationships && <Label text="How they’re connected"><input className={field} maxLength={300} placeholder="Such as Rivky’s cousin" value={card.relationships} onChange={e => set({ relationships: e.target.value })} /></Label>}
        <Label text="Last visit"><input type="date" className={field} max={todayIso()} value={card.visited} onChange={e => set({ visited: e.target.value })} /></Label>
        <p className="flex items-start gap-2 text-sm text-text-muted"><Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />Only you see this, except allergies and food needs: whoever plans Shabbos with you sees those for your guests.</p>
      </Box>
      <Button type="submit" className="w-full" disabled={busy}>Save</Button>
      {isRemoving ? (
        <Box className="space-y-3 p-4">
          <p className="text-sm text-text">{isConnected ? `Clear what you wrote about ${person.name}? They stay in People, because you ${person.learning.length ? "learn together" : person.shares ? "share a plan" : "are connected"}.` : `Remove ${person.name} and everything you wrote about them? Meals they were on keep their name.`}</p>
          <div className="flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onClick={() => setRemoving(false)}>Not now</Button><Button size="sm" variant="destructive" className="flex-1" disabled={busy} onClick={() => run(onRemove)}>{isConnected ? "Yes, clear it" : "Yes, remove"}</Button></div>
        </Box>
      ) : <button type="button" className="min-h-11 text-sm font-semibold text-destructive" onClick={() => setRemoving(true)}>{isConnected ? "Clear what I wrote" : "Remove from People"}</button>}
    </form>
  );
}
