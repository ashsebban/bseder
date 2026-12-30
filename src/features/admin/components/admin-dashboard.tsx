"use client";

import React, { useState } from "react";
import { Users, Activity, UserPlus, Star } from "lucide-react";
import { SegmentedTabs } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/cn";
import type { SavedTag } from "@/features/quotes/lib/tags";
import { AdminChecklist, type SavedTodo } from "./admin-checklist";
import { AdminMessages, type AdminMessage } from "./admin-messages";
import { AdminQuotes } from "./admin-quotes";
import { AdminReviews } from "./admin-reviews";
import { AdminUsage } from "./admin-usage";
import type { UsageReport } from "@/features/usage/server/report";

interface AdminStats {
  totalUsers: number;
  activeThisWeek: number;
  newThisMonth: number;
  proUsers: number;
}

interface LogEntry {
  id: string;
  type: string;
  userEmail: string | null;
  details: string | null;
  createdAt: string;
}

interface UserRow {
  id: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  subscriptionStatus: string;
  isAdmin: boolean;
  onboardingComplete: boolean;
  createdAt: string;
  lastActive: string | null;
}

interface Props {
  stats: AdminStats;
  logs: LogEntry[];
  users: UserRow[];
  todos: SavedTodo[];
  messages: AdminMessage[];
  quoteTags: SavedTag[];
  usage: UsageReport;
}

const TABS = ["To do", "Usage", "Messages", "Quotes", "Reviews", "Users", "Logs"] as const;
type Tab = (typeof TABS)[number];

export function AdminDashboard({ stats, logs, users, todos, messages: loaded, quoteTags, usage }: Props) {
  const [messages, setMessages] = useState(loaded);
  const [tab, setTab] = useState<Tab>("To do");

  return (
    <div className="space-y-6">
      <div className="no-scrollbar -mx-1 overflow-x-auto px-1">
        <SegmentedTabs
          value={tab}
          onValueChange={(t) => setTab(t as Tab)}
          options={TABS.map((t) => ({ label: t === "Messages" && messages.length ? `Messages (${messages.length})` : t, value: t }))}
        />
      </div>

      {tab === "To do" && <AdminChecklist saved={todos} />}
      {tab === "Usage" && <AdminUsage usage={usage} />}
      {tab === "Messages" && <AdminMessages messages={messages} onDeleted={(id) => setMessages(was => was.filter(m => m.id !== id))} />}
      {/* Kept while other tabs are open, so that what was just tagged still shows. */}
      <div className={cn(tab !== "Quotes" && "hidden")}><AdminQuotes saved={quoteTags} /></div>
      {tab === "Reviews" && <AdminReviews />}
      {tab === "Users" && <>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard icon={Users} label="Total users" value={stats.totalUsers} />
          <StatCard icon={Activity} label="Active this week" value={stats.activeThisWeek} />
          <StatCard icon={UserPlus} label="New this month" value={stats.newThisMonth} />
          <StatCard icon={Star} label="Pro subscribers" value={stats.proUsers} />
        </div>
        <UsersTab users={users} />
      </>}
      {tab === "Logs" && <LogsTab logs={logs} />}
    </div>
  );
}

// ─── Users Tab ────────────────────────────────────────────────────────────────
function UsersTab({ users }: { users: UserRow[] }) {
  const [search, setSearch] = useState("");
  const filtered = users.filter(
    (u) =>
      u.email.includes(search) ||
      (u.displayName ?? "").toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-3">
      <input
        type="search"
        placeholder="Search by email or name…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="h-10 w-full max-w-sm rounded-xl border border-line/80 px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
      />

      <div className="overflow-hidden rounded-2xl border border-line/60">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line/60 bg-surfaceMuted text-left text-xs font-semibold uppercase tracking-wide text-text-subtle">
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Plan</th>
              <th className="px-4 py-3 hidden sm:table-cell">Joined</th>
              <th className="px-4 py-3 hidden md:table-cell">Last active</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/40">
            {filtered.map((u) => (
              <tr key={u.id} className="bg-surface hover:bg-surfaceMuted/50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={u.displayName ?? u.email} imageUrl={u.avatarUrl} size="sm" />
                    <div>
                      <p className="font-medium text-text">{u.displayName ?? "—"}</p>
                      <p className="text-xs text-text-subtle">{u.email}</p>
                    </div>
                    {u.isAdmin && (
                      <Badge tone="brand">Admin</Badge>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <Badge tone={u.subscriptionStatus === "pro" ? "brand" : "neutral"}>
                    {u.subscriptionStatus}
                  </Badge>
                </td>
                <td className="px-4 py-3 hidden sm:table-cell text-text-muted">
                  {formatDate(u.createdAt)}
                </td>
                <td className="px-4 py-3 hidden md:table-cell text-text-muted">
                  {u.lastActive ? formatDate(u.lastActive) : "—"}
                </td>
                <td className="px-4 py-3">
                  <Badge tone={u.onboardingComplete ? "success" : "neutral"}>
                    {u.onboardingComplete ? "Active" : "Onboarding"}
                  </Badge>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-sm text-text-subtle">
                  No users found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Logs Tab ─────────────────────────────────────────────────────────────────
function LogsTab({ logs }: { logs: LogEntry[] }) {
  const [filter, setFilter] = useState("all");
  const types = ["all", "signup", "signin", "password-reset", "error", "admin-action"];
  const filtered = filter === "all" ? logs : logs.filter((l) => l.type === filter);

  return (
    <div className="space-y-3">
      {/* Filter chips */}
      <div className="flex flex-wrap gap-1.5">
        {types.map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium transition-colors",
              filter === t
                ? "bg-brand text-white"
                : "border border-line/60 text-text-muted hover:bg-surfaceMuted",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-line/60">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line/60 bg-surfaceMuted text-left text-xs font-semibold uppercase tracking-wide text-text-subtle">
              <th className="px-4 py-3">Time</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3 hidden md:table-cell">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/40">
            {filtered.map((l) => (
              <tr key={l.id} className="bg-surface hover:bg-surfaceMuted/50">
                <td className="px-4 py-2.5 text-xs text-text-subtle whitespace-nowrap">
                  {formatDateTime(l.createdAt)}
                </td>
                <td className="px-4 py-2.5">
                  <EventTypeBadge type={l.type} />
                  {l.details && <p className="mt-1 break-words text-xs text-text-subtle md:hidden">{l.details}</p>}
                </td>
                <td className="px-4 py-2.5 text-text-muted text-xs">{l.userEmail ?? "—"}</td>
                <td className="px-4 py-2.5 text-xs text-text-subtle hidden md:table-cell">
                  {l.details ?? "—"}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-sm text-text-subtle">
                  No events found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Shared helpers ───────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-line/60 bg-surface p-5">
      <Icon className="mb-2 h-4 w-4 text-text-muted" />
      <p className="text-2xl font-bold text-text">{value.toLocaleString()}</p>
      <p className="text-xs text-text-subtle">{label}</p>
    </div>
  );
}

function EventTypeBadge({ type }: { type: string }) {
  const colors: Record<string, string> = {
    signup: "bg-success-soft text-success",
    signin: "bg-brand-soft text-brand",
    "password-reset": "bg-amber-50 text-amber-700",
    error: "bg-red-50 text-red-600",
    "admin-action": "bg-purple-50 text-purple-700",
  };
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", colors[type] ?? "bg-surfaceMuted text-text-muted")}>
      {type}
    </span>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short", day: "numeric",
    hour: "numeric", minute: "2-digit",
  });
}
