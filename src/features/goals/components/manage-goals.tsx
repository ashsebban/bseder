"use client";
import { useState } from "react";
import { Drawer } from "@/components/ui/drawer";
import {
  backup,
  clean,
  records,
  recurring,
  restore,
  type HistoryState,
  type Undo,
  type Cleanup,
} from "../lib/history-edits";
import type { Goal } from "../types/goal";

const key = (scope: string) => "beseder.history.v1:" + scope;
export function recoveries(scope: string): Undo[] {
  const list: Undo[] = JSON.parse(localStorage.getItem(key(scope)) ?? "[]");
  const valid = list.filter((x) => x.time > Date.now() - 30 * 86400000);
  if (valid.length !== list.length)
    localStorage.setItem(key(scope), JSON.stringify(valid));
  return valid;
}
export function remember(scope: string, item: Undo) {
  if (!scope) throw Error("Wait for your account to load.");
  if (!item.parts.length) return;
  try {
    localStorage.setItem(
      key(scope),
      JSON.stringify([item, ...recoveries(scope)]),
    );
  } catch {
    throw Error(
      "Could not store a recovery copy on this device. Nothing was changed.",
    );
  }
}
import {
  Archive,
  Pause,
  RotateCcw,
  Ellipsis,
  ChevronRight,
  History,
  Trash2,
  ChevronDown,
} from "lucide-react";
import { secondary as action, primary, field, schedule } from "./tracker-ui";
const pretty = (d: string) =>
  new Date(d + "T12:00:00").toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const modes = {
  completions: "Completions",
  sessions: "Scheduled sessions",
  missed: "Marked misses",
  all: "All tracking records",
};
type Props = {
  scope: string;
  state: HistoryState;
  today: string;
  focus: string;
  close: () => void;
  apply: (s: HistoryState) => void;
  open: (g: Goal) => void;
};
export function ManageGoals({
  scope,
  state,
  today,
  focus,
  close,
  apply,
  open,
}: Props) {
  const [tab, setTab] = useState<"Goals" | "Edit history" | "Recovery">(
    "Goals",
  );
  const [expanded, expand] = useState("");
  const [task, setTask] = useState<"clear" | "start">("clear");
  const [status, filter] = useState(
    focus
      ? (state.goals.find((g) => g.id === focus)?.status ?? "ongoing")
      : "ongoing",
  );
  const [ids, choose] = useState<string[]>(focus ? [focus] : []);
  const [from, start] = useState(today.slice(0, 8) + "01"),
    [to, end] = useState(today);
  const [mode, setMode] = useState<Cleanup>("completions");
  const [since, setSince] = useState(today);
  const [review, setReview] = useState("");
  const [message, notify] = useState("");
  const [list, setList] = useState<Undo[]>(() => {
    try {
      return recoveries(scope);
    } catch {
      return [];
    }
  });
  const goals = state.goals.filter((g) => !g.adhoc);
  const selected = goals.filter((g) => ids.includes(g.id));
  const ready = ids.length > 0 && from && to && from <= to;
  const result = clean(state, ids, from, to, mode);
  const label =
    selected.map((g) => g.title).join(", ") +
    " · " +
    pretty(from) +
    " – " +
    pretty(to) +
    " · " +
    modes[mode];
  const copy = backup(state, result, ids, from, to, label);
  const signature = JSON.stringify(copy.parts);
  function change(g: Goal, next: Goal["status"]) {
    expand("");
    apply({
      ...state,
      goals: state.goals.map((x) =>
        x.id === g.id ? { ...x, status: next } : x,
      ),
    });
    notify(
      g.title +
        (next === "ongoing"
          ? " restored"
          : next === "paused"
            ? " paused"
            : " archived") +
        ". History kept.",
    );
  }
  function remove(g: Goal) {
    const count = records(g, state.rows).length;
    const sessions = state.rows.filter(
      (a) => a.goalId === g.id && a.scheduledTime,
    ).length;
    if (
      window.prompt(
        "Permanently delete " +
          g.title +
          " and its history? This removes " +
          count +
          " recorded days and " +
          sessions +
          " scheduled sessions. Recovery cannot undo this. Type DELETE to confirm.",
      ) !== "DELETE"
    )
      return;
    try {
      const kept = recoveries(scope)
        .map((x) => ({
          ...x,
          parts: x.parts.filter((p) => p.before.id !== g.id),
        }))
        .filter((x) => x.parts.length);
      localStorage.setItem(key(scope), JSON.stringify(kept));
      setList(kept);
    } catch {
      return notify("Could not update recovery data. Nothing was removed.");
    }
    apply({
      goals: state.goals
        .filter((x) => x.id !== g.id)
        .map((x) =>
          x.parentGoalId === g.id ? { ...x, parentGoalId: undefined } : x,
        ),
      rows: state.rows.filter((a) => a.goalId !== g.id),
    });
    choose(ids.filter((id) => id !== g.id));
  }
  function save() {
    if (review !== signature)
      return notify("Records changed. Review the changes again.");
    try {
      remember(scope, copy);
      apply(result);
      setList(recoveries(scope));
      notify("Changes saved. You can undo them in Recovery.");
      setReview("");
      setTab("Recovery");
    } catch (e) {
      notify((e as Error).message);
    }
  }
  function undo(item: Undo) {
    if (!window.confirm("Restore records from before this edit?")) return;
    try {
      const next = restore(state, item);
      const kept = recoveries(scope).filter((x) => x.time !== item.time);
      localStorage.setItem(key(scope), JSON.stringify(kept));
      setList(kept);
      apply(next);
      notify("Records restored.");
    } catch (e) {
      notify((e as Error).message);
    }
  }
  return (
    <Drawer
      open
      footer={
        tab === "Edit history" && task === "clear" ? (
          review ? (
            <div className="flex gap-3">
              <button className={action} onClick={() => setReview("")}>
                Back
              </button>
              <button
                className="min-h-12 flex-1 rounded-lg border border-destructive px-2 text-sm font-semibold text-destructive disabled:opacity-40"
                disabled={!copy.parts.length || review !== signature}
                onClick={save}
              >
                Confirm changes
              </button>
            </div>
          ) : (
            <div className="flex">
              <button
                className={primary}
                disabled={!ready}
                onClick={() => {
                  notify("");
                  setReview(signature);
                }}
              >
                Review changes <ChevronRight size={16} aria-hidden />
              </button>
            </div>
          )
        ) : undefined
      }
      title="Manage goals"
      onClose={close}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-[1fr_1.25fr_1.1fr] rounded-2xl bg-surfaceMuted p-1">
          {(["Goals", "Edit history", "Recovery"] as const).map((t) => (
            <button
              aria-pressed={t === tab}
              key={t}
              className={
                "min-h-11 flex-1 rounded-lg text-sm font-semibold " +
                (t === tab ? "bg-brand text-onBrand" : "")
              }
              onClick={() => {
                setTab(t);
                expand("");
                setReview("");
                notify("");
              }}
            >
              {t}
            </button>
          ))}
        </div>
        {message && (
          <p role="status" className="rounded-2xl bg-surfaceMuted p-3 text-sm">
            {message}
          </p>
        )}
        {tab === "Goals" && (
          <>
            <div className="grid grid-cols-3 border-b border-line">
              {(["ongoing", "paused", "archived"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    filter(s);
                    expand("");
                    notify("");
                  }}
                  aria-pressed={status === s}
                  className={
                    "flex min-h-11 items-center justify-center gap-1 border-b-2 text-[13px] font-semibold " +
                    (status === s
                      ? "border-brand text-brand"
                      : "border-transparent text-text-muted")
                  }
                >
                  {s === "ongoing"
                    ? "Active"
                    : s === "paused"
                      ? "Paused"
                      : "Archived"}
                  <span className="rounded-full bg-surfaceMuted px-1.5 py-0.5 text-xs tabular-nums">
                    {goals.filter((g) => g.status === s).length}
                  </span>
                </button>
              ))}
            </div>
            <p className="text-xs leading-relaxed text-text-muted">
              Paused and archived goals keep their history. Restore them
              anytime.
            </p>
            {!goals.some((g) => g.status === status) ? (
              <p className="rounded-2xl bg-surfaceMuted px-4 py-8 text-center text-sm text-text-muted">
                No {status === "ongoing" ? "active" : status} goals
              </p>
            ) : (
              <div className="divide-y divide-line rounded-2xl border border-line px-3">
                {goals
                  .filter((g) => g.status === status)
                  .sort(
                    (a, b) => Number(b.id === focus) - Number(a.id === focus),
                  )
                  .map((g) => (
                    <section key={g.id}>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => open(g)}
                          className="min-w-0 flex-1 py-3 text-left"
                        >
                          <span className="flex items-center gap-1 text-sm font-semibold">
                            <span className="min-w-0 break-words">
                              {g.title}
                            </span>
                            <ChevronRight
                              size={14}
                              className="shrink-0 text-text-muted"
                              aria-hidden
                            />
                          </span>
                          <span className="mt-0.5 block text-xs text-text-muted">
                            {schedule(g)}
                          </span>
                        </button>
                        <button
                          aria-label={"Actions for " + g.title}
                          aria-expanded={expanded === g.id}
                          onClick={() => expand(expanded === g.id ? "" : g.id)}
                          className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-text-muted aria-expanded:bg-surfaceMuted"
                        >
                          <Ellipsis size={20} />
                        </button>
                      </div>
                      {expanded === g.id && (
                        <div className="flex flex-wrap gap-2 pb-3">
                          {status === "ongoing" ? (
                            <button
                              className={action + " flex-1"}
                              onClick={() => change(g, "paused")}
                            >
                              <Pause size={15} />
                              Pause
                            </button>
                          ) : (
                            <button
                              className={action + " flex-1"}
                              onClick={() => change(g, "ongoing")}
                            >
                              <RotateCcw size={15} />
                              Restore
                            </button>
                          )}
                          {status !== "archived" ? (
                            <button
                              className={action + " flex-1"}
                              onClick={() => change(g, "archived")}
                            >
                              <Archive size={15} />
                              Archive
                            </button>
                          ) : (
                            <details className="w-full">
                              <summary className="py-3 text-sm">
                                Advanced settings
                              </summary>
                              <button
                                className="flex min-h-11 items-center gap-2 text-sm font-semibold text-destructive"
                                onClick={() => remove(g)}
                              >
                                <Trash2 size={16} />
                                Delete permanently
                              </button>
                            </details>
                          )}
                        </div>
                      )}
                    </section>
                  ))}
              </div>
            )}
          </>
        )}
        {tab === "Edit history" &&
          (!review ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <strong className="text-sm">
                  Goals · {ids.length} selected
                </strong>
                <button
                  className="min-h-11 text-sm font-semibold text-brand"
                  onClick={() =>
                    choose(ids.length ? [] : goals.map((g) => g.id))
                  }
                >
                  {ids.length ? "Deselect all" : "Select all"}
                </button>
              </div>
              <div className="max-h-48 divide-y divide-line overflow-y-auto overscroll-contain rounded-2xl border border-line px-3">
                {goals.map((g) => (
                  <label
                    key={g.id}
                    className="flex min-h-11 items-center gap-3 text-sm"
                  >
                    <input
                      className="h-5 w-5 shrink-0 accent-brand"
                      type="checkbox"
                      checked={ids.includes(g.id)}
                      onChange={() =>
                        choose(
                          ids.includes(g.id)
                            ? ids.filter((id) => id !== g.id)
                            : [...ids, g.id],
                        )
                      }
                    />
                    {g.title}
                    {g.status !== "ongoing" ? " · " + g.status : ""}
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(["clear", "start"] as const).map((value) => (
                  <button
                    key={value}
                    aria-pressed={value === task}
                    className={
                      "min-h-11 rounded-lg border px-2 text-sm font-semibold " +
                      (task === value
                        ? "border-brand bg-brand/10 text-brand"
                        : "border-line text-text-muted")
                    }
                    onClick={() => {
                      setTask(value);
                      notify("");
                    }}
                  >
                    {value === "clear" ? "Clear records" : "Tracking start"}
                  </button>
                ))}
              </div>
              {task === "start" ? (
                <div>
                  <p className="mb-3 text-sm text-text-muted">
                    Earlier records stay visible but won’t affect progress.
                    Fixed programs keep their dates.
                  </p>
                  {selected.some((g) => !recurring(g)) && (
                    <p className="mb-2 text-sm text-destructive">
                      Deselect fixed programs and one-time goals to continue.
                    </p>
                  )}
                  <input
                    aria-label="Start tracking"
                    className={field}
                    type="date"
                    value={since}
                    max={today}
                    onChange={(e) => setSince(e.target.value)}
                  />
                  <button
                    className={primary + " mt-3 w-full"}
                    disabled={
                      !since ||
                      since > today ||
                      !selected.length ||
                      selected.some((g) => !recurring(g))
                    }
                    onClick={() => {
                      if (
                        !window.confirm(
                          "Set tracking start to " +
                            since +
                            " for " +
                            selected
                              .map(
                                (g) =>
                                  g.title +
                                  " (was " +
                                  (g.startDate ?? "unlimited") +
                                  ")",
                              )
                              .join(", ") +
                            "? All records will be kept.",
                        )
                      )
                        return;
                      apply({
                        ...state,
                        goals: state.goals.map((g) =>
                          ids.includes(g.id) ? { ...g, startDate: since } : g,
                        ),
                      });
                      notify("Tracking start updated. No history cleared.");
                    }}
                  >
                    Start tracking from this date
                  </button>
                </div>
              ) : (
                <>
                  <h3 className="text-sm font-semibold">Checklist dates</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="min-w-0 text-sm">
                      From
                      <input
                        type="date"
                        className={field}
                        value={from}
                        onChange={(e) => start(e.target.value)}
                      />
                    </label>
                    <label className="min-w-0 text-sm">
                      Through
                      <input
                        type="date"
                        className={field}
                        value={to}
                        onChange={(e) => end(e.target.value)}
                      />
                    </label>
                  </div>
                  {from && to && from > to && (
                    <p role="alert" className="text-sm text-destructive">
                      Choose an end date on or after the start date.
                    </p>
                  )}
                  <label className="relative block text-sm font-semibold">
                    Records to clear
                    <select
                      aria-label="Records to clear"
                      className={field + " pr-9 text-left"}
                      value={mode}
                      onChange={(e) => setMode(e.target.value as Cleanup)}
                    >
                      {Object.entries(modes).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={16}
                      className="pointer-events-none absolute bottom-4 right-3"
                      aria-hidden
                    />
                  </label>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-bold">{modes[mode]}</h3>
                <p className="mt-1 text-sm text-text-muted">
                  {pretty(from)} – {pretty(to)}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selected.map((g) => (
                  <span
                    key={g.id}
                    className="max-w-full break-words rounded-2xl bg-surfaceMuted px-2 py-1 text-xs font-medium"
                  >
                    {g.title}
                  </span>
                ))}
              </div>
              <dl className="divide-y divide-line rounded-2xl border border-line px-3">
                {[
                  ["Recorded days", result.completions, "clear"],
                  [
                    "Scheduled sessions",
                    result.sessions,
                    result.unschedule ? "remove" : "keep",
                  ],
                  ["Marked misses", result.missed, "clear"],
                  ["Exemptions", result.exemptions, "clear"],
                ].map(([name, n, verb]) => (
                  <div
                    key={name}
                    className="flex items-center justify-between gap-2 py-3 text-sm"
                  >
                    <dt>{name}</dt>
                    <dd
                      className={
                        "font-semibold tabular-nums " +
                        (!n
                          ? "text-text-muted"
                          : verb === "keep"
                            ? "text-success"
                            : "text-destructive")
                      }
                    >
                      {n ? verb + " " + n : "No change"}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="text-sm leading-relaxed text-text-muted">
                Goal settings stay the same. You can undo this in Recovery for
                30 days in this browser.
              </p>
              {!copy.parts.length && <p>No matching records.</p>}
            </div>
          ))}
        {tab === "Recovery" && (
          <>
            <p className="text-sm leading-relaxed text-text-muted">
              Undo history edits in this browser for 30 days. Clearing site data
              removes these copies.
            </p>
            {!list.length && (
              <div className="rounded-2xl bg-surfaceMuted p-6 text-center text-text-muted">
                <History className="mx-auto mb-2" size={24} />
                <p className="font-semibold">No recent edits</p>
              </div>
            )}
            <div className="divide-y divide-line">
              {list.map((item) => (
                <div key={item.time} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-medium">
                      {item.label}
                    </p>
                    <p className="mt-1 text-xs text-text-muted">
                      {new Date(item.time).toLocaleString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <button className={action} onClick={() => undo(item)}>
                    <RotateCcw size={14} aria-hidden />
                    Undo edit
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </Drawer>
  );
}
