"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/cn";
import { Chips } from "@/components/ui/chips";

export interface Person { id: string; email: string; displayName: string | null; avatarUrl: string | null; subscriptionStatus: string; isAdmin: boolean; onboardingComplete: boolean; createdAt: string; lastActive: string | null }

const date = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
function lastSeen(iso: string | null) {
  if (!iso) return "Not seen since joining";
  const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 86_400_000 + 0.5);
  return days <= 0 ? "Here today" : days === 1 ? "Here yesterday" : days < 14 ? `Here ${days} days ago` : `Last here ${date(iso)}`;
}

const week = (p: Person) => !!p.lastActive && Date.now() - Date.parse(p.lastActive) < 7 * 86_400_000;
const GROUPS = { everyone: { label: "Everyone", has: () => true }, week: { label: "Here this week", has: week }, away: { label: "Not this week", has: (p: Person) => !week(p) }, setup: { label: "Still setting up", has: (p: Person) => !p.onboardingComplete } };

export function AdminPeople({ people, total }: { people: Person[]; total: number }) {
  const [search, setSearch] = useState("");
  const [show, setShow] = useState<keyof typeof GROUPS>("everyone");
  const words = search.trim().toLowerCase();
  const found = people.filter(GROUPS[show].has).filter(p => p.email.toLowerCase().includes(words) || (p.displayName ?? "").toLowerCase().includes(words));
  return (
    <div className="space-y-3">
      <label className="flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-3 focus-within:ring-2 focus-within:ring-brand">
        <Search className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
        <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Name or email" aria-label="Search people" className="min-w-0 flex-1 bg-transparent text-base text-text outline-none placeholder:text-text-muted md:text-sm" />
      </label>
      <Chips label="Show" value={show} onChange={setShow} options={(Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map(value => ({ value, count: value === "everyone" ? total : people.filter(GROUPS[value].has).length }))
        .filter(g => g.value === "everyone" || g.count).map(({ value, count }) => ({ value, label: `${GROUPS[value].label} (${count})` }))} />
      {found.length > 0
        ? <ul className="divide-y divide-line/60 rounded-2xl border border-line bg-surface px-4">
            {found.map(p => (
              <li key={p.id} className="flex items-center gap-3 py-3">
                <Avatar name={p.displayName ?? p.email} imageUrl={p.avatarUrl} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2"><span className="truncate text-base font-semibold text-text">{p.displayName ?? p.email}</span>
                    {p.isAdmin && <Tag tone="brand">Admin</Tag>}{p.subscriptionStatus === "pro" && <Tag tone="brand">Pro</Tag>}{!p.onboardingComplete && <Tag>Still setting up</Tag>}</p>
                  {p.displayName && <p className="truncate text-sm text-text-muted">{p.email}</p>}
                  <p className="text-sm text-text-muted">{lastSeen(p.lastActive)} · Joined {date(p.createdAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        : <p className="px-1 text-base text-text-muted">{words ? "Nobody by that name or email." : "Nobody here."}</p>}
      {total > people.length && <p className="px-1 text-sm text-text-muted">These are the {people.length} who were here most recently, of {total.toLocaleString("en-US")}.</p>}
    </div>
  );
}
function Tag({ tone, children }: { tone?: "brand"; children: string }) {
  return <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold", tone ? "bg-brand-soft text-brand" : "bg-warning-soft text-warning")}>{children}</span>;
}
