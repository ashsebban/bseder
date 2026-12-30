import { useState } from "react";
import { useRouter } from "next/navigation";
import { ContactRound, UserPlus } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { AddLine } from "@/components/ui/tick-list";
import { Face, More } from "@/features/people/components/face";
import { Stepper } from "@/features/people/components/stepper";
import { useDirectory } from "@/features/people/lib/api";
import { blank, find, invite, membersOf, named, personFor, tagsOf, unnamed } from "@/features/people/lib/person";
import type { Invited } from "../lib/plan";

const action = "inline-flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-brand";
interface Props { mealId: string; guests: Invited[]; fresh: ReadonlySet<string>; onChange: (guests: Invited[]) => void; onRemove: (id: string) => void }

/** Who's coming to a meal. They are picked from People, and what is written about them stays there: the plan has only a name and how many. */
export function MealGuests({ mealId, guests, fresh, onChange, onRemove }: Props) {
  const router = useRouter();
  const { people = [], families, failed, load, change } = useDirectory();
  const [isPicking, setPicking] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [words, setWords] = useState("");
  const [problem, setProblem] = useState("");
  const close = () => { setOpenId(null); setPicking(false); setWords(""); setProblem(""); };
  const open = guests.find(g => g.id === openId), about = open && personFor(people, open.id);
  const full = guests.length >= 60, visible = guests.length > 5 ? guests.slice(0, 4) : guests;
  const isComing = (id: string) => guests.some(g => g.id === id || personFor(people, g.id)?.id === id);
  const asked = words.trim().toLowerCase();
  const rows = find(people, families, words).filter(p => asked || !isComing(p.id)), groups = families.filter(f => f.size > 1 && (!asked || f.name.toLowerCase().includes(asked) || membersOf(people, f).some(m => m.name.toLowerCase().includes(asked))));
  function add(name: string) {
    const known = named(people, name);
    if (known && isComing(known.id)) return;
    onChange([...guests, known ? { id: known.id, name: known.name } : { id: crypto.randomUUID(), name }]);
  }
  /** The first visit to a card for a name typed just now makes the card. */
  async function openCard() {
    if (!open) return;
    if (!about && !await change({ action: "save", card: blank(open.id, open.name) })) return setProblem("Their card didn’t open. Try again.");
    router.push(`/people?who=${encodeURIComponent(about?.id ?? open.id)}&meal=${mealId}`);
  }
  return (
    <section aria-label="Who’s coming">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-text-muted">Who’s coming</h3>
        <button type="button" className={action} onClick={() => setPicking(true)}><ContactRound aria-hidden="true" className="h-5 w-5" />People</button>
      </div>
      {!!guests.length && <div className="grid grid-cols-5 gap-1">
        {visible.map(g => {
          const p = personFor(people, g.id);
          return <button type="button" key={g.id} aria-label={g.name + (g.others ? ` and ${g.others} more` : "") + (p?.allergies ? ", has allergies" : "")} onClick={() => setOpenId(g.id)} className="relative flex min-h-11 min-w-0 flex-col items-center gap-1 rounded-lg py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
            <Avatar name={g.name} imageUrl={p?.photo || p?.avatar} className={fresh.has(g.id) ? "ring-info" : ""} />
            {p?.allergies && <span aria-hidden="true" className="absolute left-1/2 top-1 ml-2 h-4 w-4 rounded-full bg-destructive-soft text-xs font-bold text-destructive">!</span>}
            <span aria-hidden="true" className="w-full truncate text-center text-xs font-medium text-text">{g.name.split(" ")[0]}{g.others ? ` +${g.others}` : ""}</span>
          </button>;
        })}
        {guests.length > visible.length && <button type="button" aria-label="Show all guests" onClick={() => setPicking(true)} className="flex min-h-11 flex-col items-center gap-1 py-1 text-xs text-brand"><More count={guests.length - visible.length} />More</button>}
      </div>}
      {!full && <AddLine label="Add a guest" placeholder="Add a guest" icon={<UserPlus className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />} onAdd={add} />}
      {open ? (
        <ResponsiveDialog open title={open.name} onClose={close}>
          <div className="space-y-5">
            {about && (about.allergies || about.notes) && <div className="space-y-2">
              {about.allergies && <p className="whitespace-pre-line break-words text-base font-semibold text-destructive">Allergies: {about.allergies}</p>}
              {about.notes && <p className="whitespace-pre-line break-words text-base text-text">{about.notes}</p>}
              <p className="text-sm text-text-muted">Only you see this.</p>
            </div>}
            <Stepper label="More with them" hint="Such as children" value={open.others ?? 0} min={0} max={30} onChange={n => onChange(guests.map(g => g.id === open.id ? { id: g.id, name: g.name, ...(n ? { others: n } : {}) } : g))} />
            {problem && <p role="alert" className="text-sm font-semibold text-destructive">{problem}</p>}
            <Button variant="secondary" className="w-full" onClick={openCard}>Open their card</Button>
            <button type="button" className="min-h-11 text-sm font-semibold text-destructive" onClick={() => { onRemove(open.id); close(); }}>Remove from this meal</button>
          </div>
        </ResponsiveDialog>
      ) : isPicking && (
        <ResponsiveDialog open title="Who’s coming?" onClose={close}>
          <input type="search" aria-label="Search people" placeholder="Name, tag or note" value={words} onChange={e => setWords(e.target.value)} className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand" />
          {failed && <button type="button" className={action} onClick={load}>Your people didn’t load. Try again</button>}
          <ul className="divide-y divide-line/60">
            {!asked && guests.map(g => {
              const p = personFor(people, g.id);
              return <li key={g.id}><button type="button" onClick={() => setOpenId(g.id)} className="flex min-h-14 w-full items-center gap-3 rounded-lg py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                <Avatar name={g.name} imageUrl={p?.photo || p?.avatar} /><span className="min-w-0 flex-1 break-words text-base font-semibold text-text">{g.name}{g.others ? ` +${g.others}` : ""}{p?.allergies && <span className="block text-sm font-normal text-destructive">Allergies</span>}</span><span className="text-sm text-info">Coming</span>
              </button></li>;
            })}
            {groups.map(f => {
              const members = membersOf(people, f), isAll = members.every(m => isComing(m.id));
              return (asked || !isAll) && <li key={f.id} className="flex items-center gap-3 py-2">
                <More count={f.size} />
                <span className="min-w-0 flex-1 break-words text-base font-semibold text-text">{f.name}<span className="block truncate text-sm font-normal text-text-muted">{members.map(m => m.name.split(" ")[0]).join(", ")}{unnamed(f, members.length) ? ` and ${unnamed(f, members.length)} more` : ""}</span></span>
                {isAll ? <span className="text-sm text-info">Coming</span> : guests.length + members.length <= 60 && <button type="button" className={action} aria-label={`Add the ${f.name}`} onClick={() => onChange(invite(guests, members, unnamed(f, members.length)))}>Add all</button>}
              </li>;
            })}
            {rows.map(p => <li key={p.id} className="flex items-center gap-3 py-2">
              <Face person={p} />
              <span className="min-w-0 flex-1 break-words text-base font-semibold text-text">{p.name}<span className="block truncate text-sm font-normal text-text-muted">{tagsOf(p).join(" · ")}</span>{p.allergies && <span className="block text-sm font-normal text-destructive">Allergies</span>}</span>
              {isComing(p.id) ? <span className="text-sm text-info">Coming</span> : !full && <button type="button" className={action} aria-label={`Add ${p.name}`} onClick={() => onChange(invite(guests, [p], 0))}>Add</button>}
            </li>)}
          </ul>
          {!rows.length && !groups.length && (asked || !guests.length) && !failed && <p className="py-4 text-sm text-text-muted">{asked ? "Nobody matches that." : "Add a name to a meal, and they’ll be here next time."}</p>}
        </ResponsiveDialog>
      )}
    </section>
  );
}
