import { useEffect, useState, type FormEvent } from "react";
import { ContactRound, UserPlus } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Select } from "@/components/ui/select";
import { AddLine } from "@/components/ui/tick-list";
import { toIsoDate } from "@/lib/date";
import { guestProfile, type Guest, type GuestProfile } from "../lib/guest";
import type { PlanMeal, ShabbosPlan } from "../lib/plan";

const field = "mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-line bg-surface px-3 py-2 text-base font-normal text-text";
const action = "inline-flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-brand";
type Invite = PlanMeal["guests"][number];

interface Props {
  guests: Invite[];
  plan: ShabbosPlan;
  fresh: ReadonlySet<string>;
  onAdd: (guest: Invite) => void;
  onRemove: (id: string) => void;
}

export function MealGuests({ guests, plan, fresh, onAdd, onRemove }: Props) {
  const [book, setBook] = useState<Guest[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [directory, showDirectory] = useState(false);
  const [selected, select] = useState<string>();
  const [query, search] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/guests", { signal: controller.signal }).then(response => {
      if (!response.ok) throw Error();
      return response.json();
    }).then(setBook).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt]);

  const byId = new Map<string, Guest>();
  for (const meal of plan.meals) for (const guest of meal.guests) byId.set(guest.id, guest);
  for (const guest of book ?? []) byId.set(guest.id, guest);
  const coming = new Set(guests.map(g => g.id));
  const rows = [...byId.values()].filter(g => g.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => Number(coming.has(b.id)) - Number(coming.has(a.id)) || a.name.localeCompare(b.name));
  const current = selected ? byId.get(selected) : undefined;
  const close = () => { select(undefined); showDirectory(false); search(""); };
  const full = guests.length >= 60;
  const more = guests.length > 5;
  const visible = more ? guests.slice(0, 4) : guests;
  const loading = failed
    ? <button className={action} type="button" onClick={() => { setFailed(false); retry(attempt + 1); }}>Guest details unavailable. Try again</button>
    : !book && <p role="status">Loading guest details…</p>;
  return (
    <section aria-label="Who’s coming">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-text-muted">Who’s coming</h3>
        <button type="button" className={action} onClick={() => showDirectory(true)}>
          <ContactRound aria-hidden="true" className="h-5 w-5" />Guests
        </button>
      </div>
      {!!guests.length && <div className="grid grid-cols-5 gap-1">
        {visible.map(g => {
          const profile = byId.get(g.id);
          return <button type="button" key={g.id} aria-label={profile?.allergies ? g.name + ", has allergies" : g.name} onClick={() => select(g.id)}
            className="relative flex min-h-11 min-w-0 flex-col items-center gap-1 py-1">
            <Avatar name={g.name} imageUrl={profile?.photo} className={fresh.has(g.id) ? "ring-info" : ""} />
            {profile?.allergies && <span aria-hidden="true" className="absolute left-1/2 top-1 ml-2 h-4 w-4 rounded-full bg-destructive-soft text-xs font-bold text-destructive">!</span>}
            <span className="w-full truncate text-xs font-medium text-text">{g.name.split(" ")[0]}</span>
          </button>;
        })}
        {more && <button type="button" aria-label="Show all guests" onClick={() => showDirectory(true)} className="flex min-h-11 flex-col items-center gap-1 py-1 text-xs text-brand">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-soft text-sm font-semibold">+{guests.length - visible.length}</span>More
        </button>}
      </div>}
      {!full && <AddLine label="Add a guest" placeholder="Add a guest" icon={<UserPlus className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />}
        onAdd={name => onAdd({ id: crypto.randomUUID(), name })} />}
      <ResponsiveDialog open={directory || !!current} title={current?.name ?? "Guests"} onClose={close}>
        {current ? loading || <Profile key={current.id} guest={current} onDone={profile => {
          setBook(old => {
            const others = old?.filter(g => g.id !== current.id) ?? [];
            if (profile) return [...others, { ...current, ...profile }];
            if (current.invited) return [...others, { id: current.id, name: current.name, invited: current.invited }];
            return others;
          });
          select(undefined);
        }} /> : directory && <>
          <input className={field} type="search" aria-label="Search guests" placeholder="Search guests" value={query} onChange={e => search(e.target.value)} />
          {loading}
          <ul className="divide-y divide-line">
            {rows.map(g => <li key={g.id} className="flex items-center gap-3 py-2">
              <button type="button" className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left" onClick={() => select(g.id)}>
                <Avatar name={g.name} imageUrl={g.photo} />
                <span className="min-w-0 break-words text-sm font-semibold text-text">{g.name}
                  {g.visited && <span className="block font-normal text-text-muted">Last visit · {g.visited}</span>}
                  {g.allergies && <span className="block text-destructive">Allergies</span>}
                </span>
              </button>
              {coming.has(g.id) ? <span className="text-sm text-info">Coming</span> : !full &&
                <button type="button" className={action} aria-label={`Invite ${g.name}`} onClick={() => onAdd({ id: g.id, name: g.name })}>Invite</button>}
            </li>)}
          </ul>
          {!rows.length && book && <p className="py-4 text-sm text-text-muted">{query ? "No guests found." : "Add a name to a meal to start your guest list."}</p>}
        </>}
        {current && coming.has(current.id) && <button type="button" className="min-h-11 text-sm font-semibold text-destructive"
          onClick={() => { onRemove(current.id); close(); }}>Remove from this meal</button>}
      </ResponsiveDialog>
    </section>
  );
}

