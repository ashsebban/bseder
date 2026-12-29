"use client";

import { useEffect, useState } from "react";
import { ChevronRight, Copy, Send, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { fetchApi } from "@/lib/api-client";
import { dayText } from "@/lib/date";
import type { ShareState } from "../server/sharing";
import { changeShare, inviteLink } from "../lib/invite";

/** One line above the plan: who it is shared with, or how to share it. */
export function SharePlan({ sharedWith, onChange }: { sharedWith: string[]; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-left text-sm font-semibold text-brand">
        <Users className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="min-w-0 flex-1 truncate">{sharedWith.length ? `Shared with ${sharedWith.join(", ")}` : "Share with your family"}</span><ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
      </button>
      <ResponsiveDialog open={open} onClose={() => setOpen(false)} title="Plan together">{open && <Sharing onChange={onChange} />}</ResponsiveDialog>
    </>
  );
}

function Sharing({ onChange }: { onChange: () => void }) {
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

  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-text">{others.length
        ? "Everyone here sees and changes the same guests, menus, to-do and shopping lists."
        : "Share the guests, menus, to-do and shopping lists with your husband, wife or roommate. You both change the same ones, and they update by themselves."} Goals, calendar and notes stay private.</p>
      {others.length > 0 && (
        <ul className="divide-y divide-line/60">
          {state.people.map(p => (
            <li key={p.id} className="flex min-h-12 flex-wrap items-center gap-2 py-1 text-base text-text">
              <span className="min-w-0 flex-1 break-words">{p.you ? "You" : p.name}{p.owner && <span className="text-sm text-text-muted"> · started it</span>}</span>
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
