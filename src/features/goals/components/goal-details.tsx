"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";
import { Drawer } from "@/components/ui/drawer";
import { addDays, toIsoDate } from "@/lib/date";
import {
  buildExcludedDates,
  computeCurrentStreak,
  DAY_KEYS,
} from "../lib/goal-progress";
import {
  asDay,
  weeklyDates,
  records,
  exempt,
  editDay,
  type Mark,
  type HistoryState,
} from "../lib/history-edits";
import { getAssignmentOccurrenceDate } from "../../calendar/lib/goal-day";
import type { Goal } from "../types/goal";

const input =
  "block min-h-11 w-full min-w-0 max-w-full box-border appearance-none rounded-xl border border-line bg-surface-muted px-2 text-base text-text";
const button =
  "min-h-11 rounded-xl border border-line px-3 text-sm font-semibold";
const primary =
  "min-h-12 w-full rounded-xl bg-brand px-3 font-semibold text-white disabled:opacity-50";
const short = (d: string) =>
  asDay(d).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
const labels: Record<Mark, string> = {
  done: "Done",
  missed: "Missed",
  exempt: "Exempt",
  clear: "Unrecorded",
};
type Props = {
  goal: Goal;
  assignments: HistoryState["rows"];
  today: Date;
  onClose: () => void;
  onEdit: () => void;
  onSave: (state: HistoryState, date: string) => boolean;
  onManage: () => void;
};

