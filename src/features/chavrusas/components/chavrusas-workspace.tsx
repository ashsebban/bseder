"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronRight, Plus, Users } from "lucide-react";
import { WAITING_CHANGED } from "@/components/layout/use-nav-tabs";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-bar";
import { formatClockTime } from "@/features/calendar/lib/time-format";
import { TriColorProgressBar } from "@/features/goals/components/tri-color-progress-bar";
import type { CalendarTimeFormat } from "@/features/settings/types/calendar-preferences";
import type { ChavrusaAction } from "../../../../app/api/chavrusas/route";
import { act, load, myZone } from "../lib/api";
import { amountText, lengthText, progress, TOGETHER, type Chavrusa } from "../lib/learning";
import { clockIn } from "../lib/when";
import { ChavrusaForm } from "./chavrusa-form";
import { ChavrusaView } from "./chavrusa-view";
import { dayName } from "./text";

const LOOK_EVERY = 20_000;
const fromAddress = () => new URLSearchParams(window.location.search).get("with");

export function ChavrusasWorkspace({ timeFormat }: { timeFormat: CalendarTimeFormat }) {
  const [all, setAll] = useState<Chavrusa[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const acting = useRef(0);
  const refresh = useCallback(() => {
    const started = acting.current;
    // An answer from before something was changed here is out of date.
    return load().then(found => { if (started === acting.current) { setAll(found); setFailed(false); } }, () => setFailed(true));
  }, []);
  useEffect(() => {
    setOpenId(fromAddress());
    if (new URLSearchParams(window.location.search).get("new") === "1") {
      setAdding(true);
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
  const active = all?.filter(c => c.status === "active") ?? [], finished = all?.filter(c => c.status === "finished") ?? [];
  return (
    <div className="mx-auto w-full max-w-2xl space-y-3">
      <PageHeader title="Chavrusas">{!!all?.length && <Button size="sm" className="gap-1" onClick={() => setAdding(true)}><Plus className="h-4 w-4" aria-hidden="true" />New</Button>}</PageHeader>
      {!all ? (failed
        ? <Card className="flex items-center justify-between gap-3 p-4 text-sm text-text"><p>Your chavrusas didn’t load.</p><Button size="sm" variant="secondary" onClick={() => void refresh()}>Try again</Button></Card>
        : <p role="status" className="py-6 text-sm text-text-muted">Loading…</p>) : !all.length ? (
        <Card className="flex flex-col items-center gap-3 px-6 py-10 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-soft text-brand"><Users className="h-8 w-8" aria-hidden="true" /></span>
          <h2 className="text-lg font-bold text-text">Learn with someone</h2>
          <p className="max-w-sm text-base text-text-muted">Pick what you’re learning and when. It goes on your calendar, and you can work toward a siyum or just learn.</p>
          <Button className="mt-2" onClick={() => setAdding(true)}>Set up a chavrusa</Button>
        </Card>
      ) : <>
        {active.map(c => <Summary key={c.id} c={c} today={now.date} timeFormat={timeFormat} onOpen={() => show(c.id)} />)}
        {finished.length > 0 && <section aria-labelledby="finished" className="space-y-3 pt-3"><h2 id="finished" className="text-base font-bold text-text">Finished</h2>{finished.map(c => <Summary key={c.id} c={c} today={now.date} timeFormat={timeFormat} onOpen={() => show(c.id)} />)}</section>}
      </>}
      {adding && <ChavrusaForm onClose={() => setAdding(false)} onSave={async details => !!await change({ action: "create", zone: myZone(), details })} />}
    </div>
  );
}

function Summary({ c, today, timeFormat, onOpen }: { c: Chavrusa; today: string; timeFormat: CalendarTimeFormat; onOpen: () => void }) {
  const p = progress(c, today), next = c.sessions.find(s => s.status === "planned" && s.date >= today);
  const isAsked = c.status === "active" && c.sessions.some(s => s.ask && !s.ask.mine);
  return (
    <Card>
      <button type="button" onClick={onOpen} className="w-full rounded-2xl p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
        <span className="flex items-center gap-3">
          <span aria-hidden="true"><Avatar name={c.name} imageUrl={c.avatar} /></span>
          <span className="min-w-0 flex-1"><span className="block break-words text-base font-bold text-text">{c.name}</span><span className="block break-words text-sm text-text-muted">{c.subject}</span></span>
          <ChevronRight className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />
        </span>
        {c.total && <span className="mt-3 block"><TriColorProgressBar done={p.learned} missed={0} total={c.total} /></span>}
        <span className="mt-2 flex flex-wrap justify-between gap-x-3 text-sm text-text-muted">
          <span className="tabular-nums">{c.unit === TOGETHER ? p.times ? `${amountText(p.times, c.unit)} · ${lengthText(p.minutes)}` : "Just getting started" : c.total ? `${p.learned} of ${amountText(c.total, c.unit)}` : `${amountText(p.learned, c.unit)} learned`}</span>
          {isAsked ? <span className="font-semibold text-brand">Asked to move a session</span>
            : c.status === "active" && next && <span className="font-semibold text-info">{dayName(next.date, today)} {formatClockTime(next.time, timeFormat)}</span>}
        </span>
      </button>
    </Card>
  );
}
