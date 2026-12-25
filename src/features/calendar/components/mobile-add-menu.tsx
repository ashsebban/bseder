import { ChevronRight, ListChecks, Plus, Target } from "lucide-react";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";

export type AddChoice = "task" | "goal" | "my-goal";
type Props = { date: Date; onClose: () => void; onChoose: (choice: AddChoice) => void };

const CHOICES = [
  { id: "task", title: "New task", description: "One time, like “call the plumber.”", Icon: Plus },
  { id: "goal", title: "New goal", description: "Something you’ll do again and again.", Icon: Target },
  { id: "my-goal", title: "One of my goals", description: "Put a goal you already have on this day.", Icon: ListChecks },
] as const;

export function MobileAddMenu({ date, onClose, onChoose }: Props) {
  return (
    <ResponsiveDialog open onClose={onClose} title="What do you want to add?" bodyClassName="overflow-y-auto overscroll-contain px-4 py-1"
      description={date.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}>
      {CHOICES.map(({ id, title, description, Icon }) => (
        <button key={id} type="button" onClick={() => onChoose(id)} className="flex min-h-[72px] w-full items-center gap-3 border-b border-line/60 py-2 text-left last:border-b-0">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand"><Icon className="h-5 w-5" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1"><span className="block text-base font-semibold">{title}</span><span className="mt-0.5 block text-sm leading-snug text-text-muted">{description}</span></span>
          <ChevronRight className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />
        </button>
      ))}
    </ResponsiveDialog>
  );
}
