"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { getVersionStatus, switchVersion, undoVersionSwitch, type VersionStatus } from "@/features/settings/actions/version-actions";
import type { Gender } from "@/features/settings/types/calendar-preferences";
import { SettingsChoice, SettingsGroup } from "./settings-fields";

type Version = "male" | "female";
const NAMES: Record<Version, string> = { male: "men’s", female: "women’s" };
const FAILED = "That didn’t work. Check your connection and try again.";

export function VersionSwitcher({ gender }: { gender: Gender }) {
  const [status, setStatus] = useState<VersionStatus | null>(null);
  const [asking, setAsking] = useState<Version | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const now = status?.gender ?? gender;

  useEffect(() => {
    let stopped = false;
    getVersionStatus().then(s => { if (stopped) return; if ("error" in s) setError(s.error); else setStatus(s); })
      .catch(() => { if (!stopped) setError(FAILED); });
    return () => { stopped = true; };
  }, []);

  async function run(change: () => Promise<{ error?: string }>) {
    setBusy(true); setError("");
    try {
      const result = await change();
      if (!result.error) { window.location.assign("/settings?tab=my-judaism"); return; }
      setError(result.error);
    } catch { setError(FAILED); }
    setBusy(false);
  }
  function choose(to: Version) {
    if (busy || to === now) return;
    if (status?.undo?.from === to) void run(undoVersionSwitch);
    else setAsking(to);
  }

  const undoing = !!asking && status?.undo?.from === asking;
  const removed = asking && status ? status.wouldRemove[asking] : [];
  const until = status?.undo && new Date(status.undo.until).toLocaleString("en-US", { weekday: "long", hour: "numeric", minute: "2-digit" });
  return (
    <SettingsGroup title="Your version" description="The men’s and women’s versions have different menus and ready-made goals.">
      <SettingsChoice label="I am a" value={now} options={[{ value: "male", label: "Man" }, { value: "female", label: "Woman" }]} onChange={v => choose(v as Version)} />
      {until && (
        <div className="space-y-2 py-3">
          <p className="text-sm text-text">You can undo your switch until {until}. Goals it removed will come back with their history.</p>
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => void run(undoVersionSwitch)}>Undo switch</Button>
        </div>
      )}
      {error && !asking && <p role="alert" className="py-3 text-sm text-destructive">{error}</p>}
      <ResponsiveDialog open={!!asking} onClose={() => { if (!busy) { setAsking(null); setError(""); } }}
        title={asking ? `Switch to the ${NAMES[asking]} version?` : ""}
        footer={<div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" disabled={busy} onClick={() => { setAsking(null); setError(""); }}>Cancel</Button>
          <Button disabled={busy || !status} onClick={() => { if (asking) void run(() => switchVersion(asking)); }}>{busy ? "Switching…" : "Switch"}</Button>
        </div>}>
        <div className="space-y-3 text-base leading-relaxed text-text">
          <p>Your menus and ready-made goals will change.</p>
          {!status ? (!error && <p role="status">Checking your goals…</p>) : undoing ? <p>This undoes your last switch, so the goals it removed will come back.</p> : removed.length > 0 ? (
            <>
              <div>
                <p className="font-semibold">These goals and their history will be removed:</p>
                <ul className="ms-5 mt-1 list-disc">{removed.map((title, i) => <li key={i}>{title}</li>)}</ul>
              </div>
              <p>You’ll have 24 hours to undo it and get them back. After that, they’re gone.</p>
            </>
          ) : <p>None of your goals will be removed.</p>}
          <p>Goals you made yourself will stay.</p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
      </ResponsiveDialog>
    </SettingsGroup>
  );
}
