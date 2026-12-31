import type { ReactNode } from "react";
import { Check, Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { Swipe, type SwipeAction } from "@/components/ui/swipe";
import { Face, type Faced } from "./face";

interface Props { person: Faced; /** Instead of a face, for a family or a button. */ face?: ReactNode; /** The one thing worth knowing here. */ about?: ReactNode; warn?: boolean; end?: ReactNode; /** A button of its own at the end, such as Remove. */ control?: ReactNode; onClick?: () => void; pressed?: boolean; label?: string; /** Behind the row, for a swipe to the left. */ actions?: readonly SwipeAction[] }
/** One person on one line, wherever people are listed: face, name, one fact, one control. */
export function PersonRow({ person, face, about, warn, end, control, onClick, pressed, label, actions }: Props) {
  const line = "border-b border-line/50 group-last/person:border-0", look = "flex min-h-14 min-w-0 flex-1 items-center gap-3 text-left", inside = <>
    {face ?? <Face person={person} />}
    <span className={cn("flex min-h-14 min-w-0 flex-1 items-center gap-3", line)}>
      <span className="min-w-0 flex-1 py-2"><span className="block break-words text-base font-semibold leading-snug text-text">{person.name}</span>
        {about && <span className={cn("block truncate text-sm", warn ? "text-destructive" : "text-text-muted")}>{about}</span>}</span>
      {end}
    </span>
  </>;
  const row = <>{onClick
    ? <button type="button" aria-label={label} aria-pressed={pressed} onClick={onClick} className={look + " rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand active:opacity-60"}>{inside}</button>
    : <div className={look}>{inside}</div>}{control && <span className={cn("flex items-center", line)}>{control}</span>}</>;
  return <li className="group/person flex">{actions?.length ? <Swipe actions={actions}>{row}</Swipe> : row}</li>;
}
/** Stands where a face would, on the line that adds someone. */
export const AddCircle = () => <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-line-strong text-brand"><Plus className="h-5 w-5" /></span>;
/** At the end of a line that can be chosen. */
export const Tick = ({ on }: { on: boolean }) => <span aria-hidden="true" className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full border", on ? "border-brand bg-brand text-onBrand" : "border-line-strong")}>{on && <Check className="h-4 w-4" strokeWidth={3} />}</span>;
/** Stands where a face would, for kids without a card. */
export const KidsFace = ({ count }: { count: number }) => <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand">{count}</span>;
