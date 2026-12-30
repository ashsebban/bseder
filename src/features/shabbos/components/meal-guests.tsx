import { useState } from "react";
import { useRouter } from "next/navigation";
import { DoorOpen, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Face } from "@/features/people/components/face";
import { PeoplePicker } from "@/features/people/components/people-picker";
import { Stepper } from "@/features/people/components/stepper";
import { useDirectory } from "@/features/people/lib/api";
import { blank, visitNote, invite, personFor } from "@/features/people/lib/person";
import { headcount, type Invited } from "../lib/plan";

interface Props { mealId: string; guests: Invited[]; fresh: ReadonlySet<string>; onChange: (guests: Invited[]) => void; /** They are eating at someone's house instead. */ onHost: (host: { id: string; name: string }) => void; onRemove: (id: string) => void }
const MOST = 60;
const spot = "flex w-[60px] shrink-0 flex-col items-center gap-1 rounded-lg text-xs font-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";

/** Who's coming to a meal: faces in a row, and + to change it. They come from People, and what is written about them stays there. */
export function MealGuests({ mealId, guests, fresh, onChange, onHost, onRemove }: Props) {
  const router = useRouter();
  const { people, families, failed, load, change } = useDirectory();
  const [isPicking, setPicking] = useState(false);
  const [isGoing, setGoing] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [problem, setProblem] = useState("");
  const personOf = (id: string) => personFor(people ?? [], id);
  const open = guests.find(g => g.id === openId), about = open && personOf(open.id);
  const isComing = (id: string) => guests.some(g => g.id === id || personOf(g.id)?.id === id);
  const total = headcount(guests);
  // Someone typed a moment ago isn't in People until the plan is saved. They still belong in the list.
  const everyone = people && [...people, ...guests.filter(g => !personOf(g.id)).map(g => ({ ...blank(g.id, g.name), family: "", also: [], learning: [], avatar: null, joined: false, shares: "", last: "", times: 0, coming: "", lastHosted: "", hosted: 0, going: "" }))];
  const close = () => { setOpenId(null); setProblem(""); };
  /** The first visit to a card for a name typed just now makes the card. */
  async function openCard() {
    if (!open) return;
    if (!about && !await change({ action: "save", card: blank(open.id, open.name) })) return setProblem("Their card didn’t open. Try again.");
    router.push(`/people?who=${encodeURIComponent(about?.id ?? open.id)}&meal=${mealId}`);
  }
  return (
    <section aria-label="Who’s coming">
      <div className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-3 py-1">
        <button type="button" aria-label="Add guests" onClick={() => setPicking(true)} className={spot + " font-semibold text-brand"}><span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-dashed border-line-strong"><Plus className="h-5 w-5" /></span>{guests.length ? "Add" : "Guests"}</button>
        {!guests.length && <button type="button" aria-label="Eating out" onClick={() => setGoing(true)} className={spot + " font-semibold text-brand"}><span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-dashed border-line-strong"><DoorOpen className="h-5 w-5" /></span>Eating out</button>}
        {guests.map(g => {
          const p = personOf(g.id);
          return <button type="button" key={g.id} aria-label={g.name + (g.others ? ` and ${g.others} more` : "") + (p?.allergies ? ", has allergies" : "")} onClick={() => setOpenId(g.id)} className={spot + " relative"}>
            <Face person={p ?? g} plus={g.others} className={"!h-12 !w-12" + (fresh.has(g.id) ? " ring-2 ring-info" : "")} />
            {p?.allergies && <span aria-hidden="true" className="absolute -top-0.5 right-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 border-surface bg-destructive text-[11px] font-bold leading-none text-surface">!</span>}
            <span aria-hidden="true" className="w-full truncate text-center">{g.name.split(" ")[0]}</span>
          </button>;
        })}
      </div>
      {isPicking && <PeoplePicker title="Who’s coming?" people={everyone} families={families} failed={failed} onRetry={load} onClose={() => setPicking(false)}
        onNew={name => { if (guests.length < MOST) onChange([...guests, { id: crypto.randomUUID(), name }]); }}
        several={{ isMeal: true, isOn: isComing, done: total ? `Done, ${total} ${total === 1 ? "guest" : "guests"}` : "Done", onSet: (picked, on, others) => {
          if (!on) return onChange(guests.filter(g => !picked.some(p => p.id === g.id || p.also.includes(g.id))));
          const next = invite(guests, picked, others);
          if (next.length <= MOST) onChange(next);
        } }} />}
      {isGoing && <PeoplePicker title="Where are you eating?" people={people} failed={failed} onRetry={load} isHosts onClose={() => setGoing(false)} onPick={p => onHost({ id: p.id, name: p.name })} onNew={name => onHost({ id: crypto.randomUUID(), name })} />}
      {open && <ResponsiveDialog open title={open.name} onClose={close}>
        <div className="space-y-5">
          {about && (visitNote(about) || about.notes) && <div className="space-y-1">
            {visitNote(about) && <p className={"whitespace-pre-line break-words text-base font-semibold " + (about.allergies ? "text-destructive" : "text-text")}>{visitNote(about)}</p>}
            {about.notes && <p className="whitespace-pre-line break-words text-base text-text">{about.notes}</p>}
          </div>}
          <Stepper label="More with them" hint="Such as children" value={open.others ?? 0} min={0} max={30} onChange={n => onChange(guests.map(g => g.id === open.id ? { id: g.id, name: g.name, ...(n ? { others: n } : {}) } : g))} />
          {problem && <p role="alert" className="text-sm font-semibold text-destructive">{problem}</p>}
          <div className="flex gap-2"><Button variant="secondary" className="flex-1" aria-label={`Open ${open.name}’s card`} onClick={openCard}>Open card</Button>
            <Button variant="secondary" className="flex-1 text-destructive" aria-label="Remove from this meal" onClick={() => { onRemove(open.id); close(); }}>Remove</Button></div>
        </div>
      </ResponsiveDialog>}
    </section>
  );
}