export function GoalDetails({
  goal: g,
  assignments,
  today,
  onClose,
  onEdit,
  onSave,
  onManage,
}: Props) {
  const [page, setPage] = useState(0);
  const [selected, select] = useState("");
  const [mark, setMark] = useState<Mark>("done");
  const [actual, setActual] = useState("");
  const [time, setTime] = useState("");
  const [minutes, setMinutes] = useState("");
  const now = toIsoDate(today);
  const recorded = new Set(records(g, assignments));
  const rows = assignments.filter((a) => a.goalId === g.id && !a.skipped);
  const row = (d: string) =>
    rows.find((a) => getAssignmentOccurrenceDate(a) === d);
  const fixed = g.cadence === "weekly" && g.activeDays?.length === 1;
  const omer = g.programKey === "omer" && g.startDate;
  const start = new Date(today.getFullYear(), today.getMonth() - page, 1);
  const days = fixed
    ? weeklyDates(g, today, page)
    : Array.from(
        {
          length: omer
            ? 49
            : new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate(),
        },
        (_, i) => toIsoDate(addDays(omer ? asDay(omer) : start, i)),
      );
  const excluded = buildExcludedDates(
    asDay(days[0]),
    asDay(days[days.length - 1]),
    g.excludes?.categories ?? [],
    (g.excludes?.individual ?? []).filter((k) => !k.startsWith("date:")),
  );
  const state = (d: string): Mark =>
    recorded.has(d)
      ? "done"
      : exempt(g, d) || excluded.has(d)
        ? "exempt"
        : row(d)?.markedMissed
          ? "missed"
          : "clear";
  const eligible = (d: string) =>
    d <= now &&
    (!g.startDate || d >= g.startDate) &&
    (!g.endDate || d <= g.endDate) &&
    (!g.activeDays?.length ||
      g.activeDays.includes(DAY_KEYS[asDay(d).getDay()])) &&
    !excluded.has(d);
  const trackable = days.filter((d) => eligible(d) && !exempt(g, d));
  const count = trackable.filter((d) => recorded.has(d)).length;
  const current = row(selected);
  function open(d: string) {
    select(d);
    setMark(state(d) === "clear" ? "done" : state(d));
    const a = row(d);
    setActual(a?.loggedDate ?? a?.date ?? d);
    setTime(a?.completedAt ?? a?.scheduledTime ?? "");
    setMinutes(a?.durationMins?.toString() ?? "");
  }
  function save() {
    if (
      mark === "done" &&
      (!actual ||
        actual > now ||
        (time && new Date(actual + "T" + time) > new Date()))
    )
      return window.alert("Choose a completion in the past.");
    if (
      mark === "done" &&
      time &&
      (!current?.scheduledTime || minutes) &&
      (!Number.isInteger(+minutes) || +minutes < 1 || +minutes > 1440)
    )
      return window.alert("Enter 1–1440 minutes or leave the time blank.");
    try {
      const result = editDay(
        { goals: [g], rows: assignments },
        g,
        selected,
        mark,
        actual,
        time || undefined,
        +minutes || undefined,
      );
      if (onSave(result, selected)) select("");
    } catch (error) {
      window.alert((error as Error).message);
    }
  }
  const range = fixed
    ? short(days[0]) + " – " + short(days[3])
    : omer
      ? "49 days of the Omer"
      : start.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  if (selected)
    return (
      <Drawer
        open
        onClose={() => select("")}
        title={g.title}
        subtitle={short(selected) + " · " + asDay(selected).getFullYear()}
        footer={
          <div className="flex gap-2">
            <button className={button} onClick={() => select("")}>
              Cancel
            </button>
            <button className={primary} onClick={save}>
              {mark === "clear" ? "Clear record" : "Save changes"}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-text-muted">
            Current record · {labels[state(selected)]}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {(["done", "missed", "exempt", "clear"] as const).map((m) => (
              <button
                key={m}
                aria-pressed={mark === m}
                onClick={() => setMark(m)}
                className={button + (mark === m ? " bg-brand text-white" : "")}
              >
                {m === "clear" ? "Clear record" : labels[m]}
              </button>
            ))}
          </div>
          {mark === "done" && (
            <>
              {!current?.scheduledTime && (
                <label className="block text-sm font-medium">
                  Date completed
                  <input
                    className={input}
                    type="date"
                    max={now}
                    value={actual}
                    onChange={(e) => setActual(e.target.value)}
                  />
                </label>
              )}
              {g.id === "__pre_havdalah__" && (
                <p className="text-xs text-text-muted">
                  This counts toward {short(selected)}, even if you finished
                  later.
                </p>
              )}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <label className="min-w-0">
                  Finished at
                  <input
                    type="time"
                    className={input}
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </label>
                <label className="min-w-0">
                  Minutes spent
                  <input
                    className={input}
                    type="number"
                    inputMode="numeric"
                    value={minutes}
                    disabled={!time}
                    onChange={(e) => setMinutes(e.target.value)}
                  />
                </label>
              </div>
              {!time && (
                <p className="text-xs text-text-muted">
                  Leave the time blank to record just the day.
                </p>
              )}
            </>
          )}
          <p className="text-sm text-text-muted">
            {current?.scheduledTime
              ? "Your scheduled session stays on the calendar. "
              : ""}
            {mark === "clear"
              ? "This removes the checkoff and any logged time."
              : mark === "exempt"
                ? "This date won’t count toward your target or break a streak."
                : ""}
          </p>
          <a
            className="block py-3 text-sm font-semibold text-brand"
            href={"/planner?view=day&date=" + (current?.date ?? selected)}
          >
            Open in calendar →
          </a>
        </div>
      </Drawer>
    );
  function cell(d: string, i: number) {
    const s = state(d),
      a = row(d),
      active =
        eligible(d) || recorded.has(d) || !!a?.markedMissed || exempt(g, d);
    const color =
      s === "done"
        ? "border-success bg-success/10 text-success"
        : s === "missed"
          ? "border-red-400 text-red-500"
          : s === "exempt"
            ? "border-dashed border-line text-text-muted"
            : active
              ? "border-line bg-surface-muted"
              : "border-transparent opacity-40";
    return (
      <button
        key={d}
        disabled={!active}
        aria-label={
          short(d) + " · " + (active ? labels[s] : "Outside schedule")
        }
        onClick={() =>
          g.type === "binary"
            ? open(d)
            : window.location.assign("/planner?view=day&date=" + d)
        }
        className={
          "flex min-w-0 items-center rounded-xl border text-sm " +
          color +
          (fixed
            ? " min-h-14 justify-between px-3"
            : " min-h-11 flex-col justify-center")
        }
      >
        <span className="font-medium">
          {fixed ? short(d) : omer ? i + 1 : asDay(d).getDate()}
        </span>
        {fixed ? (
          <span className="text-right text-xs">
            {active ? labels[s] : "Outside schedule"}
            {a?.loggedDate && a.loggedDate !== d && (
              <span className="block">{short(a.loggedDate)}</span>
            )}
          </span>
        ) : s === "done" ? (
          <Check className="h-3 w-3" />
        ) : s === "exempt" ? (
          "–"
        ) : s === "missed" ? (
          "×"
        ) : null}
      </button>
    );
  }
  return (
    <Drawer
      open
      onClose={onClose}
      title={g.title}
      subtitle="Goal details"
      footer={
        <div className="flex gap-2">
          <button className={button} onClick={onManage}>
            Manage
          </button>
          <button className={primary} onClick={onEdit}>
            Edit goal
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {g.description && <p className="text-sm">{g.description}</p>}
        <section className="rounded-2xl border border-line p-3">
          <div className="flex items-center justify-between gap-1 text-sm font-semibold">
            {!omer && (
              <button
                className="grid h-11 w-11 place-items-center"
                aria-label="Previous period"
                onClick={() => setPage(page + 1)}
              >
                <ChevronLeft size={18} />
              </button>
            )}
            <h3>{range}</h3>
            {!omer && (
              <button
                className="grid h-11 w-11 place-items-center disabled:opacity-30"
                aria-label="Next period"
                disabled={!page}
                onClick={() => setPage(page - 1)}
              >
                <ChevronRight size={18} />
              </button>
            )}
          </div>
          <p className="mb-3 text-base font-semibold">
            {fixed
              ? count + " of " + trackable.length + " recorded"
              : g.cadence === "daily" || omer
                ? count +
                  " of " +
                  (omer ? 49 : trackable.length) +
                  " days recorded"
                : count + " days recorded"}
          </p>
          {g.cadence === "weekly" && !fixed && (
            <div className="mb-4 space-y-2">
              {Array.from({ length: 4 }, (_, i) => {
                const anchor =
                  page === 0
                    ? today
                    : new Date(start.getFullYear(), start.getMonth() + 1, 0);
                const last = addDays(
                    anchor,
                    -anchor.getDay() - 7 * (3 - i) + 6,
                  ),
                  first = addDays(last, -6);
                const sum = rows
                  .filter(
                    (a) =>
                      a.completed &&
                      (!g.startDate ||
                        getAssignmentOccurrenceDate(a) >= g.startDate) &&
                      getAssignmentOccurrenceDate(a) >= toIsoDate(first) &&
                      getAssignmentOccurrenceDate(a) <= toIsoDate(last),
                  )
                  .reduce((n, a) => n + (a.targetAmount ?? 1), 0);
                return (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <span>{short(toIsoDate(first))}</span>
                    <progress
                      className="min-w-0 flex-1 accent-brand"
                      max={g.target || 1}
                      value={sum}
                    />
                    {sum}/{g.target || 1}
                  </div>
                );
              })}
            </div>
          )}
          <div className={fixed ? "space-y-2" : "grid grid-cols-7 gap-1"}>
            {!fixed && !omer && (
              <>
                {"SMTWTFS".split("").map((s, i) => (
                  <span className="text-center text-xs text-text-muted" key={i}>
                    {s}
                  </span>
                ))}
                {Array.from({ length: start.getDay() }, (_, i) => (
                  <span key={"blank" + i} />
                ))}
              </>
            )}
            {days.map(cell)}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-text-muted">
            {fixed
              ? "Tap a date to review it."
              : "✓ Done · × Missed · – Exempt · Blank is unrecorded"}
          </p>
          {fixed &&
            [...recorded]
              .filter(
                (d) =>
                  d >= days[0] &&
                  d <= now &&
                  d <= toIsoDate(addDays(asDay(days[3]), 6)) &&
                  !days.includes(d),
              )
              .map((d) => (
                <button
                  key={d}
                  className={button + " mt-2 w-full"}
                  onClick={() => open(d)}
                >
                  Review extra entry · {short(d)}
                </button>
              ))}
          {g.startDate && (
            <p className="mt-2 text-xs text-text-muted">
              Tracking from {g.startDate}. Earlier records remain available.
            </p>
          )}
        </section>
        <div className="flex flex-wrap gap-2 text-sm text-text-muted">
          <span className="capitalize">{g.cadence}</span>
          {g.activeDays?.length && g.activeDays.length < 7
            ? " · " + g.activeDays.join(", ")
            : null}
          {g.cadence === "daily" && g.type === "binary"
            ? " · " + computeCurrentStreak(g, today) + " day streak"
            : null}
        </div>
        {g.startsAt || g.expiresAt ? (
          <p className="text-sm">
            {g.startsAt ?? "Any time"} – {g.expiresAt ?? "No end"}
          </p>
        ) : null}
      </div>
    </Drawer>
  );
}
