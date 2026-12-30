import { useState } from "react";
import { useRouter } from "next/navigation";
import { DoorOpen, MessageCircle, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Face } from "@/features/people/components/face";
import { PeoplePicker } from "@/features/people/components/people-picker";
import { Stepper } from "@/features/people/components/stepper";
import { useDirectory } from "@/features/people/lib/api";
import { blank, partyOf, personFor, setParty, stranger, visitNote, type Person } from "@/features/people/lib/person";
import { inviteLink } from "@/features/people/lib/invite";
import { firstName } from "@/features/people/lib/relations";
import { headcount, type Invited } from "../lib/plan";

interface Props { mealId: string; /** "Friday night" */ label: string; guests: Invited[]; fresh: ReadonlySet<string>; onChange: (guests: Invited[]) => void; /** They are eating at someone's house instead. */ onHost: (host: { id: string; name: string }) => void; onRemove: (id: string) => void }
const MOST = 60;
const spot = "flex w-[60px] shrink-0 flex-col items-center gap-1 rounded-lg text-xs font-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";

/** Who's coming to a meal: faces in a row, and + to change it. They come from People, and what is written about them stays there. */
export function MealGuests({ mealId, label, guests, fresh, onChange, onHost, onRemove }: Props) {
  const router = useRouter();
  const { people, families, failed, load, change } = useDirectory();
  const [isPicking, setPicking] = useState(false);
  const [isGoing, setGoing] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [problem, setProblem] = useState("");
  const personOf = (id: string) => personFor(people ?? [], id);
  const open = guests.find(g => g.id === openId), about = open && personOf(open.id);
  const total = headcount(guests);
  /** What the menu has to work around, right above it. */
  const diet = (p: Person) => ["Vegetarian", "Gluten free"].filter(t => p.tags.includes(t)).join(", ").toLowerCase();
  const eats = guests.flatMap(g => { const p = personOf(g.id); return p && (p.allergies || diet(p)) ? [p] : []; });
  // Someone typed a moment ago isn't in People until the plan is saved. They still belong in the list.
  const everyone = people && [...people, ...guests.filter(g => !personOf(g.id)).map(g => stranger(g.id, g.name))];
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
      {eats.length > 0 && <ul aria-label="What to know" className="mt-2 space-y-0.5 text-sm">{eats.map(p => <li key={p.id} className="break-words text-text-muted"><span className="font-semibold text-text">{firstName(p.name)}</span> {p.allergies && <span className="font-semibold text-destructive">allergic: {p.allergies}</span>}{p.allergies && diet(p) && ", "}{diet(p)}</li>)}</ul>}
      {isPicking && <PeoplePicker title="Who’s coming?" people={everyone} families={families} failed={failed} onRetry={load} onClose={() => setPicking(false)}
        onNew={name => { if (guests.length < MOST) onChange([...guests, { id: crypto.randomUUID(), name }]); }}
        party={{ done: total ? `Done, ${total} ${total === 1 ? "guest" : "guests"}` : "Done", of: household => partyOf(guests, household), onSet: (household, chosen, kids) => { const next = setParty(guests, household, chosen, kids); if (next.length <= MOST) onChange(next); } }} />}
      {isGoing && <PeoplePicker title="Where are you eating?" people={people} families={families} failed={failed} onRetry={load} isHosts onClose={() => setGoing(false)} onPick={p => onHost({ id: p.id, name: p.name })} onNew={name => onHost({ id: crypto.randomUUID(), name })} />}
      {open && <ResponsiveDialog open title={open.name} onClose={close}>
        <div className="space-y-5">
          {about && (visitNote(about) || about.notes) && <div className="space-y-1">
            {visitNote(about) && <p className={"whitespace-pre-line break-words text-base font-semibold " + (about.allergies ? "text-destructive" : "text-text")}>{visitNote(about)}</p>}
            {about.notes && <p className="whitespace-pre-line break-words text-base text-text">{about.notes}</p>}
          </div>}
          <Stepper label="More with them" hint="Such as children" value={open.others ?? 0} min={0} max={30} onChange={n => onChange(guests.map(g => g.id === open.id ? { id: g.id, name: g.name, ...(n ? { others: n } : {}) } : g))} />
          <a href={inviteLink([about ?? stranger(open.id, open.name)], label, !!open.others)} className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line px-3 text-sm font-semibold text-brand"><MessageCircle className="h-4 w-4" aria-hidden="true" />Text an invite</a>
          {problem && <p role="alert" className="text-sm font-semibold text-destructive">{problem}</p>}
          <div className="flex gap-2"><Button variant="secondary" className="flex-1" aria-label={`Open ${open.name}’s card`} onClick={openCard}>Open card</Button>
            <Button variant="secondary" className="flex-1 text-destructive" aria-label="Remove from this meal" onClick={() => { onRemove(open.id); close(); }}>Remove</Button></div>
        </div>
      </ResponsiveDialog>}
    </section>
  );
}
