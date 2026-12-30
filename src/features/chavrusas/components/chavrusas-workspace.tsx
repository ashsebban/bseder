"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { WAITING_CHANGED } from "@/components/layout/use-nav-tabs";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-bar";
import { formatClockTime } from "@/features/calendar/lib/time-format";
import { Face } from "@/features/people/components/face";
import { PeoplePicker } from "@/features/people/components/people-picker";
import { useDirectory } from "@/features/people/lib/api";
import { TriColorProgressBar } from "@/features/goals/components/tri-color-progress-bar";
import type { CalendarTimeFormat } from "@/features/settings/types/calendar-preferences";
import type { ChavrusaAction } from "../../../../app/api/chavrusas/route";
import { act, load, myZone } from "../lib/api";
import { progress, upTo, type Chavrusa } from "../lib/learning";
import { clockIn } from "../lib/when";
import { ChavrusaForm } from "./chavrusa-form";
import { ChavrusaView } from "./chavrusa-view";
import { OpenSefer, PageWords, Pair, Shelf } from "./sefer";
import { dayOf } from "./text";

const LOOK_EVERY = 20_000;
const fromAddress = () => new URLSearchParams(window.location.search).get("with");

export function ChavrusasWorkspace({ timeFormat }: { timeFormat: CalendarTimeFormat }) {
  const [all, setAll] = useState<Chavrusa[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  /** Set when they came from someone's card in People. */
  const [personId, setPersonId] = useState<string | null>(null);
  const directory = useDirectory(adding), person = directory.people?.find(p => p.id === personId);
  /** Who the new chavrusa is with: someone from People, or a name that was just typed. */
  const [newName, setNewName] = useState(""), stop = () => { setAdding(false); setPersonId(null); setNewName(""); };
  const acting = useRef(0);
  const refresh = useCallback(() => {
    const started = acting.current;
    // An answer from before something was changed here is out of date.
    return load().then(found => { if (started === acting.current) { setAll(found); setFailed(false); } }, () => setFailed(true));
  }, []);
  useEffect(() => {
    setOpenId(fromAddress());
    const asked = new URLSearchParams(window.location.search);
    if (asked.get("new") === "1") {
      setAdding(true);
      setPersonId(asked.get("person"));
      window.history.replaceState(null, "", window.location.pathname);
    }
    void refresh();
    const look = () => { if (document.visibilityState === "visible") void refresh(); };
    const timer = setInterval(look, LOOK_EVERY), back = () => setOpenId(fromAddress());
    document.addEventListener("visibilitychange", look);
    window.addEventListener("popstate", back);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", look); window.removeEventListener("popstate", back); };
  }, [refresh]);
  function show(id: string | null) {
    setOpenId(id);
    window.history.pushState(null, "", id ? `?with=${id}` : window.location.pathname);
    window.scrollTo(0, 0);
  }
  /** Answers the invite's token if there is one, and false if it didn't work. */
  async function change(body: ChavrusaAction): Promise<string | boolean> {
    acting.current += 1;
    try {
      const { chavrusas, token } = await act(body);
      acting.current += 1;
      setAll(chavrusas);
      window.dispatchEvent(new Event(WAITING_CHANGED));
      return token ?? true;
    } catch { return false; }
  }

  const now = clockIn(myZone(), Date.now());
  const open = all?.find(c => c.id === openId);
  if (open) return <ChavrusaView key={open.id} c={open} now={now} timeFormat={timeFormat} change={change} onBack={() => show(null)} />;
  const soonest = (c: Chavrusa) => { const s = nextOf(c, now.date); return s ? s.date + s.time : "~"; };
  const active = (all?.filter(c => c.status === "active") ?? []).sort((a, b) => soonest(a).localeCompare(soonest(b))), finished = all?.filter(c => c.status === "finished") ?? [];
  const [first, ...rest] = active;
  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <PageHeader title="Chavrusas">{!!all?.length && <Button size="sm" variant="secondary" className="gap-1" onClick={() => setAdding(true)}><Plus className="h-4 w-4" aria-hidden="true" />New</Button>}</PageHeader>
      {!all ? (failed
        ? <Card className="flex items-center justify-between gap-3 p-4 text-sm text-text"><p>Your chavrusas didn’t load.</p><Button size="sm" variant="secondary" onClick={() => void refresh()}>Try again</Button></Card>
        : <p role="status" className="py-6 text-sm text-text-muted">Loading…</p>) : !all.length ? (
        <div className="space-y-6 px-2 py-6 text-center">
          <div aria-hidden="true" className="mx-auto max-w-xs"><OpenSefer holding={<PageWords main label="You’re holding at" big="2a" />} last={<span className="font-serif text-xl text-text-muted">Your first page together</span>} /></div>
          <div className="space-y-2"><h2 className="text-2xl font-bold text-text">Who do you learn with?</h2>
            <p className="mx-auto max-w-sm text-base text-text-muted">Pick a sefer and a time. Beseder puts it on your calendar and keeps your place, all the way to the siyum.</p></div>
          <Button className="w-full max-w-xs" onClick={() => setAdding(true)}>Set up a chavrusa</Button>
        </div>
      ) : <>
        {first && <NextUp c={first} today={now.date} timeFormat={timeFormat} onOpen={() => show(first.id)} />}
        {rest.length > 0 && <Card><ul className="divide-y divide-line/60">{rest.map(c => <li key={c.id}><Row c={c} today={now.date} timeFormat={timeFormat} onOpen={() => show(c.id)} /></li>)}</ul></Card>}
        {finished.length > 0 && <section aria-labelledby="finished" className="space-y-3 pt-2"><h2 id="finished" className="text-base font-bold text-text">Finished together</h2><Shelf finished={finished} onOpen={show} /></section>}
      </>}
      {adding && (person || newName
        ? <ChavrusaForm key={person?.id ?? newName} who={person ?? { name: newName }} onChange={() => { setPersonId(null); setNewName(""); }} onClose={stop} onSave={async details => !!await change({ action: "create", zone: myZone(), details, ...(person ? { person: person.id } : {}) })} />
        : (!personId || directory.people || directory.failed) && <PeoplePicker title="Who are you learning with?" people={directory.people} failed={directory.failed} onRetry={directory.load} onClose={stop} onPick={p => setPersonId(p.id)} onNew={setNewName} />)}
    </div>
  );
}

