"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, ChevronRight, Flame, Lock, MessageCircle, Pencil, Phone, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconLinks } from "@/components/ui/icon-links";
import { PageHeader } from "@/components/ui/page-bar";
import type { Meal } from "@/features/shabbos/lib/plan";
import { cn } from "@/lib/cn";
import { dayText } from "@/lib/date";
import type { DirectoryState } from "../lib/api";
import { comingText, tagsOf, type Person } from "../lib/person";
import { walkTo } from "../lib/walk";
import { ConnectSheet } from "./connect-sheet";
import { Face } from "./face";
import { FamilyCard } from "./family-card";
import { MealSheet, withHome } from "./meal-sheet";
import { Tag } from "./tag-icon";
import { TagSheet } from "./tag-sheet";

interface Props { person: Person; directory: DirectoryState; plan: { date: string; meals: Meal[] }; back: { label: string; href?: string; onClick?: () => void }; onEdit: () => void; onOpen: (id: string) => void }

/** Someone's card. The bar has the name, so the page starts with the face and what you can do. */
export function PersonView({ person: p, directory, plan, back, onEdit, onOpen }: Props) {
  const router = useRouter();
  const [sheet, setSheet] = useState<"meal" | "tags" | "connect" | null>(null);
  const people = directory.people!;
  const tags = tagsOf(p), cap = (text: string) => text.replace(/^t/, "T");
  const came = [p.last, p.visited].sort().at(-1), number = p.phone.replace(/[^\d+]/g, "");
  const facts = ([["Phone", p.phone], ["Status", p.status], ["Connected", p.relationships], ["Notes", p.notes]] as const).filter(([, text]) => text);
  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <PageHeader title={p.name} back={back}><Button size="sm" variant="ghost" aria-label={`Edit ${p.name}`} onClick={onEdit}><Pencil className="h-5 w-5" aria-hidden="true" /></Button></PageHeader>
      <div className="flex items-center gap-4">
        <Face person={p} size="xl" className="!h-20 !w-20 !text-2xl" />
        <div className="min-w-0 flex-1">{p.connected || !p.joined
          ? <button type="button" onClick={() => setSheet("connect")} className="-my-1.5 min-h-11 rounded-lg text-sm font-semibold text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">{p.connected ? "Connected" : p.invited ? "Invited to Beseder" : "Invite to Beseder"}</button>
          : <p className="text-sm text-text-muted">On Beseder with you</p>}
          <button type="button" aria-label={`Tags: ${tags.join(", ") || "none"}`} onClick={() => setSheet("tags")} className="-ml-1 mt-1 flex min-h-11 flex-wrap items-center gap-1.5 rounded-lg p-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
            {tags.map(t => <Tag key={t} className="text-text">{t}</Tag>)}
            <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-line-strong px-2.5 py-1 text-xs font-semibold text-brand"><Plus className="h-3.5 w-3.5" aria-hidden="true" />Tag</span>
          </button></div>
      </div>
      <IconLinks tiles links={[
        ...(number ? [{ label: "Call", icon: Phone, href: `tel:${number}` }, { label: "Text", icon: MessageCircle, href: `sms:${number}` }] : []),
        { label: "Shabbos", name: "Plan a Shabbos meal", icon: Flame, onClick: () => setSheet("meal") },
        { label: "Learn", icon: BookOpen, onClick: () => router.push(`/chavrusas?new=1&person=${encodeURIComponent(p.id)}`) },
      ]} />
      {p.allergies && <p className="whitespace-pre-line break-words rounded-xl bg-destructive-soft px-4 py-3 text-base text-text"><strong className="text-destructive">Allergies</strong> {p.allergies}</p>}
      {p.told.map(t => <p key={t.by} className="whitespace-pre-line break-words rounded-xl bg-destructive-soft px-4 py-3 text-base text-text"><strong className="text-destructive">{t.allergies ? "Allergies" : "Food"}</strong> {[t.allergies, ...t.diet].filter(Boolean).join(", ")}<span className="block text-sm text-text-muted">{t.by} wrote this</span></p>)}
      {(p.shares || p.learning.length > 0 || p.going || p.coming || came || p.lastHosted) && <Card aria-label="Together"><ul className="px-4">
        {p.shares && <Line label="Sharing" href="/shabbos">Shabbos plans and recipes</Line>}
        {p.learning.map(l => <Line key={l.id} label={l.finished ? "Finished" : "Learning"} href={`/chavrusas?with=${l.id}`}>{l.subject}</Line>)}
        {p.going && <Line label="Hosting you" href={p.going === plan.date ? "/shabbos?show=meals" : undefined}>{cap(comingText(p.going, plan.date))}</Line>}
        {p.coming && <Line label="Coming" href={p.coming === plan.date ? "/shabbos?show=meals" : undefined}>{cap(comingText(p.coming, plan.date))}</Line>}
        {came && <Line label="Last came">{dayText(came, "dated")}</Line>}
        {p.lastHosted && <Line label="Last hosted you">{dayText(p.lastHosted, "dated")}</Line>}
      </ul></Card>}
      <FamilyCard person={p} directory={directory} onOpen={onOpen} />
      <div>
        <Card aria-label="Only you see this"><ul className="px-4">
          {p.address && <Line label="Address" long={p.address.length > 26} href={walkTo(p)}>{p.address}</Line>}
          {p.city && <Line label="City">{p.city}</Line>}
          {facts.map(([what, text]) => <Line key={what} label={what} long={text.length > 26}>{text}</Line>)}
          {(!p.allergies || !p.notes) && <Line label={[!p.allergies && "Allergies", !p.notes && "Notes"].filter(Boolean).join(" and ").replace("and N", "and n")} onClick={onEdit}><span className="text-brand">Add</span></Line>}
        </ul></Card>
        <p className="mt-2 flex items-start gap-1.5 px-4 text-sm text-text-muted"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />Only you see what you write here, except allergies and food needs. Whoever plans Shabbos with you sees those for your guests.</p>
      </div>
      {sheet === "tags" && <TagSheet title={`Tags for ${p.name}`} value={p.tags} used={people.flatMap(x => x.tags)} onClose={() => setSheet(null)} onSet={async (tag, on) => !!await directory.change({ action: "tag", tag, ids: [p.id], on })} />}
      {sheet === "connect" && <ConnectSheet person={p} directory={directory} onClose={() => setSheet(null)} />}
      {sheet === "meal" && <MealSheet {...withHome(p, people, directory.families)} date={plan.date} meals={plan.meals} onClose={() => setSheet(null)} onDone={directory.load} />}
    </div>
  );
}

/** What it is on the left, and what it says on the right. */
function Line({ label, long, href, onClick, children }: { label: string; /** Words to read, so they go under the label. */ long?: boolean; href?: string; onClick?: () => void; children: ReactNode }) {
  const isTapped = !!href || !!onClick, inside = <><span className="shrink-0 text-base text-text-muted">{label}</span><span className={cn("min-w-0 flex-1 whitespace-pre-line break-words text-base text-text", !long && "text-right")}>{children}</span>{isTapped && <ChevronRight className="-mr-1 h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />}</>;
  const look = cn("flex min-h-12 w-full gap-x-4 text-left", long ? "flex-col py-3" : "items-center py-2", isTapped && "rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand");
  return <li className="border-b border-line/50 last:border-0">{href ? <Link href={href} {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})} className={look}>{inside}</Link> : onClick ? <button type="button" onClick={onClick} className={look}>{inside}</button> : <div className={look}>{inside}</div>}</li>;
}
