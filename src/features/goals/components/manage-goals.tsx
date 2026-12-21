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
const action =
  "min-h-11 rounded-xl border border-line px-3 text-sm font-semibold disabled:opacity-40";
const field =
  "block w-full min-w-0 max-w-full appearance-none rounded-xl border border-line bg-surface-muted p-2 text-base min-h-11";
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
    from +
    " – " +
    to +
    " · " +
    modes[mode];
  const copy = backup(state, result, ids, from, to, label);
  const signature = JSON.stringify(copy.parts);
  function change(g: Goal, next: Goal["status"]) {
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
    <Drawer open title="Manage goals" onClose={close}>
      <div className="space-y-4">
        <div className="flex rounded-xl bg-surface-muted p-1">
          {(["Goals", "Edit history", "Recovery"] as const).map((t) => (
            <button
              key={t}
              className={
                "min-h-11 flex-1 rounded-lg text-sm font-semibold " +
                (t === tab ? "bg-brand text-white" : "")
              }
              onClick={() => {
                setTab(t);
                setReview("");
                notify("");
              }}
            >
              {t}
            </button>
          ))}
        </div>
        {message && (
          <p role="status" className="rounded-xl bg-surface-muted p-3 text-sm">
            {message}
          </p>
        )}
        {tab === "Goals" && (
          <>
            <div className="flex flex-wrap gap-2">
              {(["ongoing", "paused", "archived"] as const).map((s) => (
                <button
                  key={s}
                  className={
                    action + (status === s ? " border-brand text-brand" : "")
                  }
                  aria-pressed={status === s}
                  onClick={() => filter(s)}
                >
                  {s === "ongoing"
                    ? "Active"
                    : s === "paused"
                      ? "Paused"
                      : "Archived"}{" "}
                  · {goals.filter((g) => g.status === s).length}
                </button>
              ))}
            </div>
            <p className="text-sm text-text-muted">
              Pausing or archiving stops new checklist entries. Restore a goal
              to resume with its history.
            </p>
            {goals
              .filter((g) => g.status === status)
              .sort((a, b) => Number(b.id === focus) - Number(a.id === focus))
              .map((g) => (
                <section
                  key={g.id}
                  className="rounded-xl border border-line p-3"
                >
                  <button
                    onClick={() => open(g)}
                    className="min-h-11 w-full break-words text-left font-semibold"
                  >
                    {g.title} →
                  </button>
                  <div className="flex flex-wrap gap-2">
                    {status === "ongoing" ? (
                      <button
                        className={action}
                        onClick={() => change(g, "paused")}
                      >
                        Pause
                      </button>
                    ) : (
                      <button
                        className={action}
                        onClick={() => change(g, "ongoing")}
                      >
                        Restore
                      </button>
                    )}
                    {status !== "archived" ? (
                      <button
                        className={action}
                        onClick={() => change(g, "archived")}
                      >
                        Archive
                      </button>
                    ) : (
                      <details className="w-full">
                        <summary className="py-3 text-sm">
                          Advanced settings
                        </summary>
                        <button
                          className={action + " text-red-500"}
                          onClick={() => remove(g)}
                        >
                          Delete permanently
                        </button>
                      </details>
                    )}
                  </div>
                </section>
              ))}
          </>
        )}
        {tab === "Edit history" &&
          (!review ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <strong>{ids.length} selected</strong>
                <button
                  className={action}
                  onClick={() =>
                    choose(ids.length ? [] : goals.map((g) => g.id))
                  }
                >
                  {ids.length ? "Deselect all" : "Select all"}
                </button>
              </div>
              <div className="max-h-52 divide-y divide-line overflow-y-auto rounded-xl border border-line px-3">
                {goals.map((g) => (
                  <label
                    key={g.id}
                    className="flex min-h-11 items-center gap-3 text-sm"
                  >
                    <input
                      className="h-5 w-5 shrink-0"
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
              <details className="rounded-xl border border-line p-3">
                <summary className="py-2 font-semibold">
                  Change tracking start
                </summary>
                <p className="mb-2 text-sm text-text-muted">
                  For ongoing recurring goals. Earlier history stays visible and
                  stops counting toward progress. Fixed programs keep their own
                  dates.
                </p>
                <input
                  aria-label="Start tracking"
                  className={field}
                  type="date"
                  value={since}
                  max={today}
                  onChange={(e) => setSince(e.target.value)}
                />
                <button
                  className={action + " mt-2"}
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
              </details>
              <h3 className="font-semibold">Clear records by checklist date</h3>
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
              <select
                aria-label="Records to clear"
                className={field}
                value={mode}
                onChange={(e) => setMode(e.target.value as Cleanup)}
              >
                {Object.entries(modes).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <button
                className={action + " w-full"}
                disabled={!ready}
                onClick={() => {
                  notify("");
                  setReview(signature);
                }}
              >
                Review changes
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <h3 className="font-bold">Review changes</h3>
              <p className="break-words text-sm">{label}</p>
              <p>
                {result.completions} recorded days to clear
                <br />
                {result.sessions} scheduled sessions{" "}
                {result.unschedule ? "to remove" : "to keep"}
                <br />
                {result.missed} marked misses and {result.exemptions} exemptions
                to clear
              </p>
              <p className="text-sm text-text-muted">
                Goal settings stay unchanged. Removing a scheduled session
                removes its time. Recovery is available for 30 days in this
                browser.
              </p>
              {!copy.parts.length && <p>No matching records.</p>}
              <div className="flex gap-2">
                <button className={action} onClick={() => setReview("")}>
                  Back
                </button>
                <button
                  className={action + " text-red-500"}
                  disabled={!copy.parts.length || review !== signature}
                  onClick={save}
                >
                  Confirm changes
                </button>
              </div>
            </div>
          ))}
        {tab === "Recovery" && (
          <>
            <p className="text-sm text-text-muted">
              History edits are recoverable for 30 days in this browser.
              Clearing site data removes these copies.
            </p>
            {!list.length && <p>No recent edits.</p>}
            {list.map((item) => (
              <div
                key={item.time}
                className="space-y-2 rounded-xl border border-line p-3"
              >
                <p className="text-xs text-text-muted">
                  {new Date(item.time).toLocaleString()}
                </p>
                <p className="break-words text-sm">{item.label}</p>
                <button className={action} onClick={() => undo(item)}>
                  Undo edit
                </button>
              </div>
            ))}
          </>
        )}
      </div>
    </Drawer>
  );
}