const nextOf = (c: Chavrusa, today: string) => c.sessions.find(s => s.status === "planned" && s.date >= today);
const isAsked = (c: Chavrusa) => c.sessions.some(s => s.ask && !s.ask.mine);
/** What you're learning and where you are in it: "Makkos · 11a". */
function what(c: Chavrusa, today: string) {
  const p = progress(c, today), place = p.left === 0 ? "ready for a siyum" : p.learned ? upTo(c.subject, c.unit, p.learned) : null;
  return c.subject + (place ? ` · ${place}` : "");
}
interface One { c: Chavrusa; today: string; timeFormat: CalendarTimeFormat; onOpen: () => void }

/** The one you're learning with soonest. */
function NextUp({ c, today, timeFormat, onOpen }: One) {
  const p = progress(c, today), next = nextOf(c, today);
  return (
    <Card>
      <button type="button" onClick={onOpen} className="w-full rounded-2xl p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
        <span className="flex items-center gap-4">
          <Pair c={c} size="lg" />
          <span className="min-w-0 flex-1"><span className="block break-words text-xl font-bold leading-tight text-text">{c.name}</span><span className="block break-words text-base text-text-muted">{what(c, today)}</span></span>
        </span>
        {next && <span className="mt-5 block"><span className="block text-base text-text-muted">{dayOf(next, today)}</span><span className="block text-4xl font-bold leading-tight tabular-nums text-info">{formatClockTime(next.time, timeFormat)}</span></span>}
        {isAsked(c) && <span className="mt-2 block text-sm font-semibold text-brand">Asked to move a session</span>}
        {c.total && <span className="mt-5 block"><TriColorProgressBar done={p.learned} missed={0} total={c.total} /></span>}
      </button>
    </Card>
  );
}
function Row({ c, today, timeFormat, onOpen }: One) {
  const next = nextOf(c, today);
  return (
    <button type="button" onClick={onOpen} className="flex min-h-20 w-full items-center gap-3 rounded-2xl px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
      <Face person={c} />
      <span className="min-w-0 flex-1"><span className="block break-words text-base font-bold text-text">{c.name}</span><span className="block break-words text-sm text-text-muted">{what(c, today)}</span>
        {isAsked(c) && <span className="block text-sm font-semibold text-brand">Asked to move a session</span>}</span>
      {next && <span className="shrink-0 text-right text-sm"><span className="block text-text-muted">{dayOf(next, today)}</span><span className="block font-semibold text-info">{formatClockTime(next.time, timeFormat)}</span></span>}
    </button>
  );
}
