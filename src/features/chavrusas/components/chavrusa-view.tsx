"use client";

import { useState } from "react";
import { Award, CalendarClock, Check, Copy, Pencil, Plus, Send, UserPlus } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-bar";
import { formatClockTime } from "@/features/calendar/lib/time-format";
import { TriColorProgressBar } from "@/features/goals/components/tri-color-progress-bar";
import type { CalendarTimeFormat } from "@/features/settings/types/calendar-preferences";
import { dayText } from "@/lib/date";
import type { ChavrusaAction } from "../../../../app/api/chavrusas/route";
import { inviteLink } from "../lib/api";
import { amountText, lengthText, NO_SUBJECT, progress, TOGETHER, upTo, type Chavrusa, type Session } from "../lib/learning";
import { addDaysIso, type When } from "../lib/when";
import { ChavrusaForm } from "./chavrusa-form";
import { LogSheet, WhenSheet } from "./session-sheets";
import { dayName, slotsText } from "./text";

type Sheet = { kind: "edit" } | { kind: "log"; session?: Session; makeup?: number } | { kind: "move"; session: Session } | { kind: "siyum" };
interface Props { c: Chavrusa; now: When; timeFormat: CalendarTimeFormat; change: (body: ChavrusaAction) => Promise<string | boolean>; onBack: () => void }

