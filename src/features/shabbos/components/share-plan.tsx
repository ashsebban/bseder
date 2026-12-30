"use client";

import { useEffect, useState } from "react";
import { Copy, Pencil, Send, UserPlus } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { fetchApi } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import { dayText } from "@/lib/date";
import type { ShareState } from "../server/sharing";
import { changeShare, inviteLink } from "../lib/invite";
import { doing, type PlanPerson } from "../lib/people";

/** At the top of a page: the others on this plan, who is here now, and how to share it. */
export function SharePlan({ people, mealName, onChange, showName }: { people: PlanPerson[]; mealName?: (id: string) => string | undefined; onChange: () => void; /** With only one other person, their name too. For a page with room beside the title. */ showName?: boolean }) {
  const [open, setOpen] = useState(false);
  const editing = people.find(p => p.here?.editing);
  return (
    <div className="relative shrink-0">
      <button type="button" aria-haspopup="dialog" aria-label={people.length ? `Shared with ${people.map(p => p.name).join(", ")}` : "Share with your family"} onClick={() => setOpen(true)}
        className={cn("flex min-h-11 items-center justify-end text-sm font-semibold text-brand", !people.length && "gap-1.5 rounded-lg ps-2")}>
        {people.length ? <>
          {people.slice(0, 3).map((p, i) => <PersonDot key={p.id} person={p} className={["z-[3]", "z-[2] -ms-2", "z-[1] -ms-2"][i]} />)}
          {showName && people.length === 1 && <span className="max-w-24 truncate ps-1.5">{people[0]!.name.split(/\s+/)[0]}</span>}
          {people.length > 3 && <span className="ps-1 text-text-muted">+{people.length - 3}</span>}
        </> : <><UserPlus className="h-5 w-5" aria-hidden="true" />Share</>}
      </button>
      {/* Over the page, so nothing moves under a finger when someone starts typing. */}
      <p role="status" className="pointer-events-none absolute end-0 top-full z-10 -mt-1 whitespace-nowrap">
        {editing && <span className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-text shadow-soft"><Pencil className="h-3.5 w-3.5 text-info" aria-hidden="true" />{`${editing.name} is ${doing(editing.here, mealName).replace("Editing", "editing")}`}</span>}
      </p>
      <ResponsiveDialog open={open} onClose={() => setOpen(false)} title="Plan together">{open && <Sharing people={people} mealName={mealName} onChange={onChange} />}</ResponsiveDialog>
    </div>
  );
}

/** A person's picture or initial, with a dot while they have the plan open. */
export function PersonDot({ person, className }: { person: PlanPerson; className?: string }) {
  return (
    <span className={cn("relative rounded-full bg-canvas", className)}>
      <Avatar name={person.name} imageUrl={person.avatar} size="sm" className={person.here?.editing ? "ring-info" : ""} />
      {person.here && <span className="absolute -bottom-0.5 -end-0.5 h-3 w-3 rounded-full border-2 border-canvas bg-success"><span className="sr-only">Here now</span></span>}
    </span>
  );
}

function Sharing({ people, mealName, onChange }: { people: PlanPerson[]; mealName?: (id: string) => string | undefined; onChange: () => void }) {
  const [state, setState] = useState<ShareState | null>(null);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState<string | null>(null);
  useEffect(() => { fetchApi<ShareState>("/api/shabbos-share").then(setState, () => setNote("This didn’t load. Close it and try again.")); }, []);
  async function run(work: () => Promise<ShareState & { token?: string }>) {
    setBusy(true);
    setNote("");
    try {
      const next = await work();
      setState(next);
      setLink(next.token ? inviteLink(next.token) : "");
      setAsking(null);
      onChange();
    } catch { setNote("That didn’t work. Try again."); }
    setBusy(false);
  }
  const copy = () => navigator.clipboard.writeText(link).then(() => setNote("Copied. Paste it into a message."), () => setNote("Couldn’t copy. Press and hold the link instead."));
  if (!state) return <p role="status" className="py-4 text-sm text-text-muted">{note || "Loading…"}</p>;
  const others = state.people.filter(p => !p.you);
  const me = state.people.find(p => p.you)!;
  const doingNow = (id: string) => doing(people.find(p => p.id === id)?.here ?? null, mealName);

  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-text">{others.length
        ? "Everyone here sees and changes the same guests, menus, to-do and shopping lists, and can see each other’s recipes, except private ones."
        : "Share the guests, menus, to-do and shopping lists with your husband, wife or roommate. You both change the same ones, and you’ll see each other’s changes as they happen. You’ll also see each other’s recipes, except private ones."} Goals, calendar and notes stay private.</p>
      {others.length > 0 && (
        <ul className="divide-y divide-line/60">
          {state.people.map(p => (
            <li key={p.id} className="flex min-h-12 flex-wrap items-center gap-2 py-1 text-base text-text">
              <PersonDot person={{ ...p, here: people.find(x => x.id === p.id)?.here ?? null }} />
              <span className="min-w-0 flex-1 break-words ps-1">{p.you ? "You" : p.name}{p.owner && <span className="text-sm text-text-muted"> · started it</span>}
                {doingNow(p.id) && <span className="block text-sm text-text-muted">{doingNow(p.id)}</span>}</span>
              {state.isOwner && !p.owner && (asking === p.id
                ? <Button size="sm" variant="destructive" disabled={busy} onClick={() => run(() => changeShare({ action: "end", memberId: p.id }))}>Yes, remove</Button>
                : <Button size="sm" variant="ghost" onClick={() => setAsking(p.id)}>Remove</Button>)}
            </li>
          ))}
        </ul>
      )}
      {state.isOwner && (link ? (
        <div className="space-y-2">
          <p className="select-all break-all rounded-lg border border-line px-3 py-2 text-sm text-text">{link}</p>
          <div className="flex gap-2">
            {typeof navigator.share === "function" && <Button className="flex-1 gap-2" onClick={() => navigator.share({ text: "Let’s plan Shabbos together on Beseder", url: link }).catch(() => {})}><Send className="h-4 w-4" aria-hidden="true" />Send</Button>}
            <Button variant="secondary" className="flex-1 gap-2" onClick={copy}><Copy className="h-4 w-4" aria-hidden="true" />Copy</Button>
          </div>
          <p className="text-sm text-text-muted">It works for one person, for a week. Send it only to them.</p>
        </div>
      ) : (
        <div className="space-y-2">
          <Button className="w-full" variant={others.length ? "secondary" : "primary"} disabled={busy} onClick={() => run(() => changeShare({ action: "invite" }))}>{state.inviteUntil ? "Make a new link" : others.length ? "Invite someone else" : "Make an invite link"}</Button>
          {state.inviteUntil && <p className="flex items-center justify-between gap-2 text-sm text-text-muted">An invite is waiting until {dayText(new Date(state.inviteUntil))}.<Button size="sm" variant="ghost" disabled={busy} onClick={() => run(() => changeShare({ action: "cancel-invite" }))}>Cancel it</Button></p>}
        </div>
      ))}
      {!state.isOwner && (asking === me.id
        ? <div className="space-y-2"><p className="text-sm text-text">You’ll keep a copy of the plan as it is now. After that, changes won’t be shared.</p><Button className="w-full" variant="destructive" disabled={busy} onClick={() => run(() => changeShare({ action: "end", memberId: me.id }))}>Yes, stop sharing</Button></div>
        : <Button className="w-full" variant="secondary" onClick={() => setAsking(me.id)}>Stop sharing</Button>)}
      {note && <p role="status" className="text-sm text-text">{note}</p>}
    </div>
  );
}
