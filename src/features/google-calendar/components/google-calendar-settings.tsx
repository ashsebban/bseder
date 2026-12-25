"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { fetchApi } from "@/lib/api-client";
import { SettingsGroup, SettingsToggle } from "@/features/settings/components/settings-fields";
import type { GoogleCalendarInfo } from "../lib/events";

interface Status { available: boolean; calendars: GoogleCalendarInfo[] | null; canAddPlans?: boolean; sendingPlans?: boolean; ended?: boolean }
const RESULTS: Record<string, string> = {
  connected: "Connected. Your events are on your calendar now.",
  cancelled: "Nothing was connected.",
  incomplete: "Google Calendar needs both boxes ticked on Google’s page. Please try again.",
  plans: "Done. Your plans are being added to a Beseder calendar in Google.",
  "plans-incomplete": "Your plans weren’t added, because Google didn’t get your permission. If Google shows checkboxes, tick them all.",
  failed: "That didn’t work. Please try again.",
};

export function GoogleCalendarSettings() {
  const [status, setStatus] = useState<Status | null>(null);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    setFailed(false);
    fetchApi<Status>("/api/google-calendar").then(setStatus).catch(() => setFailed(true));
  }, []);
  useEffect(() => {
    load();
    const url = new URL(window.location.href), result = url.searchParams.get("google");
    if (!result) return;
    setMessage(RESULTS[result] ?? "");
    url.searchParams.delete("google");
    window.history.replaceState(window.history.state, "", url);
  }, [load]);

  async function save(calendars: GoogleCalendarInfo[]) {
    const before = status;
    setStatus({ ...status, available: true, calendars });
    setMessage("");
    try {
      await fetchApi("/api/google-calendar", { method: "PUT", body: JSON.stringify({ hidden: calendars.filter(c => !c.shown).map(c => c.id) }) });
    } catch { setStatus(before); setMessage("That change wasn’t saved. Please try again."); }
  }
  async function sendPlans(on: boolean) {
    if (busy) return;
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    setBusy(true); setMessage("");
    if (on && !status?.canAddPlans) { window.location.assign("/api/google-calendar/connect?" + new URLSearchParams({ plans: timeZone })); return; }
    try {
      await fetchApi("/api/google-calendar/plans", { method: "PUT", body: JSON.stringify({ on, timeZone }) });
      setStatus(was => was && { ...was, sendingPlans: on });
      setMessage(on ? RESULTS.plans! : "The Beseder calendar was removed from Google. Your plans are still here.");
    } catch { setMessage("That didn’t work. Please try again."); }
    setBusy(false);
  }
  async function disconnect() {
    setBusy(true);
    try {
      const { removed } = await fetchApi<{ removed: boolean }>("/api/google-calendar", { method: "DELETE" });
      setStatus({ available: true, calendars: null });
      setMessage("Disconnected. Beseder can’t see your Google Calendar anymore." + (removed ? "" : " The Beseder calendar may still be in Google. You can delete it there."));
    } catch { setMessage("That didn’t work. Please try again."); }
    setBusy(false);
  }

  if (!failed && !status?.available) return null;
  const calendars = status?.calendars;
  return (
    <SettingsGroup title="Google Calendar" description="See your Google events next to your goals. Beseder can’t change the calendars you already have, and it doesn’t save your events.">
      {message && <p role="status" className="py-3 text-sm text-text">{message}</p>}
      {failed ? (
        <div className="flex items-center justify-between gap-3 py-3 text-sm text-text"><p>Google Calendar didn’t load.</p><Button size="sm" variant="secondary" onClick={load}>Try again</Button></div>
      ) : calendars ? <>
        {calendars.map(c => <SettingsToggle key={c.id} label={c.name} value={c.shown} onChange={shown => void save(calendars.map(x => x.id === c.id ? { ...x, shown } : x))} />)}
        <SettingsToggle label="Copy my plans to Google" value={!!status?.sendingPlans} onChange={on => void sendPlans(on)}
          description={status?.sendingPlans
            ? "Anything with a time, today and for the next two weeks, is in a separate calendar called Beseder. Make changes here, not in Google. Turning this off deletes that calendar from Google, and your plans stay here."
            : "Puts anything with a time, today and for the next two weeks, in a separate calendar called Beseder. If this is a work account, your workplace may be able to see it."} />
        <div className="py-3"><Button size="sm" variant="secondary" disabled={busy} onClick={() => void disconnect()}>Disconnect</Button></div>
      </> : (
        <div className="space-y-2 py-3">
          {status?.ended && <p className="text-sm text-text">Google ended the connection. Connect again to see your events.</p>}
          <Button size="sm" disabled={busy} onClick={() => { setBusy(true); window.location.assign("/api/google-calendar/connect"); }}>Connect Google Calendar</Button>
        </div>
      )}
    </SettingsGroup>
  );
}
