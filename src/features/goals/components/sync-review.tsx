"use client";
import { Smartphone, Cloud, CircleCheck, Circle } from "lucide-react";
import { useState } from "react";
import { Drawer } from "@/components/ui/drawer";
import {
  planTrackerSync,
  type Choices,
  type TrackerSnapshot,
} from "@/lib/tracker-sync";

export function SyncReview({
  snapshot,
  resolve,
}: {
  snapshot: TrackerSnapshot;
  resolve: (choices: Choices) => void;
}) {
  const [open, setOpen] = useState(false);
  const [choices, pick] = useState<Choices>({});
  const { differences, invalid } = planTrackerSync(snapshot, choices);
  const remaining = differences.filter((d) => !choices[d.key]).length;
  if (!differences.length)
    return (
      <p>
        Some calendar entries have duplicate dates or missing goals. Both copies
        are saved. Sync is paused.
      </p>
    );
  return (
    <>
      <button
        className="min-h-11 rounded-xl bg-brand px-3 text-sm font-semibold text-white"
        onClick={() => setOpen(true)}
      >
        Review changes ({differences.length})
      </button>
      {open && (
        <Drawer
          open
          title="Review changes"
          subtitle="Goals and calendar"
          onClose={() => setOpen(false)}
          footer={
            <button
              className="min-h-12 w-full rounded-xl bg-brand text-sm font-semibold text-white disabled:opacity-50"
              disabled={remaining > 0 || invalid}
              onClick={() => {
                if (
                  window.confirm(
                    "Sync the selected versions across your devices? This replaces the other version of each listed record.",
                  )
                )
                  resolve(choices);
              }}
            >
              {remaining
                ? remaining + " left to review"
                : "Save choices and sync"}
            </button>
          }
        >
          <div className="mb-4 space-y-2">
            <p className="text-sm font-semibold">{differences.length-remaining} of {differences.length} reviewed</p>
            <div className="h-1.5 overflow-hidden rounded-full bg-surfaceMuted"><div className="h-full bg-brand" style={{width:100*(1-remaining/differences.length)+"%"}}/></div>
            <p className="text-sm text-text-muted">Choose a version for each change. Both copies stay as they are until you confirm.</p>
          </div>
          <div className="space-y-3">
            {differences.map((d) => (
              <section
                key={d.key}
                className="space-y-2 rounded-2xl border border-line p-3"
              >
                <h3 className="break-words text-sm font-semibold">{d.label}</h3>
                {(["local", "server"] as const).map((side) => (
                  <button
                    key={side}
                    aria-pressed={choices[d.key] === side}
                    onClick={() => pick((old) => ({ ...old, [d.key]: side }))}
                    className={
                      "w-full rounded-xl border p-3 text-left text-sm " +
                      (choices[d.key] === side
                        ? "border-brand bg-brand/10"
                        : "border-line")
                    }
                  >
                    <span className="flex items-center gap-2 font-semibold">
                      {side==="local"?<Smartphone size={16} aria-hidden/>:<Cloud size={16} aria-hidden/>}
                      {side === "local" ? "This device" : "Server"}
                      {choices[d.key]===side?<CircleCheck size={18} aria-hidden className="ml-auto text-brand"/>:<Circle size={18} aria-hidden className="ml-auto text-text-muted"/>}
                    </span>
                    <span className="mt-2 block whitespace-pre-line [overflow-wrap:anywhere] text-[13px] leading-relaxed text-text-muted">
                      {d[side]}
                    </span>
                  </button>
                ))}
              </section>
            ))}
          </div>
          {invalid && !remaining && (
            <p className="mt-3 text-sm">
              Keep the goal for each saved entry, and only one entry per goal
              per date.
            </p>
          )}
        </Drawer>
      )}
    </>
  );
}