export function ChavrusaView({ c, now, timeFormat, change, onBack }: Props) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [asking, setAsking] = useState<"finish" | "leave" | null>(null);
  const [older, setOlder] = useState(false);
  const close = () => setSheet(null);
  async function run(body: ChavrusaAction, keepOpen = false) {
    setBusy(true);
    const worked = await change(body);
    setBusy(false);
    setFailed(!worked);
    if (worked && !keepOpen) { close(); setAsking(null); }
    return worked;
  }
  const isTogether = c.unit === TOGETHER, came = (s: Session) => isTogether ? lengthText(s.minutes) : s.amount ? amountText(s.amount, c.unit) : `Learned ${lengthText(s.minutes)}`;
  const { id } = c, p = progress(c, now.date), isActive = c.status === "active";
  const isPast = (s: Session) => s.date < now.date || (s.date === now.date && s.time <= now.time);
  const open = c.sessions.filter(s => s.status === "planned");
  const missed = open.filter(s => isPast(s) && !s.ask && s.date >= addDaysIso(now.date, -14)).slice(-3).reverse();
  const ahead = open.filter(s => !isPast(s) && !s.ask).slice(0, 4);
  const asks = isActive ? open.filter(s => s.ask) : [];
  const done = c.sessions.filter(s => s.status !== "planned" && (s.status === "done" || isPast(s))).reverse();
  const at = (w: When) => `${dayName(w.date, now.date)} at ${formatClockTime(w.time, timeFormat)}`;
  const place = p.left === 0 ? null : upTo(c.subject, c.unit, p.learned);
  const isAllLearned = isActive && p.left === 0;
  const theirs = (s: Session) => s.theirs && c.joined ? ` · ${formatClockTime(s.theirs, timeFormat)} for ${c.name}` : "";

  return (
    <div className="mx-auto w-full max-w-2xl space-y-3">
      <PageHeader title={c.name} back={{ label: "Back to chavrusas", onClick: onBack }}>
        {isActive && <Button size="sm" variant="ghost" aria-label="Change what or when" onClick={() => setSheet({ kind: "edit" })}><Pencil className="h-5 w-5" aria-hidden="true" /></Button>}
      </PageHeader>
      {failed && <Card role="alert" className="p-4 text-sm text-text">That didn’t save. Check your connection and try again.</Card>}

      {!isActive ? <Siyum c={c} p={p} at={at} busy={busy} onDate={() => setSheet({ kind: "siyum" })} onReopen={() => run({ action: "reopen", id })} /> : (
        <Card aria-label="Progress" className="p-4">
          <div className="flex items-center gap-3">
            <Avatar name={c.name} imageUrl={c.avatar} size="lg" />
            <div className="min-w-0"><h2 className="break-words text-xl font-bold leading-tight text-text">{c.subject}</h2><p className="text-sm text-text-muted">{slotsText(c.slots, timeFormat)}</p></div>
          </div>
          {c.total && <TriColorProgressBar className="mt-4 h-3" done={p.learned} missed={0} total={c.total} />}
          {isTogether ? <p className="mt-3 text-base font-semibold text-text">{p.times ? `Learned ${p.times} ${p.times === 1 ? "time" : "times"} · ${lengthText(p.minutes)}` : "Nothing yet. Your first session is coming up."}</p>
            : <p className="mt-2 text-base font-semibold tabular-nums text-text">{c.total ? `${p.learned} of ${amountText(c.total, c.unit)}` : `${amountText(p.learned, c.unit)} learned`}{place && <span className="font-normal text-text-muted"> · up to {place}</span>}</p>}
          {!isTogether && <p className="text-sm text-text-muted">{c.perSession ? amountText(c.perSession, c.unit) + " each time" : "At your own pace"} · <a href="/goals" className="font-semibold text-brand">Weekly goal</a></p>}
          {!isTogether && p.catchUp > 0 && <button type="button" className="min-h-11 text-left text-sm font-semibold text-brand"
            onClick={() => setSheet({ kind: "log", makeup: p.catchUp })}>Make up {amountText(p.catchUp, c.unit)}</button>}
          {p.finishesOn && <p className="text-sm text-text-muted">At this pace you’ll finish around {dayText(p.finishesOn, "full")}.</p>}
          {isAllLearned ? (
            <div className="mt-4 rounded-2xl bg-accent-soft p-4"><p className="text-lg font-bold text-text">You finished {c.subject}! Mazel tov!</p><Button className="mt-3 w-full gap-2" disabled={busy} onClick={() => run({ action: "finish", id })}><Award className="h-5 w-5" aria-hidden="true" />Make a siyum</Button></div>
          ) : !missed.length && <Button className="mt-4 w-full gap-2" onClick={() => setSheet({ kind: "log", session: open.find(s => s.date === now.date) })}><Check className="h-5 w-5" aria-hidden="true" />We learned today</Button>}
        </Card>
      )}

      {isActive && missed.length > 0 && (
        <Card aria-label="Did you learn?" className="p-4">
          <h2 className="text-base font-bold text-text">Did you learn?</h2>
          <ul className="divide-y divide-line/60">
            {missed.map(s => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-2 py-2"><span className="min-w-0 flex-1 text-base text-text">{at(s)}</span>
                <Button size="sm" variant="ghost" aria-label={`No, not ${at(s)}`} disabled={busy} onClick={() => run({ action: "skip", id, sessionId: s.id })}>No</Button>
                <Button size="sm" aria-label={`Yes, ${at(s)}`} onClick={() => setSheet({ kind: "log", session: s })}>Yes</Button></li>
            ))}
          </ul>
        </Card>
      )}
      {asks.map(s => (
        <Card key={s.id} aria-label="Asked to move" className="border-brand/50 p-4">
          <p className="text-base text-text"><strong>{s.ask!.mine ? "You asked" : `${c.name} asked`}</strong> to move {at(s)} to <strong>{at(s.ask!)}</strong>.</p>
          {s.ask!.mine ? <div className="mt-1 flex items-center justify-between gap-3"><p className="text-sm text-text-muted">Waiting for {c.name}.</p><Button size="sm" variant="ghost" disabled={busy} onClick={() => run({ action: "answer", id, sessionId: s.id, yes: false })}>Take it back</Button></div> : (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" className="flex-1" disabled={busy} onClick={() => run({ action: "answer", id, sessionId: s.id, yes: true })}>That works</Button>
              <Button size="sm" variant="secondary" className="flex-1" onClick={() => setSheet({ kind: "move", session: s })}>Other time</Button>
              <Button size="sm" variant="ghost" className="flex-1" disabled={busy} onClick={() => run({ action: "answer", id, sessionId: s.id, yes: false })}>Keep it</Button>
            </div>
          )}
        </Card>
      ))}
      {!c.joined && isActive && <Invite c={c} change={change} />}

      {isActive && (
        <Card aria-label="Coming up" className="p-4">
          <h2 className="text-base font-bold text-text">Coming up</h2>
          <ul className="divide-y divide-line/60">
            {ahead.map(s => (
              <li key={s.id} className="flex items-center gap-2 py-2">
                <span className="min-w-0 flex-1"><span className="block text-base text-text">{at(s)}</span><span className="block text-sm text-text-muted">{s.minutes} min{theirs(s)}</span></span>
                <Button size="sm" variant="ghost" aria-label={`Skip ${at(s)}`} disabled={busy} onClick={() => run({ action: "skip", id, sessionId: s.id })}>Skip</Button>
                <Button size="sm" variant="secondary" aria-label={`Move ${at(s)}`} onClick={() => setSheet({ kind: "move", session: s })}>Move</Button>
              </li>
            ))}
            {!ahead.length && <li className="py-3 text-sm text-text-muted">Nothing else in the next few weeks.</li>}
          </ul>
          <button type="button" onClick={() => setSheet({ kind: "log" })} className="flex min-h-11 items-center gap-1 text-sm font-semibold text-brand"><Plus className="h-4 w-4" aria-hidden="true" />Add a time we learned</button>
        </Card>
      )}
      {done.length > 0 && (
        <Card aria-label="So far" className="p-4">
          <div className="flex items-baseline justify-between gap-3"><h2 className="text-base font-bold text-text">So far</h2><p className="text-sm text-text-muted">{p.times} {p.times === 1 ? "time" : "times"} · {lengthText(p.minutes)}</p></div>
          <ul className="divide-y divide-line/60">
            {done.slice(0, older ? undefined : 5).map(s => (
              <li key={s.id} className="flex min-h-12 items-center gap-2 text-base"><span className="min-w-0 flex-1 text-text">{dayText(s.date)}</span>
                <span className={s.status === "done" ? "font-semibold tabular-nums text-text" : "text-text-muted"}>{s.status === "done" ? came(s) : "Skipped"}</span>
                {isActive && <Button size="sm" variant="ghost" className="-mr-2" aria-label={`Change ${dayText(s.date)}`} onClick={() => setSheet({ kind: "log", session: s })}><Pencil className="h-4 w-4" aria-hidden="true" /></Button>}</li>
            ))}
          </ul>
          {done.length > 5 && !older && <button type="button" onClick={() => setOlder(true)} className="min-h-11 text-sm font-semibold text-brand">Show all {done.length}</button>}
        </Card>
      )}

      <div className="flex flex-col items-start pt-2">
        {isActive && !isTogether && !isAllLearned && p.times > 0 && (asking === "finish"
          ? <Confirm text={`Finish ${c.subject} and make a siyum? Sessions still ahead come off the calendar.`} yes="Yes, finish" busy={busy} onYes={() => run({ action: "finish", id })} onNo={() => setAsking(null)} />
          : <Button size="sm" variant="ghost" onClick={() => setAsking("finish")}>We finished it</Button>)}
        {asking === "leave"
          ? <Confirm text={c.joined ? `Stop learning with ${c.name}? This page goes away for you, and ${c.name} keeps it. What you learned stays in your goals.` : "Remove this chavrusa? What you learned stays in your goals."} yes={c.joined ? "Yes, stop" : "Yes, remove"} busy={busy}
              onYes={async () => { if (await run({ action: "leave", id })) onBack(); }} onNo={() => setAsking(null)} />
          : <Button size="sm" variant="ghost" onClick={() => setAsking("leave")}>{c.joined ? "Stop this chavrusa" : "Remove this chavrusa"}</Button>}
      </div>

      {sheet?.kind === "edit" && <ChavrusaForm now={c} onClose={close} onSave={async details => !!await change({ action: "edit", id, details })} />}
      {sheet?.kind === "log" && <LogSheet c={c} session={sheet.session} makeup={sheet.makeup} learned={p.learned} busy={busy} onClose={close}
        onSave={(amount, when, minutes) => run(sheet.session ? { action: "log", id, sessionId: sheet.session.id, amount, minutes } : { action: "add", id, when, minutes, amount })} />}
      {sheet?.kind === "move" && <WhenSheet title="Another time" start={sheet.session.ask ?? sheet.session} busy={busy} onClose={close} save={c.joined ? `Ask ${c.name}` : "Move it"}
        note={c.joined ? `It moves once ${c.name} says yes. They’ll see it when they open Beseder, so a message helps if it’s soon.` : undefined} onSave={when => run({ action: "move", id, sessionId: sheet.session.id, when })} />}
      {sheet?.kind === "siyum" && <WhenSheet title="When is the siyum?" start={c.siyum ?? { date: now.date, time: "19:00" }} busy={busy} onClose={close} save="Put it on the calendar" onSave={when => run({ action: "siyum", id, when })} />}
    </div>
  );
}

