import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PARSHIYOS, type Parsha, type Source } from "../content/parshiyos";
import { cn } from "@/lib/cn";
import { ParshaArt, type ParshaPart } from "./parsha-art";
import { PrintButton } from "./print-button";

const card = "rounded-2xl border border-line bg-white p-4 md:p-6 print:border-0 print:p-0";

function Quote({ source }: { source: Source }) {
  return (
    <figure className="my-4 border-s-2 border-brand/40 ps-4 print:break-inside-avoid">
      <blockquote lang="he" dir="rtl" className="font-serif text-xl leading-loose text-text">{source.hebrew}</blockquote>
      <p className="mt-1 text-base leading-relaxed text-text">“{source.means}”</p>
      <figcaption className="text-sm font-semibold">
        <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-brand underline-offset-2 hover:underline print:min-h-0">{source.from}</a>
      </figcaption>
    </figure>
  );
}

const PARTS: { part: ParshaPart; label: string; on: string }[] = [
  { part: "story", label: "Summary", on: "bg-brand-soft text-brand" },
  { part: "dvar-torah", label: "Dvar Torah", on: "bg-warning-soft text-warning-strong" },
];

/** One half shows at a time on screen. Printing always gives both. */
export function ParshaView({ parsha, part = "story" }: { parsha: Parsha; part?: ParshaPart }) {
  const href = (slug: string, to: ParshaPart) => `/shabbos/parsha/${slug}${to === "dvar-torah" ? "?part=dvar-torah" : ""}`;
  const d = parsha.dvarTorah;
  const at = PARSHIYOS.findIndex(p => p.slug === parsha.slug);
  const before = PARSHIYOS[at - 1];
  const after = PARSHIYOS[at + 1];
  return (
    <article className="mx-auto w-full max-w-2xl space-y-3 print:space-y-6">
      <Link href="/shabbos" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand print:hidden">
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />Shabbos
      </Link>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text">{parsha.name}</h1>
          <p className="text-sm text-text-muted">{parsha.where} · about 5 minutes</p>
        </div>
        <PrintButton />
      </header>
      {!parsha.checkedBy && (
        <p role="note" className="rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-text">Draft. No one has checked this one yet, so look up the sources before you share it.</p>
      )}

      <nav aria-label="Parts" className="grid grid-cols-2 gap-2 print:hidden">
        {PARTS.map(p => (
          <Link key={p.part} href={href(parsha.slug, p.part)} replace scroll={false} aria-current={p.part === part ? "page" : undefined}
            className={cn("flex min-h-16 items-center gap-3 rounded-2xl px-3 py-2", p.part === part ? p.on : "border border-line bg-white text-text-muted")}>
            <ParshaArt part={p.part} className="h-8 w-14 shrink-0" />
            <span className={cn("text-base font-bold leading-tight", p.part === part && "text-text")}>{p.label}</span>
          </Link>
        ))}
      </nav>

      <section aria-labelledby="what-happened" className={cn(card, part !== "story" && "hidden print:block")}>
        <h2 id="what-happened" className="text-2xl font-bold leading-tight tracking-tight text-text">Parsha Summary</h2>
        <ol className="mt-4">
          {parsha.steps.map((step, i) => (
            <li key={step.where} className="relative flex gap-4 pb-6 text-base leading-relaxed text-text last:pb-0 print:pb-3">
              {i < parsha.steps.length - 1 && <span aria-hidden="true" className="absolute bottom-1 start-4 top-10 -ms-px border-s-2 border-dashed border-brand/40" />}
              <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-bold tabular-nums text-brand">{i + 1}</span>
              <p className="pt-0.5">{step.text} <span className="whitespace-nowrap text-sm text-text-muted">({step.where})</span></p>
            </li>
          ))}
        </ol>
        <Link href={href(parsha.slug, "dvar-torah")} replace className="mt-6 flex min-h-16 items-center gap-3 rounded-2xl bg-warning-soft px-4 py-3 text-warning-strong print:hidden">
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Next: your back pocket dvar Torah</span><span className="block text-base font-bold text-text">{d.title}</span></span>
          <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
        </Link>
      </section>

      <section aria-labelledby="dvar-torah" className={cn(card, part !== "dvar-torah" && "hidden print:block")}>
        <p className="text-sm font-semibold text-warning-strong">Back Pocket Dvar Torah</p>
        <h2 id="dvar-torah" className="text-2xl font-bold leading-tight tracking-tight text-text">{d.title}</h2>
        {d.told.map((part, i) => typeof part === "string"
          ? <p key={i} className="mt-3 text-base leading-relaxed text-text">{part}</p>
          : <Quote key={i} source={part} />)}
        <div className="mt-6 rounded-3xl bg-warning-soft p-5 print:break-inside-avoid print:p-0">
          <h3 className="text-base font-bold text-warning-strong">The lesson</h3>
          <p className="mt-1 text-lg leading-relaxed text-text">{d.lesson}</p>
        </div>
        <div className="mt-3 rounded-3xl rounded-es-md bg-brand-soft p-5 print:break-inside-avoid print:p-0">
          <h3 className="text-base font-bold text-brand">Ask the table</h3>
          <p className="mt-1 text-lg leading-relaxed text-text">{d.askTheTable}</p>
        </div>
        <p className="mt-5 border-t border-line/60 pt-3 text-xs leading-relaxed text-text-muted">
          The Hebrew is quoted from Sefaria. The translations, explanations and lesson are Beseder’s own words, not the commentators’.
          {parsha.checkedBy && ` Checked by ${parsha.checkedBy}.`}
        </p>
      </section>

      <nav aria-label="Other weeks" className="grid grid-cols-3 items-center gap-2 text-sm font-semibold text-brand print:hidden">
        {before ? <Link href={href(before.slug, part)} className="inline-flex min-h-11 items-center gap-1"><ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />{before.name}</Link> : <span />}
        <Link href="/shabbos/parsha" className="inline-flex min-h-11 items-center justify-center">All weeks</Link>
        {after ? <Link href={href(after.slug, part)} className="inline-flex min-h-11 items-center justify-end gap-1">{after.name}<ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" /></Link> : <span />}
      </nav>
    </article>
  );
}
