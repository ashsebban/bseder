"use client";

import type { ReactNode } from "react";
import { useSession } from "next-auth/react";
import { ExternalLink } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/cn";
import { MASECHTOS, type Chavrusa } from "../lib/learning";

// What makes these pages about two people and a sefer: the pair, the open sefer, its cover once finished, and the shelf.

/** You and them. Until they join, their place is drawn as one that is waiting for them. */
export function Pair({ c, size = "md" }: { c: Pick<Chavrusa, "name" | "avatar" | "joined">; size?: "md" | "lg" }) {
  const me = useSession().data?.user, small = size === "lg" && "max-[359px]:h-10 max-[359px]:w-10 max-[359px]:text-sm";
  return (
    <span aria-hidden="true" className="flex shrink-0 items-center">
      <span className="relative rounded-full bg-surface"><Avatar name={me?.name || "You"} imageUrl={me?.image} size={size} className={cn(small)} /></span>
      <span className={cn("relative -ml-3 rounded-full bg-surface", !c.joined && "border-2 border-dashed border-line-strong")}><Avatar name={c.name} imageUrl={c.avatar} size={size} className={cn(small, !c.joined && "opacity-70 ring-0")} /></span>
    </span>
  );
}

/** An open sefer. With `href`, tapping where they're holding opens that page. It reads from the right, so the page just learned is on the right and the one they're holding at is on the left. */
export function OpenSefer({ holding, last, href }: { holding: ReactNode; last: ReactNode; href?: string | null }) {
  const page = "relative flex min-h-36 min-w-0 flex-col justify-center px-2 pb-6 pt-8 text-center";
  const ribbon = <span aria-hidden="true" className="absolute -top-px left-3 h-8 w-3 bg-info [clip-path:polygon(0_0,100%_0,100%_100%,50%_76%,0_100%)]" />;
  return (
    <div className="pb-2.5">
      <div className="relative grid grid-cols-2 rounded-lg border border-line-strong bg-surface shadow-[0_4px_0_-1px_rgb(var(--color-surface)),0_5px_0_-1px_rgb(var(--color-line-strong)),0_9px_0_-3px_rgb(var(--color-surface)),0_10px_0_-3px_rgb(var(--color-line-strong))]">
        {href ? <a href={href} target="_blank" rel="noreferrer" className={cn(page, "rounded-l-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand")}>
          {ribbon}{holding}
          <span className="mt-2 inline-flex items-center justify-center gap-1 text-sm font-semibold text-brand">Open on Sefaria<ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /></span>
        </a> : <div className={page}>{ribbon}{holding}</div>}
        <div className={cn(page, "border-l border-line")}>{last}</div>
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 w-10 -translate-x-1/2 bg-gradient-to-r from-transparent via-shade/15 to-transparent" />
      </div>
    </div>
  );
}
export function PageWords({ label, big, small, main }: { label: string; big: string; small?: ReactNode; main?: boolean }) {
  return <>
    <span className="text-sm text-text-muted">{label}</span>
    <span className={cn("break-words font-serif font-bold leading-tight", main ? "text-info" : "text-text", big.length > 9 ? "text-xl" : main ? "text-4xl" : "text-2xl")}>{big}</span>
    {small && <span className="mt-1 text-sm text-text-muted">{small}</span>}
  </>;
}

/** What is said on finishing. It is for Gemara and Mishnah. */
const hasHadran = (subject: string) => Object.hasOwn(MASECHTOS, subject) || subject.startsWith("Mishnah ") && subject !== "Mishnah Berurah";
export function SeferCover({ subject, children }: { subject: string; children: ReactNode }) {
  return (
    <div className="mx-auto w-64 max-w-full rounded-lg border-r-[10px] border-onBrand/25 bg-brand p-3 text-onBrand shadow-soft">
      <div className="flex min-h-72 flex-col items-center justify-center gap-3 rounded border-2 border-onBrand/40 px-3 py-6 text-center">
        {hasHadran(subject) && <p lang="he" dir="rtl" className="font-serif text-xl">הדרן עלך</p>}
        <h2 className="max-w-full break-words font-serif text-3xl font-bold leading-tight">{subject}</h2>
        <span aria-hidden="true" className="h-0.5 w-12 bg-onBrand/40" />
        <div className="text-base">{children}</div>
      </div>
    </div>
  );
}

const HEIGHTS = ["h-40", "h-44", "h-36"], LOOKS = ["bg-brand text-onBrand", "border border-line-strong bg-button2 text-onButton2", "bg-info-soft text-info"];
/** Every sefer they finished, standing on a shelf. */
export function Shelf({ finished, onOpen }: { finished: Chavrusa[]; onOpen: (id: string) => void }) {
  return (
    <ul className="flex items-end gap-1.5 overflow-x-auto border-b-8 border-line px-3 pt-1">
      {finished.map((c, i) => (
        <li key={c.id} className="shrink-0">
          <button type="button" aria-label={`${c.name} ${c.subject}, finished`} onClick={() => onOpen(c.id)} className={cn("flex w-14 items-center justify-center rounded-t-lg px-2 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", HEIGHTS[i % 3], LOOKS[i % 3])}>
            <span className="line-clamp-2 max-h-full rotate-180 font-serif text-base font-bold leading-tight [writing-mode:vertical-rl]">{c.subject}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