const isJust = (c: Chavrusa) => c.subject === NO_SUBJECT;

function Confirm({ text, yes, busy, onYes, onNo }: { text: string; yes: string; busy: boolean; onYes: () => void; onNo: () => void }) {
  return <Card className="w-full space-y-3 p-4"><p className="text-sm text-text">{text}</p><div className="flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onClick={onNo}>Not now</Button><Button size="sm" className="flex-1" disabled={busy} onClick={onYes}>{yes}</Button></div></Card>;
}

function Invite({ c, change }: { c: Chavrusa; change: Props["change"] }) {
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  async function make() {
    setBusy(true);
    const token = await change({ action: "invite", id: c.id });
    if (typeof token === "string") setLink(inviteLink(token)); else setNote("That didn’t work. Try again.");
    setBusy(false);
  }
  return (
    <Card aria-label="Invite" className="space-y-3 p-4">
      {!link ? <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 text-sm text-text">{c.inviteUntil ? `Waiting for ${c.name} to join.` : `Invite ${c.name}, so you can both keep track and ask to move a session.`}</p>
        <Button size="sm" variant="secondary" className="shrink-0 gap-2" disabled={busy} onClick={make}><UserPlus className="h-4 w-4" aria-hidden="true" />{c.inviteUntil ? "New link" : "Invite"}</Button>
      </div> : <>
        <p className="select-all break-all rounded-lg border border-line px-3 py-2 text-sm text-text">{link}</p>
        <div className="flex gap-2">
          {typeof navigator.share === "function" && <Button className="flex-1 gap-2" onClick={() => navigator.share({ text: isJust(c) ? "Let’s set up our learning on Beseder" : `Let’s keep track of learning ${c.subject} on Beseder`, url: link }).catch(() => {})}><Send className="h-4 w-4" aria-hidden="true" />Send</Button>}
          <Button variant="secondary" className="flex-1 gap-2" onClick={() => navigator.clipboard.writeText(link).then(() => setNote("Copied. Paste it into a message."), () => setNote("Couldn’t copy. Press and hold the link instead."))}><Copy className="h-4 w-4" aria-hidden="true" />Copy</Button>
        </div>
        <p className="text-sm text-text-muted">It works once, for a week. Send it only to {c.name}.</p>
      </>}
      {note && <p role="status" className="text-sm text-text">{note}</p>}
    </Card>
  );
}

