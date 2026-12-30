"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, CalendarHeart, ChevronRight, Flame, Lock, MessageCircle, Pencil, Phone, Users, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconLinks } from "@/components/ui/icon-links";
import { PageHeader } from "@/components/ui/page-bar";
import type { Meal } from "@/features/shabbos/lib/plan";
import { dayText } from "@/lib/date";
import type { DirectoryState } from "../lib/api";
import { comingText, membersOf, tagsOf, unnamed, type Person } from "../lib/person";
import { Face, More, Tag } from "./face";
import { FamilySheet } from "./family-sheet";
import { MealSheet } from "./meal-sheet";

interface Props { person: Person; directory: DirectoryState; plan: { date: string; meals: Meal[] }; back: { label: string; href?: string; onClick?: () => void }; onEdit: () => void; onOpen: (id: string) => void }

export function PersonView({ person: p, directory, plan, back, onEdit, onOpen }: Props) {
  const router = useRouter();
  const [sheet, setSheet] = useState<"family" | "meal" | null>(null);
  const people = directory.people!, family = directory.families.find(f => f.id === p.family);
  const members = family ? membersOf(people, family) : [], more = family ? unnamed(family, members.length) : 0;
  const came = [p.last, p.visited].sort().at(-1), number = p.phone.replace(/[^\d+]/g, "");
  const facts: [string, string][] = [["Allergies", p.allergies], ["Notes", p.notes], ["Status", p.status], ["Connected", p.relationships], ["Phone", p.phone]];
  const written = facts.filter(([, text]) => text);
  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <PageHeader title={p.name} back={back}><Button size="sm" variant="ghost" aria-label={`Edit ${p.name}`} onClick={onEdit}><Pencil className="h-5 w-5" aria-hidden="true" /></Button></PageHeader>
      <Card aria-label={`About ${p.name}`} className="flex flex-col items-center gap-3 px-2 pb-1 pt-5 text-center">
        <Face person={p} size="xl" />
        <div className="flex flex-wrap justify-center gap-1.5">{tagsOf(p).map(t => <Tag key={t}>{t}</Tag>)}</div>
        {p.joined && <p className="text-sm text-text-muted">On Beseder with you</p>}
        <div className="w-full"><IconLinks links={[
        ...(number ? [{ label: "Call", icon: Phone, href: `tel:${number}` }, { label: "Text", icon: MessageCircle, href: `sms:${number}` }] : []),
        { label: "Add to meal", icon: Flame, onClick: () => setSheet("meal") },
        { label: "Learn", icon: BookOpen, onClick: () => router.push(`/chavrusas?new=1&person=${encodeURIComponent(p.id)}`) },
        ]} /></div>
      </Card>
      {(p.shares || p.learning.length > 0 || p.coming || came) && (
        <Card aria-label="Together"><ul className="divide-y divide-line/60">
          {p.shares && <Line icon={CalendarHeart} href="/shabbos">You share <strong>Shabbos plans, shopping and recipes</strong></Line>}
          {p.learning.map(l => <Line key={l.id} icon={BookOpen} href={`/chavrusas?with=${l.id}`}>{l.finished ? "Finished" : "Learning"} <strong>{l.subject}</strong></Line>)}
          {p.coming && <Line icon={Flame} href={p.coming === plan.date ? "/shabbos?show=meals" : undefined}>Coming <strong>{comingText(p.coming, plan.date)}</strong></Line>}
          {came && <Line icon={Flame}>Last came <strong>{dayText(came, "dated")}</strong></Line>}
        </ul></Card>
      )}
      <Card aria-label="Family" className="p-4">
        {family ? <>
          <div className="flex items-baseline justify-between gap-3"><h2 className="min-w-0 break-words text-base font-bold text-text">{family.name}</h2><p className="shrink-0 text-sm text-text-muted">{family.size} {family.size === 1 ? "person" : "people"}</p></div>
          <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-3">
            {members.map(m => <li key={m.id} className="w-16"><button type="button" disabled={m.id === p.id} onClick={() => onOpen(m.id)} className="flex w-full flex-col items-center gap-1 rounded-lg text-sm text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><Face person={m} size="lg" /><span className="w-full truncate text-center">{m.name.split(" ")[0]}</span></button></li>)}
            {more > 0 && <li className="flex w-16 flex-col items-center gap-1 text-sm text-text-muted"><More count={more} size="lg" /><span>more</span></li>}
          </ul>
          <button type="button" onClick={() => setSheet("family")} className="mt-1 min-h-11 text-sm font-semibold text-brand">Change family</button>
        </> : <button type="button" onClick={() => setSheet("family")} className="flex min-h-11 w-full items-center gap-3 text-left text-base text-text"><Users className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" /><span className="min-w-0 flex-1"><span className="block font-semibold">Add their family</span><span className="block text-sm text-text-muted">So everyone is counted when they come</span></span><ChevronRight className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" /></button>}
      </Card>
      <Card aria-label="Only you see this" className="p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-text-muted"><Lock className="h-4 w-4" aria-hidden="true" />Only you see this</h2>
        {written.length ? <dl className="mt-2 space-y-3">{written.map(([what, text]) => <div key={what}><dt className="text-sm text-text-muted">{what}</dt><dd className={what === "Allergies" ? "whitespace-pre-line break-words text-base font-semibold text-destructive" : "whitespace-pre-line break-words text-base text-text"}>{text}</dd></div>)}</dl>
          : <button type="button" onClick={onEdit} className="mt-1 min-h-11 text-left text-base font-semibold text-brand">Add allergies, a phone number or notes</button>}
      </Card>
      {sheet === "family" && <FamilySheet person={p} family={family} people={people} onClose={() => setSheet(null)} onSave={async (next, list) => !!await directory.change({ action: "family", family: next, members: list })} />}
      {sheet === "meal" && <MealSheet person={p} family={members} more={more} date={plan.date} meals={plan.meals} onClose={() => setSheet(null)} onDone={directory.load} />}
    </div>
  );
}

function Line({ icon: Icon, href, children }: { icon: LucideIcon; href?: string; children: ReactNode }) {
  const inside = <><Icon className="h-5 w-5 shrink-0 text-info" aria-hidden="true" /><span className="min-w-0 flex-1 break-words">{children}</span>{href && <ChevronRight className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />}</>;
  const look = "flex min-h-12 items-center gap-3 px-4 py-2 text-base text-text";
  return <li>{href ? <Link href={href} className={look + " rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"}>{inside}</Link> : <div className={look}>{inside}</div>}</li>;
}
