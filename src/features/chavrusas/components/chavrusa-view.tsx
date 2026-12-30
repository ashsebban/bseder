"use client";

import { useState } from "react";
import Link from "next/link";
import mishnah from "@hebcal/learning/mishnayot.json";
import tanach from "@hebcal/learning/tanakhNumChap.json";
import { useSession } from "next-auth/react";
import { Award, CalendarClock, Copy, Pencil, Plus, Send, UserPlus } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-bar";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { formatClockTime } from "@/features/calendar/lib/time-format";
import { TriColorProgressBar } from "@/features/goals/components/tri-color-progress-bar";
import type { CalendarTimeFormat } from "@/features/settings/types/calendar-preferences";
import { cn } from "@/lib/cn";
import { dayText } from "@/lib/date";
import type { ChavrusaAction } from "../../../../app/api/chavrusas/route";
import { inviteLink } from "../lib/api";
import { amountText, lengthText, NO_SUBJECT, progress, spanText, startedAt, TOGETHER, upTo, type Chavrusa, type Session } from "../lib/learning";
import { sefariaUrl } from "../lib/sefaria";
import { addDaysIso, type When } from "../lib/when";
import { ChavrusaForm } from "./chavrusa-form";
import { LogSheet, WhenSheet } from "./session-sheets";
import { OpenSefer, PageWords, Pair, SeferCover } from "./sefer";
import { dayOf, slotsText, whenText } from "./text";

type Sheet = { kind: "edit" } | { kind: "log"; session?: Session; makeup?: number } | { kind: "move" | "change"; session: Session } | { kind: "siyum" };
interface Props { c: Chavrusa; now: When; timeFormat: CalendarTimeFormat; change: (body: ChavrusaAction) => Promise<string | boolean>; onBack: () => void }