function Siyum({ c, p, at, busy, onDate, onReopen }: { c: Chavrusa; p: ReturnType<typeof progress>; at: (w: When) => string; busy: boolean; onDate: () => void; onReopen: () => void }) {
  const [note, setNote] = useState("");
  const facts = [[String(p.together), amountText(p.together, c.unit).replace(/^\d+ /, "")], [String(p.times), p.times === 1 ? "session" : "sessions"], [lengthText(p.minutes).replace(/ (hours?|min).*/, ""), p.minutes < 60 ? "minutes" : Math.floor(p.minutes / 60) === 1 ? "hour" : "hours"]];
  const words = `Mazel tov! ${c.name} and I finished ${c.subject}: ${amountText(p.together, c.unit)} in ${p.times} ${p.times === 1 ? "session" : "sessions"}.${c.siyum ? ` The siyum is ${dayText(c.siyum.date, "long")} at ${formatClockTime(c.siyum.time, "12h")}.` : ""}`;
  async function share() {
    if (navigator.share) { await navigator.share({ text: words }).catch(() => {}); return; }
    await navigator.clipboard.writeText(words).then(() => setNote("Copied. Paste it into a message."), () => setNote("Couldn’t copy it."));
  }
  return (
    <Card aria-label="Siyum" className="overflow-hidden text-center">
      <div className="bg-accent-soft px-4 pb-5 pt-6">
        <Award className="mx-auto h-12 w-12 text-accent" aria-hidden="true" />
        <p className="mt-2 text-sm font-semibold text-accent">Siyum</p>
        <h2 className="break-words text-3xl font-bold leading-tight text-text">{c.subject}</h2>
        <p className="mt-1 text-base text-text">You and {c.name}</p>
        {p.first && p.last && <p className="text-sm text-text-muted">{dayText(p.first, "dated")} – {dayText(p.last, "dated")}</p>}
      </div>
      <dl className="grid grid-cols-3 divide-x divide-line/60 border-b border-line/60 py-4">{facts.map(([n, what]) => <div key={what} className="flex flex-col-reverse"><dt className="text-sm text-text-muted">{what}</dt><dd className="text-2xl font-bold tabular-nums text-info">{n}</dd></div>)}</dl>
      <div className="space-y-2 p-4">
        {c.siyum && <p className="text-base font-semibold text-text">{at(c.siyum)}</p>}
        <Button className="w-full gap-2" variant={c.siyum ? "secondary" : "primary"} onClick={onDate}><CalendarClock className="h-5 w-5" aria-hidden="true" />{c.siyum ? "Change the time" : "Set a time for the siyum"}</Button>
        <Button className="w-full gap-2" variant={c.siyum ? "primary" : "secondary"} onClick={share}><Send className="h-5 w-5" aria-hidden="true" />Share the news</Button>
        {note && <p role="status" className="text-sm text-text">{note}</p>}
        <Button size="sm" variant="ghost" disabled={busy} onClick={onReopen}>Not finished yet? Go back to learning</Button>
      </div>
    </Card>
  );
}
