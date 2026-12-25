"use client";

import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Check,
  CalendarDays,
  Pencil,
  SlidersHorizontal,
  Eraser,
  Flame,
  Trophy,
  Pause,
  Play,
} from "lucide-react";
import { Drawer } from "@/components/ui/drawer";
import { trackerStreaks } from "../lib/tracker-streaks";
import { addDays, startOfWeek, toIsoDate } from "@/lib/date";
import { buildExcludedDates, DAY_KEYS } from "../lib/goal-progress";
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

import {
  field as input,
  secondary as button,
  primary,
  statusIcons,
  Routine,
} from "./tracker-ui";
const short = (d: string) =>
  asDay(d).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
const monthDay = (d: string, year = false) =>
  asDay(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: year ? "numeric" : undefined,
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
  checklistDate?: string;
  onClose: () => void;
  onEdit: () => void;
  onSave: (state: HistoryState, date: string) => boolean;
  onManage: () => void;
  showStreaks: boolean;
  canManage: boolean;
  onStatus: (status: "paused" | "ongoing") => void;
};

export function GoalDetails({
  goal: g,
  assignments,
  today: civilToday,
  checklistDate,
  onClose,
  onEdit,
  onSave,
  onManage,
  showStreaks,
  canManage,
  onStatus,
}: Props) {
  const [page, setPage] = useState(0);
  const [selected, select] = useState("");
  const [mark, setMark] = useState<Mark>("done");
  const [actual, setActual] = useState("");
  const [time, setTime] = useState("");
  const [minutes, setMinutes] = useState("");
  const civilDate = toIsoDate(civilToday);
  const now = checklistDate ?? civilDate;
  const today = asDay(now);
  const [weekIndex, chooseWeek] = useState(3);
  const weekly = g.cadence === "weekly";
  const recorded = useMemo(
    () => new Set(records(g, assignments)),
    [g, assignments],
  );
  const rows = assignments.filter((a) => a.goalId === g.id && !a.skipped);
  const row = (d: string) =>
    rows.find((a) => getAssignmentOccurrenceDate(a) === d);
  const fixed = g.cadence === "weekly" && g.activeDays?.length === 1;
  const omer = g.programKey === "omer" && g.startDate;
  const start = new Date(today.getFullYear(), today.getMonth() - page, 1);
  const weekStart = addDays(startOfWeek(today), -28 * page - 21);
  const days = fixed
    ? weeklyDates(g, today, page)
    : Array.from(
        {
          length: weekly
            ? 28
            : omer
              ? 49
              : new Date(
                  start.getFullYear(),
                  start.getMonth() + 1,
                  0,
                ).getDate(),
        },
        (_, i) =>
          toIsoDate(
            addDays(weekly ? weekStart : omer ? asDay(omer) : start, i),
          ),
      );
  const firstRecord = useMemo(
    () =>
      [...recorded]
        .filter((d) => d <= now && (!g.startDate || d >= g.startDate))
        .sort()[0] ?? now,
    [recorded, now, g.startDate],
  );
  const first = firstRecord < days[0] ? firstRecord : days[0];
  const last = days[days.length - 1] > now ? days[days.length - 1] : now;
  const excluded = useMemo(
    () =>
      buildExcludedDates(
        asDay(first),
        asDay(last),
        g.excludes?.categories ?? [],
        (g.excludes?.individual ?? []).filter((k) => !k.startsWith("date:")),
      ),
    [g, first, last],
  );
  const state = (d: string): Mark =>
    recorded.has(d)
      ? "done"
      : exempt(g, d) || excluded.has(d)
        ? "exempt"
        : row(d)?.markedMissed
          ? "missed"
          : "clear";
  const scheduled = useMemo(
    () => (d: string) =>
      (!g.startDate || d >= g.startDate) &&
      (!g.endDate || d <= g.endDate) &&
      (!g.activeDays?.length ||
        g.activeDays.includes(DAY_KEYS[asDay(d).getDay()])) &&
      !excluded.has(d) &&
      !exempt(g, d),
    [g, excluded],
  );
  const eligible = (d: string) => d <= now && scheduled(d);
  const streaks = useMemo(() => {
    if (
      !showStreaks ||
      g.type !== "binary" ||
      !(weekly || g.cadence === "daily")
    )
      return null;
    const missed = new Set(
      assignments
        .filter((a) => a.goalId === g.id && !a.skipped && a.markedMissed)
        .map(getAssignmentOccurrenceDate),
    );
    return trackerStreaks(
      firstRecord,
      now,
      weekly,
      scheduled,
      recorded,
      missed,
    );
  }, [
    showStreaks,
    g,
    weekly,
    assignments,
    firstRecord,
    now,
    scheduled,
    recorded,
  ]);
  const weeks = weekly
    ? Array.from({ length: 4 }, (_, i) => {
        const dates = fixed ? [days[i]] : days.slice(i * 7, i * 7 + 7);
        const due = dates.filter(eligible);
        const units = rows
          .filter(
            (a) => a.completed && due.includes(getAssignmentOccurrenceDate(a)),
          )
          .reduce((sum, a) => sum + (a.targetAmount ?? 1), 0);
        const met =
          g.type === "binary"
            ? due.some((d) => recorded.has(d))
            : units >= (g.target || 1);
        return { dates, due, units, met };
      })
    : [];
  const trackable = days.filter(eligible);
  const count = weekly
    ? weeks.filter((w) => w.met).length
    : trackable.filter((d) => recorded.has(d)).length;
  const total = weekly
    ? weeks.filter((w) => w.due.length).length
    : omer
      ? days.filter(scheduled).length
      : g.cadence === "daily"
        ? trackable.length
        : null;
  const percent = total ? Math.round((100 * count) / total) : null;
  function movePage(next: number) {
    setPage(next);
    chooseWeek(3);
  }
  const current = row(selected);
  function open(d: string) {
    select(d);
    setMark(state(d) === "clear" ? "done" : state(d));
    const a = row(d);
    setActual(a?.loggedDate ?? a?.date ?? (d > civilDate ? civilDate : d));
    setTime(a?.completedAt ?? a?.scheduledTime ?? "");
    setMinutes(a?.durationMins?.toString() ?? "");
  }
  function save() {
    if (
      mark === "done" &&
      (!actual ||
        actual > civilDate ||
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
  const range = weekly
    ? monthDay(
        days[0],
        days[0].slice(0, 4) !== days[days.length - 1].slice(0, 4),
      ) +
      " – " +
      monthDay(days[days.length - 1], true)
    : omer
      ? "49 days of the Omer"
      : start.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  if (selected)
    return (
      <Drawer
        open
        mobileSheet
        key={selected}
        onClose={() => select("")}
        title={g.title}
        subtitle={short(selected) + " · " + asDay(selected).getFullYear()}
        footer={
          <div className="flex gap-3">
            <button className={button} onClick={() => select("")}>
              Cancel
            </button>
            <button
              className={
                mark === "clear"
                  ? "min-h-12 flex-1 rounded-lg border border-destructive text-sm font-semibold text-destructive"
                  : primary
              }
              onClick={save}
            >
              {mark === "clear" ? "Clear record" : "Save changes"}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
              <h3 className="text-sm font-semibold">Status</h3>
              <span className="text-xs text-text-muted">
                Saved · {labels[state(selected)]}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(["done", "missed", "exempt"] as const).map((m) => {
                const Icon = statusIcons[m];
                return (
                  <button
                    key={m}
                    aria-pressed={mark === m}
                    onClick={() => setMark(m)}
                    className={
                      "flex min-h-16 flex-col items-center justify-center gap-1 rounded-lg border text-sm font-semibold " +
                      (mark === m
                        ? "border-brand bg-brand/10 text-brand"
                        : "border-line text-text-muted")
                    }
                  >
                    <Icon size={19} aria-hidden />
                    {labels[m]}
                  </button>
                );
              })}
            </div>
          </div>
          {mark === "done" && (
            <>
              {!current?.scheduledTime && (
                <label className="block text-sm font-medium">
                  Date completed
                  <input
                    className={input}
                    type="date"
                    max={civilDate}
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
                <label className="min-w-0 text-sm font-medium">
                  Finished at
                  <input
                    type="time"
                    className={input}
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </label>
                <label className="min-w-0 text-sm font-medium">
                  Duration (min)
                  <input
                    className={input}
                    type="number"
                    min={1}
                    max={1440}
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
          {(current?.scheduledTime || mark !== "done") && (
            <div
              aria-live="polite"
              className="rounded-2xl bg-surfaceMuted p-3 text-sm leading-relaxed text-text-muted"
            >
              {mark === "clear"
                ? "Saving will remove the status and logged time. "
                : mark === "exempt"
                  ? "This day won’t affect your target or streak. "
                  : mark === "missed"
                    ? "This will count as missed. "
                    : ""}
              {current?.scheduledTime &&
                "Your scheduled session stays on the calendar."}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-x-2 border-t border-line pt-1">
            <a
              className="flex min-h-11 items-center gap-2 text-sm font-semibold text-brand"
              href={"/planner?view=day&date=" + (current?.date ?? selected)}
            >
              <CalendarDays size={16} aria-hidden />
              Open in calendar
            </a>
            {state(selected) !== "clear" && mark !== "clear" && (
              <button
                className="flex min-h-11 items-center gap-1.5 text-sm font-medium text-destructive"
                onClick={() => setMark("clear")}
              >
                <Eraser size={15} aria-hidden />
                Clear record
              </button>
            )}
          </div>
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
          ? "border-destructive text-destructive"
          : s === "exempt"
            ? "border-dashed border-line text-text-muted"
            : active
              ? "border-line bg-surfaceMuted"
              : "border-transparent opacity-40";
    return (
      <button
        key={d}
        disabled={!active}
        aria-label={
          short(d) +
          " · " +
          (active || s === "exempt" ? labels[s] : "Outside schedule")
        }
        onClick={() =>
          g.type === "binary"
            ? open(d)
            : window.location.assign("/planner?view=day&date=" + d)
        }
        className={
          "flex min-w-0 items-center rounded-lg border text-sm " +
          color +
          " min-h-11 flex-col justify-center" +
          (d === now ? " ring-2 ring-brand" : "")
        }
      >
        <span className="font-medium">{omer ? i + 1 : asDay(d).getDate()}</span>
        {s === "done" ? (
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
        <div className="flex gap-3">
          <button className={button} disabled={!canManage} onClick={onManage}>
            <SlidersHorizontal size={16} aria-hidden /> Manage
          </button>
          <button className={primary} onClick={onEdit}>
            <Pencil size={16} aria-hidden /> Edit goal
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {g.description && <p className="text-sm">{g.description}</p>}
        <section className="rounded-2xl border border-line px-3 pb-3 pt-1">
          <div className="flex items-center justify-between gap-1 text-sm font-semibold">
            {!omer && (
              <button
                className="grid h-11 w-11 shrink-0 place-items-center"
                aria-label="Previous period"
                onClick={() => movePage(page + 1)}
              >
                <ChevronLeft size={18} />
              </button>
            )}
            <h3 className="text-center">{range}</h3>
            {!omer && (
              <button
                className="grid h-11 w-11 shrink-0 place-items-center disabled:opacity-30"
                aria-label="Next period"
                disabled={!page}
                onClick={() => movePage(page - 1)}
              >
                <ChevronRight size={18} />
              </button>
            )}
          </div>
          <div
            className="my-2 flex flex-wrap items-baseline justify-between gap-1"
            aria-live="polite"
          >
            <span className="text-sm font-semibold">
              {total === null
                ? count + " days recorded"
                : !total
                  ? "No eligible dates"
                  : count +
                    " of " +
                    total +
                    (weekly
                      ? total === 1
                        ? " week"
                        : " weeks"
                      : total === 1
                        ? " day"
                        : " days") +
                    (weekly && g.type === "quantified" ? " met" : " recorded")}
            </span>
            {percent !== null && (
              <strong className="text-xl tabular-nums">{percent}%</strong>
            )}
          </div>
          {percent !== null && (
            <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-surfaceMuted">
              <div
                className="h-full rounded-full bg-brand motion-safe:transition-[width]"
                style={{ width: percent + "%" }}
              />
            </div>
          )}
          {weekly && (
            <div className="grid auto-rows-fr grid-cols-2 gap-2">
              {weeks.map(({ dates, due, met, units }, i) => {
                const d = dates[0],
                  a = row(d);
                const mark =
                  fixed && g.type === "binary"
                    ? state(d)
                    : met
                      ? "done"
                      : due.length &&
                          due.every((day) => state(day) === "missed")
                        ? "missed"
                        : "clear";
                const Icon = statusIcons[mark];
                const active =
                  !fixed ||
                  eligible(d) ||
                  recorded.has(d) ||
                  !!a?.markedMissed ||
                  exempt(g, d);
                const title = fixed
                  ? short(d)
                  : monthDay(d) + " – " + monthDay(dates[6]);
                const label =
                  !due.length && mark === "clear"
                    ? dates.some((day) => state(day) === "exempt")
                      ? "Exempt"
                      : "Off schedule"
                    : g.type === "quantified"
                      ? units +
                        " / " +
                        (g.target || 1) +
                        " " +
                        (g.targetUnit ?? "")
                      : labels[mark];
                return (
                  <button
                    key={d}
                    disabled={!active}
                    aria-label={
                      title +
                      " · " +
                      label +
                      (a?.loggedDate && fixed && a.loggedDate !== d
                        ? " · Done " + short(a.loggedDate)
                        : "")
                    }
                    aria-pressed={fixed ? undefined : weekIndex === i}
                    onClick={() =>
                      !fixed
                        ? chooseWeek(i)
                        : g.type === "binary"
                          ? open(d)
                          : window.location.assign(
                              "/planner?view=day&date=" + d,
                            )
                    }
                    className={
                      "flex min-h-20 min-w-0 flex-col justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-left disabled:opacity-60 " +
                      (met
                        ? "border-success/50 bg-success/10"
                        : mark === "missed"
                          ? "border-destructive/40 bg-destructive/5"
                          : "border-line bg-surfaceMuted/50") +
                      (!fixed && weekIndex === i ? " ring-2 ring-brand" : "")
                    }
                  >
                    <span className="text-sm font-semibold">{title}</span>
                    <span className="flex max-w-full items-center gap-1.5 text-xs font-medium">
                      <Icon
                        size={15}
                        aria-hidden
                        className={
                          "shrink-0 " +
                          (met
                            ? "text-success"
                            : mark === "missed"
                              ? "text-destructive"
                              : "text-text-muted")
                        }
                      />
                      <span className="min-w-0 break-words">{label}</span>
                    </span>
                    {fixed && a?.loggedDate && a.loggedDate !== d && (
                      <span className="text-xs text-text-muted">
                        Done {short(a.loggedDate)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
          {!fixed && (
            <div className="mt-3 grid grid-cols-7 gap-1">
              {!omer && (
                <>
                  {"SMTWTFS".split("").map((s, i) => (
                    <span
                      className="text-center text-xs text-text-muted"
                      key={i}
                    >
                      {s}
                    </span>
                  ))}
                  {!weekly &&
                    Array.from({ length: start.getDay() }, (_, i) => (
                      <span key={"blank" + i} />
                    ))}
                </>
              )}
              {(weekly ? weeks[weekIndex].dates : days).map(cell)}
            </div>
          )}
          <p className="mt-3 text-xs leading-relaxed text-text-muted">
            {fixed
              ? "Tap a date to review it. Exempt weeks don’t count."
              : weekly
                ? "Select a week, then tap a day to review it."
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
              Tracking from{" "}
              {asDay(g.startDate).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
              . Earlier records remain available.
            </p>
          )}
        </section>
        {streaks && (
          <dl className="grid grid-cols-2 divide-x divide-line rounded-2xl border border-line py-3">
            {(
              [
                ["Current streak", streaks.current, Flame],
                ["Personal best", streaks.best, Trophy],
              ] as const
            ).map(([label, n, Icon]) => (
              <div className="px-3" key={label}>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-text-muted">
                  <Icon size={15} className="shrink-0 text-brand" aria-hidden />
                  {label}
                </dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums">
                  {n} {weekly ? "week" : "day"}
                  {n === 1 ? "" : "s"}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <div className="space-y-3 px-1">
          <Routine goal={g} />
          {["ongoing", "paused", "archived"].includes(g.status) && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <span className="text-sm font-medium">
                {g.status === "ongoing"
                  ? "Active"
                  : g.status === "paused"
                    ? "Paused"
                    : "Archived"}
              </span>
              <button
                disabled={!canManage}
                className={button}
                onClick={() =>
                  onStatus(g.status === "ongoing" ? "paused" : "ongoing")
                }
              >
                {g.status === "ongoing" ? (
                  <Pause size={15} aria-hidden />
                ) : (
                  <Play size={15} aria-hidden />
                )}
                {g.status === "ongoing"
                  ? "Pause goal"
                  : g.status === "paused"
                    ? "Resume goal"
                    : "Restore goal"}
              </button>
              <p className="w-full text-xs text-text-muted" role="status">
                {!canManage
                  ? "Wait for sync to manage tracking."
                  : g.status === "ongoing"
                    ? "Pausing keeps your history."
                    : "Checklist entries are paused. Your history is saved."}
              </p>
            </div>
          )}
        </div>
      </div>
    </Drawer>
  );
}