export function ChavrusaView({ c, now, timeFormat, change, onBack }: Props) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [asking, setAsking] = useState<"finish" | "leave" | null>(null);
  const [older, setOlder] = useState(false);
  const me = useSession().data?.user;
  const close = () => setSheet(null);
  async function run(body: ChavrusaAction, keepOpen = false) {
    setBusy(true);
    const worked = await change(body);
    setBusy(false);
    setFailed(!worked);
    if (worked && !keepOpen) { close(); setAsking(null); }
    return worked;
  }
  const isTogether = c.unit === TOGETHER, { id } = c, p = progress(c, now.date), isActive = c.status === "active";
  const isPast = (s: Session) => s.date < now.date || (s.date === now.date && s.time <= now.time);
  const open = c.sessions.filter(s => s.status === "planned");
  const missed = open.filter(s => isPast(s) && !s.ask && s.date >= addDaysIso(now.date, -14)).slice(-3).reverse();
  const [next, ...later] = open.filter(s => !isPast(s) && !s.ask).slice(0, 4);
  const asks = isActive ? open.filter(s => s.ask) : [];
  const done = c.sessions.filter(s => s.status !== "planned" && (s.status === "done" || isPast(s))).reverse();
  const at = (w: When) => whenText(w, now.date, timeFormat);
  const place = p.left === 0 ? null : upTo(c.subject, c.unit, p.learned), isAllLearned = isActive && p.left === 0;
  const theirs = (s: Session) => s.theirs && c.joined ? ` · ${formatClockTime(s.theirs, timeFormat)} for ${c.name}` : "";
  const from = startedAt(c), moved = done.find(s => from.has(s.id));
  const covered = (s: Session) => isTogether ? lengthText(s.minutes) : from.has(s.id) ? spanText(c.subject, c.unit, from.get(s.id)!, s.amount!) : `Learned ${lengthText(s.minutes)}`;
  const quiet = "min-h-11 text-left text-sm font-semibold text-brand";

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <PageHeader title={c.name} back={{ label: "Back to chavrusas", onClick: onBack }}>
        {isActive && <Button size="sm" variant="ghost" aria-label="Change what or when" onClick={() => setSheet({ kind: "edit" })}><Pencil className="h-5 w-5" aria-hidden="true" /></Button>}
      </PageHeader>
      {failed && <Card role="alert" className="p-4 text-sm text-text">That didn’t save. Check your connection and try again.</Card>}

      {!isActive ? <Siyum c={c} p={p} at={at} busy={busy} onDate={() => setSheet({ kind: "siyum" })} onReopen={() => run({ action: "reopen", id })} /> : (
        <section aria-label="Where you’re holding" className="space-y-4">
          <div className="flex items-center gap-4">
            <Pair c={c} size="lg" />
            <div className="min-w-0"><h2 className="break-words text-2xl font-bold leading-tight text-text">{c.subject}</h2><p className="text-sm text-text-muted">{slotsText(c.slots, timeFormat)}</p></div>
          </div>
          {isTogether
            ? <OpenSefer holding={<PageWords main label="You’ve learned" big={`${p.times} ${p.times === 1 ? "time" : "times"}`} />} last={p.times ? <PageWords label="Together for" big={lengthText(p.minutes)} /> : <span className="text-base text-text-muted">Your first time is coming up.</span>} />
            : <OpenSefer href={place && sefariaUrl(c.subject, c.unit, p.learned, { mishnah, tanach })} holding={place ? <PageWords main label="You’re holding at" big={place} /> : <PageWords main label={c.subject} big="Finished" />}
                last={moved ? <PageWords label="Last time" big={covered(moved)} small={dayText(moved.date)} /> : <span className="text-base text-text-muted">{p.learned ? "Your place is saved." : "Your first page together."}</span>} />}
          {!isTogether && <div>
            {c.total && <TriColorProgressBar className="mb-2 h-2.5" done={p.learned} missed={0} total={c.total} />}
            <p className="text-sm tabular-nums text-text">{c.total ? `${p.learned} of ${amountText(c.total, c.unit)}` : `${amountText(p.learned, c.unit)} learned`}</p>
            {p.finishesOn && <p className="text-sm text-text-muted">At this pace, your siyum is around {dayText(p.finishesOn, "full")}.</p>}
            {p.catchUp > 0 && <button type="button" className={quiet} onClick={() => setSheet({ kind: "log", makeup: p.catchUp })}>Make up {amountText(p.catchUp, c.unit)}</button>}
          </div>}
          {isAllLearned && <div className="rounded-2xl bg-info-soft p-5 text-center"><p className="text-xl font-bold text-text">You finished {c.subject}! Mazel tov!</p><Button className="mt-4 w-full gap-2" disabled={busy} onClick={() => run({ action: "finish", id })}><Award className="h-5 w-5" aria-hidden="true" />Make a siyum</Button></div>}
        </section>
      )}

      {asks.map(s => (
        <div key={s.id} role="group" aria-label="Asked to move" className="flex items-start gap-3">
          <span aria-hidden="true" className="mt-1"><Avatar name={s.ask!.mine ? me?.name || "You" : c.name} imageUrl={s.ask!.mine ? me?.image : c.avatar} /></span>
          <Card className="min-w-0 flex-1 rounded-tl-lg p-4">
            <p className="text-base leading-relaxed text-text">{s.ask!.mine ? "You asked" : `${c.name} asked`} to move {at(s)} to <strong>{at(s.ask!)}</strong>.</p>
            {s.ask!.mine ? <div className="mt-1 flex items-center justify-between gap-3"><p className="text-sm text-text-muted">Waiting for {c.name}.</p><Button size="sm" variant="ghost" disabled={busy} onClick={() => run({ action: "answer", id, sessionId: s.id, yes: false })}>Take it back</Button></div> : (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button size="sm" className="col-span-2" disabled={busy} onClick={() => run({ action: "answer", id, sessionId: s.id, yes: true })}>That works</Button>
                <Button size="sm" variant="secondary" onClick={() => setSheet({ kind: "move", session: s })}>Other time</Button>
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => run({ action: "answer", id, sessionId: s.id, yes: false })}>Keep it</Button>
              </div>
            )}
          </Card>
        </div>
      ))}
      {isActive && missed.length > 0 && (
        <Card aria-label="Did you learn?" className="p-5">
          <h2 className="text-lg font-bold text-text">Did you and {c.name} learn?</h2>
          <ul className="mt-2 divide-y divide-line/60">
            {missed.map(s => (
              <li key={s.id} className="space-y-3 py-3 last:pb-0"><p className="text-base text-text">{at(s)}</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button size="sm" variant="secondary" aria-label={`No, not ${at(s)}`} disabled={busy} onClick={() => run({ action: "skip", id, sessionId: s.id })}>Not this time</Button>
                  <Button size="sm" aria-label={`Yes, ${at(s)}`} onClick={() => setSheet({ kind: "log", session: s })}>We learned</Button></div></li>
            ))}
          </ul>
        </Card>
      )}

      {isActive && !isAllLearned && (next || !asks.length) && (
        <Card aria-label="Next time" className="p-5">
          {next ? <>
            <h2 className="text-base text-text-muted">{dayOf(next, now.date)}</h2>
            <p className="text-4xl font-bold leading-tight tabular-nums text-info">{formatClockTime(next.time, timeFormat)}</p>
            <p className="mt-1 text-sm text-text-muted">{lengthText(next.minutes)}{theirs(next)}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {next.date === now.date && <Button className="flex-1 whitespace-nowrap" onClick={() => setSheet({ kind: "log", session: next })}>We learned</Button>}
              <Button variant="secondary" className="flex-1 whitespace-nowrap" onClick={() => setSheet({ kind: "change", session: next })}>Can’t make it?</Button>
            </div>
          </> : <p className="text-base text-text-muted">Nothing else in the next few weeks.</p>}
          {later.length > 0 && <div className="mt-5 border-t border-line/60 pt-3">
            <h3 className="text-sm text-text-muted">After that</h3>
            <ul>{later.map(s => <li key={s.id}><button type="button" aria-label={`Change ${at(s)}`} onClick={() => setSheet({ kind: "change", session: s })} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg text-left text-base text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><span>{dayOf(s, now.date)}</span><span className="tabular-nums">{formatClockTime(s.time, timeFormat)}</span></button></li>)}</ul>
          </div>}
        </Card>
      )}
      {!c.joined && isActive && <Invite c={c} change={change} />}

      {(isActive || done.length > 0) && (
        <section aria-label="What you’ve learned" className="px-1 pt-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3"><h2 className="text-lg font-bold text-text">What you’ve learned</h2>{p.times > 0 && <p className="text-sm text-text-muted">{p.times} {p.times === 1 ? "time" : "times"} · {lengthText(p.minutes)}</p>}</div>
          {isActive && <button type="button" onClick={() => setSheet({ kind: "log" })} className={cn(quiet, "flex items-center gap-1")}><Plus className="h-4 w-4" aria-hidden="true" />Add a time we learned</button>}
          <ul className="divide-y divide-line/60">
            {done.slice(0, older ? undefined : 5).map(s => {
              const words = <><span className="text-text-muted">{dayText(s.date)}</span><span className={cn("min-w-0 text-right", s.status === "done" ? "font-serif text-lg font-semibold text-text" : "text-text-muted")}>{s.status === "done" ? covered(s) : "Skipped"}</span></>;
              const row = "flex min-h-12 w-full items-center justify-between gap-3 py-2 text-left text-base";
              return <li key={s.id}>{isActive ? <button type="button" aria-label={`Change ${dayText(s.date)}: ${s.status === "done" ? covered(s) : "Skipped"}`} onClick={() => setSheet({ kind: "log", session: s })} className={cn(row, "rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand")}>{words}</button> : <div className={row}>{words}</div>}</li>;
            })}
          </ul>
          {done.length > 5 && !older && <button type="button" onClick={() => setOlder(true)} className={quiet}>Show all {done.length}</button>}
        </section>
      )}

      <div className="flex flex-col items-start pt-2">
        <Link href={`/people?chavrusa=${id}`} className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-text-muted">{c.name} in People</Link>
        {isActive && <Link href="/goals" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-text-muted">See it in Goals</Link>}
        {isActive && !isTogether && !isAllLearned && p.times > 0 && (asking === "finish"
          ? <Confirm text={`Finish ${c.subject} and make a siyum? Sessions still ahead come off the calendar.`} yes="Yes, finish" busy={busy} onYes={() => run({ action: "finish", id })} onNo={() => setAsking(null)} />
          : <Button size="sm" variant="ghost" onClick={() => setAsking("finish")}>We finished it</Button>)}
        {asking === "leave"
          ? <Confirm text={c.joined ? `Stop learning with ${c.name}? This page goes away for you, and ${c.name} keeps it. What you learned stays in your goals.` : "Remove this chavrusa? What you learned stays in your goals."} yes={c.joined ? "Yes, stop" : "Yes, remove"} busy={busy}
              onYes={async () => { if (await run({ action: "leave", id })) onBack(); }} onNo={() => setAsking(null)} />
          : <Button size="sm" variant="ghost" onClick={() => setAsking("leave")}>{c.joined ? "Stop this chavrusa" : "Remove this chavrusa"}</Button>}
      </div>

      {sheet?.kind === "change" && <ResponsiveDialog open onClose={close} title={at(sheet.session)}>
        <div className="space-y-2">
          <Button className="w-full" aria-label={`Move ${at(sheet.session)}`} onClick={() => setSheet({ kind: "move", session: sheet.session })}>{c.joined ? "Ask for another time" : "Find another time"}</Button>
          <Button variant="secondary" className="w-full" aria-label={`Skip ${at(sheet.session)}`} disabled={busy} onClick={() => run({ action: "skip", id, sessionId: sheet.session.id })}>Skip this one</Button>
        </div>
      </ResponsiveDialog>}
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
  const words = `Mazel tov! ${c.name} and I finished ${c.subject}: ${amountText(p.together, c.unit)} in ${p.times} ${p.times === 1 ? "session" : "sessions"}.${c.siyum ? ` The siyum is ${dayText(c.siyum.date, "long")} at ${formatClockTime(c.siyum.time, "12h")}.` : ""}`;
  async function share() {
    if (navigator.share) { await navigator.share({ text: words }).catch(() => {}); return; }
    await navigator.clipboard.writeText(words).then(() => setNote("Copied. Paste it into a message."), () => setNote("Couldn’t copy it."));
  }
  return (
    <section aria-label="Siyum" className="space-y-5 text-center">
      <SeferCover subject={c.subject}>
        <p>You and {c.name}</p>
        {p.first && p.last && <p className="mt-1 text-sm">{dayText(p.first, p.first.slice(0, 4) === p.last.slice(0, 4) ? "brief" : "dated")} – {dayText(p.last, "dated")}</p>}
      </SeferCover>
      <p className="mx-auto max-w-sm text-balance text-lg leading-relaxed text-text">{amountText(p.together, c.unit)} over {p.times} {p.times === 1 ? "session" : "sessions"}, {lengthText(p.minutes)} together.</p>
      <div className="space-y-2">
        {c.siyum && <p className="pb-1 text-base text-text">The siyum is <strong className="text-info">{at(c.siyum)}</strong>.</p>}
        <Button className="w-full gap-2" variant={c.siyum ? "primary" : "secondary"} onClick={share}><Send className="h-5 w-5" aria-hidden="true" />Share the news</Button>
        <Button className="w-full gap-2" variant={c.siyum ? "secondary" : "primary"} onClick={onDate}><CalendarClock className="h-5 w-5" aria-hidden="true" />{c.siyum ? "Change the time" : "Set a time for the siyum"}</Button>
        {note && <p role="status" className="text-sm text-text">{note}</p>}
        <Button size="sm" variant="ghost" disabled={busy} onClick={onReopen}>Not finished yet? Go back to learning</Button>
      </div>
    </section>
  );
}
