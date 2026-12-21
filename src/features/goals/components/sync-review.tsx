"use client";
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
          <p className="mb-3 text-sm text-text-muted">
            Choose which version to keep for each difference. Closing this panel
            leaves both copies unchanged.
          </p>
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
                    <span className="font-semibold">
                      {choices[d.key] === side ? "✓ " : ""}
                      {side === "local" ? "This device" : "Server"}
                    </span>
                    <span className="mt-1 block whitespace-pre-line break-words text-xs leading-relaxed text-text-muted">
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
