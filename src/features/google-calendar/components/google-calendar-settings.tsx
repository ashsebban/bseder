"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { fetchApi } from "@/lib/api-client";
import { SettingsGroup, SettingsToggle } from "@/features/settings/components/settings-fields";
import type { GoogleCalendarInfo } from "../lib/events";

interface Status { available: boolean; calendars: GoogleCalendarInfo[] | null; ended?: boolean }
const RESULTS: Record<string, string> = {
  connected: "Connected. Your events are on your calendar now.",
  cancelled: "Nothing was connected.",
  incomplete: "Google Calendar needs both boxes ticked on Google’s page. Please try again.",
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
    setStatus({ available: true, calendars });
    setMessage("");
    try {
      await fetchApi("/api/google-calendar", { method: "PUT", body: JSON.stringify({ hidden: calendars.filter(c => !c.shown).map(c => c.id) }) });
    } catch { setStatus(before); setMessage("That change wasn’t saved. Please try again."); }
  }
  async function disconnect() {
    setBusy(true);
    try {
      await fetchApi("/api/google-calendar", { method: "DELETE" });
      setStatus({ available: true, calendars: null });
      setMessage("Disconnected. Beseder can’t see your Google Calendar anymore.");
    } catch { setMessage("That didn’t work. Please try again."); }
    setBusy(false);
  }

  if (!failed && !status?.available) return null;
  const calendars = status?.calendars;
  return (
    <SettingsGroup title="Google Calendar" description="See your Google events next to your goals. Beseder can only look: it can’t change your calendar, and it doesn’t save your events.">
      {message && <p role="status" className="py-3 text-sm text-text">{message}</p>}
      {failed ? (
        <div className="flex items-center justify-between gap-3 py-3 text-sm text-text"><p>Google Calendar didn’t load.</p><Button size="sm" variant="secondary" onClick={load}>Try again</Button></div>
      ) : calendars ? <>
        {calendars.map(c => <SettingsToggle key={c.id} label={c.name} value={c.shown} onChange={shown => void save(calendars.map(x => x.id === c.id ? { ...x, shown } : x))} />)}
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
