"use client";

import { useState } from "react";
import { KeyRound, LogIn, ShieldCheck, TriangleAlert, UserPlus, type LucideIcon } from "lucide-react";
import { crashInWords } from "@/features/usage/lib/crashes";
import { cn } from "@/lib/cn";
import { Chips } from "@/components/ui/chips";

export interface LogEntry { id: string; type: string; userEmail: string | null; details: string | null; createdAt: string }

const KINDS: Record<string, { one: string; many: string; icon: LucideIcon; look?: string }> = {
  error: { one: "Something broke", many: "Crashes", icon: TriangleAlert, look: "bg-destructive-soft text-destructive" },
  signup: { one: "Joined", many: "Joined", icon: UserPlus, look: "bg-success-soft text-success" },
  signin: { one: "Signed in", many: "Sign-ins", icon: LogIn },
  "password-reset": { one: "Password reset", many: "Password resets", icon: KeyRound },
  "admin-action": { one: "Admin change", many: "Admin changes", icon: ShieldCheck },
};
const kindOf = (type: string) => KINDS[type] ?? { one: type, many: type, icon: ShieldCheck };
const dayOf = (iso: string) => {
  const day = new Date(iso).toDateString(), now = new Date(), yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return day === now.toDateString() ? "Today" : day === yesterday.toDateString() ? "Yesterday" : new Date(iso).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
};
const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s/g, "").toLowerCase();

export function AdminLog({ log }: { log: LogEntry[] }) {
  const [kind, setKind] = useState("all");
  const types = Object.keys(KINDS).filter(type => log.some(l => l.type === type));
  const days: { name: string; entries: (LogEntry & { times: number })[] }[] = [];
  for (const entry of log) {
    if (kind !== "all" && entry.type !== kind) continue;
    const name = dayOf(entry.createdAt);
    if (days.at(-1)?.name !== name) days.push({ name, entries: [] });
    const entries = days.at(-1)!.entries, last = entries.at(-1);
    if (last && last.type === entry.type && last.userEmail === entry.userEmail && last.details === entry.details) last.times += 1;
    else entries.push({ ...entry, times: 1 });
  }
  if (!log.length) return <p className="px-1 text-base text-text-muted">Nothing yet. Sign-ins, password resets and crashes show here.</p>;
  return (
    <div className="space-y-4">
      {types.length > 1 && <Chips label="Show" value={kind} onChange={setKind} options={["all", ...types].map(type => ({ value: type, label: type === "all" ? "Everything" : kindOf(type).many }))} />}
      {days.map(day => (
        <section key={day.name} aria-label={day.name}>
          <h2 className="mb-1.5 px-1 text-sm font-semibold text-text-muted">{day.name}</h2>
          <ul className="divide-y divide-line/60 rounded-2xl border border-line bg-surface px-4">
            {day.entries.map(entry => {
              const { one, icon: Icon, look } = kindOf(entry.type);
              return (
                <li key={entry.id} className="flex items-start gap-3 py-3">
                  <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", look ?? "bg-surfaceMuted text-text-muted")}><Icon className="h-4 w-4" aria-hidden="true" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3"><p className="text-sm font-semibold text-text">{one}{entry.times > 1 && <span className="font-normal text-text-muted"> · {entry.times} times</span>}</p><p className="shrink-0 text-sm text-text-muted">{timeOf(entry.createdAt)}</p></div>
                    {entry.userEmail && <p className="truncate text-sm text-text-muted">{entry.userEmail}</p>}
                    {entry.details && (entry.type === "error" ? <Crash details={entry.details} /> : <p className="break-words text-sm text-text-muted">{entry.details}</p>)}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Crash({ details }: { details: string }) {
  const { where, what, code } = crashInWords(details);
  return <><p className="break-words text-sm text-text">{where}: {what.charAt(0).toLowerCase() + what.slice(1)}.</p>{code && <p className="break-all text-xs text-text-muted">{code}</p>}</>;
}
