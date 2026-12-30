"use client";

import { useState } from "react";
import { KeyRound, LogIn, ShieldCheck, TriangleAlert, UserPlus, type LucideIcon } from "lucide-react";
import { callName } from "@/features/usage/lib/names";
import { cn } from "@/lib/cn";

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
/** A crash is saved as "api/goals PUT: ErrorName". Says which part of the app that is. */
function inWords({ type, details }: LogEntry) {
  const split = type === "error" && details ? details.indexOf(": ") : -1;
  return split < 0 ? details : `${callName(details!.slice(0, split))} · ${details!.slice(split + 2)}`;
}
const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s/g, "").toLowerCase();

export function AdminLog({ log }: { log: LogEntry[] }) {
  const [kind, setKind] = useState("all");
  const types = Object.keys(KINDS).filter(type => log.some(l => l.type === type));
  const days: { name: string; entries: LogEntry[] }[] = [];
  for (const entry of log) {
    if (kind !== "all" && entry.type !== kind) continue;
    const name = dayOf(entry.createdAt);
    if (days.at(-1)?.name !== name) days.push({ name, entries: [] });
    days.at(-1)!.entries.push(entry);
  }
  if (!log.length) return <p className="px-1 text-base text-text-muted">Nothing yet. Sign-ins, password resets and crashes show here.</p>;
  return (
    <div className="space-y-4">
      {types.length > 1 && <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
        {["all", ...types].map(type => (
          <button key={type} type="button" aria-pressed={kind === type} onClick={() => setKind(type)}
            className={cn("min-h-11 rounded-full border px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", kind === type ? "border-brand bg-brand-soft text-brand" : "border-line bg-surface text-text-muted")}>{type === "all" ? "Everything" : kindOf(type).many}</button>
        ))}
      </div>}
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
                    <div className="flex items-baseline justify-between gap-3"><p className="text-sm font-semibold text-text">{one}</p><p className="shrink-0 text-sm text-text-muted">{timeOf(entry.createdAt)}</p></div>
                    {entry.userEmail && <p className="truncate text-sm text-text-muted">{entry.userEmail}</p>}
                    {entry.details && <p className="break-words text-sm text-text-muted">{inWords(entry)}</p>}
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
