import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, Footprints, MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconLinks } from "@/components/ui/icon-links";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Face } from "@/features/people/components/face";
import { PeoplePicker } from "@/features/people/components/people-picker";
import { PersonRow } from "@/features/people/components/person-row";
import { useDirectory } from "@/features/people/lib/api";
import { blank, personFor } from "@/features/people/lib/person";
import { walkTo } from "@/features/people/lib/walk";
import { theirs, type PlanMeal } from "../lib/plan";

type Host = NonNullable<PlanMeal["host"]>;
/** A meal at someone else's house: whose, and what it takes to get there. */
export function MealHost({ mealId, host, onChange }: { mealId: string; host: Host; /** Left out: at home after all. */ onChange: (host?: Host) => void }) {
  const router = useRouter();
  const { people, families, failed, load, change } = useDirectory();
  const [open, setOpen] = useState<"host" | "choose" | null>(null);
  const [problem, setProblem] = useState("");
  const about = personFor(people ?? [], host.id), number = about?.phone.replace(/[^\d+]/g, ""), close = () => { setOpen(null); setProblem(""); };
  const choose = (next: Host) => { onChange(next); close(); };
  async function openCard(isEditing: boolean) {
    if (!about && !await change({ action: "save", card: blank(host.id, host.name) })) return setProblem("Their card didn’t open. Try again.");
    router.push(`/people?who=${encodeURIComponent(about?.id ?? host.id)}&meal=${mealId}${isEditing ? "&edit=1" : ""}`);
  }
  return (
    <section aria-label="Where you’re eating">
      <ul><PersonRow person={{ name: `At ${theirs(host.name)}` }} face={<Face person={about ?? host} />} label={`Eating at ${theirs(host.name)}`} about={about?.address} onClick={() => setOpen("host")} end={<ChevronRight className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />} /></ul>
      {open === "host" && <ResponsiveDialog open title={host.name} onClose={close}>
        <div className="space-y-4">
          {(number || about?.address) && <IconLinks tiles links={[
            { label: "Call", icon: Phone, href: number ? `tel:${number}` : undefined }, { label: "Text", icon: MessageCircle, href: number ? `sms:${number}` : undefined },
            { label: "Walk there", icon: Footprints, href: about?.address ? walkTo(about) : undefined, outside: true },
          ]} />}
          {about && !about.address && <button type="button" className="min-h-11 text-base font-semibold text-brand" onClick={() => void openCard(true)}>Add their address</button>}
          {about?.notes && <p className="whitespace-pre-line break-words text-base text-text">{about.notes}</p>}
          {problem && <p role="alert" className="text-sm font-semibold text-destructive">{problem}</p>}
          <div className="flex gap-2"><Button variant="secondary" className="flex-1" onClick={() => void openCard(false)}>Open card</Button><Button variant="secondary" className="flex-1" onClick={() => setOpen("choose")}>Someone else</Button></div>
          <button type="button" className="min-h-11 w-full text-sm font-semibold text-destructive" onClick={() => { close(); onChange(undefined); }}>Eating at home instead</button>
        </div>
      </ResponsiveDialog>}
      {open === "choose" && <PeoplePicker title="Where are you eating?" people={people} families={families} failed={failed} onRetry={load} isHosts onClose={close} onPick={p => choose({ id: p.id, name: p.name })} onNew={name => choose({ id: crypto.randomUUID(), name })} />}
    </section>
  );
}
