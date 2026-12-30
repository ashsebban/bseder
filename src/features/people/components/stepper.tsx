import { Minus, Plus } from "lucide-react";

const round = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-40";
/** How many, with a button on each side. */
export function Stepper({ label, hint, value, min, max, onChange }: { label: string; hint?: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-3">
      <div className="min-w-0 flex-1"><p className="text-base font-semibold text-text">{label}</p>{hint && <p className="text-sm text-text-muted">{hint}</p>}</div>
      <button type="button" aria-label="One less" disabled={value <= min} onClick={() => onChange(value - 1)} className={round}><Minus className="h-5 w-5" aria-hidden="true" /></button>
      <output className="w-7 text-center text-xl font-bold tabular-nums text-text">{value}</output>
      <button type="button" aria-label="One more" disabled={value >= max} onClick={() => onChange(value + 1)} className={round}><Plus className="h-5 w-5" aria-hidden="true" /></button>
    </div>
  );
}