async function thumbnail(file: File) {
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 160;
  const side = Math.min(image.width, image.height);
  const context = canvas.getContext("2d");
  if (!context) throw Error();
  context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 160, 160);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

function Profile({ guest, onDone }: { guest: Guest; onDone: (profile: GuestProfile | null) => void }) {
  const [photo, setPhoto] = useState(guest.photo ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(e?: FormEvent<HTMLFormElement>) {
    e?.preventDefault();
    const body = e && { ...Object.fromEntries(new FormData(e.currentTarget)), id: guest.id, name: guest.name, photo };
    setBusy(true);
    try {
      const response = await fetch(body ? "/api/guests" : "/api/guests?id=" + encodeURIComponent(guest.id), {
        method: body ? "PUT" : "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      if (!response.ok) throw Error();
      onDone(body ? await response.json() : null);
    } catch { setError("Couldn’t save guest details. Please try again."); }
    finally { setBusy(false); }
  }
  return (
    <form onSubmit={save} className="space-y-3 text-sm font-semibold text-text">
      <p className="font-normal text-text-muted">Only you can see these details. The meal plan shares the guest’s name.</p>
      <div className="flex items-center gap-3">
        <Avatar name={guest.name} imageUrl={photo} size="lg" />
        <label className={action + " cursor-pointer focus-within:ring-2 focus-within:ring-brand"}>
          {photo ? "Change photo" : "Add photo"}
          <input type="file" className="sr-only" accept="image/*" disabled={busy} onChange={async e => {
            const file = e.target.files?.[0];
            if (!file) return;
            setBusy(true); setError("");
            try { setPhoto(await thumbnail(file)); } catch { setError("Choose another photo."); }
            finally { setBusy(false); }
          }} />
        </label>
        {photo && <button type="button" className={action} onClick={() => setPhoto("")}>Clear photo</button>}
      </div>
      <label className="block">Phone number<input className={field} name="phone" type="tel" autoComplete="off" maxLength={40} defaultValue={guest.phone} /></label>
      <label className="block">Allergies<textarea aria-label="Allergies" className={field} name="allergies" maxLength={500} defaultValue={guest.allergies} /></label>
      <label className="block">Relationship status<Select wrapperClassName="mt-1" name="status" defaultValue={guest.status ?? ""}>
        {guestProfile.shape.status.options.map(status => <option key={status} value={status}>{status || "Not specified"}</option>)}
      </Select></label>
      <label className="block">Spouse, family or other connections<input className={field} name="relationships" maxLength={300} defaultValue={guest.relationships} /></label>
      <label className="block">Last visit<input type="date" className={field} name="visited" max={toIsoDate(new Date())} defaultValue={guest.visited} /></label>
      {guest.invited && <p className="font-normal text-text-muted">Last invitation · Week ending {guest.invited}</p>}
      <label className="block">Notes<textarea aria-label="Notes" className={field} name="notes" maxLength={2000} defaultValue={guest.notes} /></label>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <Button type="submit" className="w-full" disabled={busy}>Save guest</Button>
      {guest.notes !== undefined && <button type="button" className="block min-h-11 text-destructive" disabled={busy}
        onClick={() => { if (window.confirm("Delete private details? Meal invitations will stay.")) void save(); }}>Delete private details</button>}
    </form>
  );
}
