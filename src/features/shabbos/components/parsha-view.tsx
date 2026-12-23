import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { Parsha, Source } from "../content/parshiyos";
import { PrintButton } from "./print-button";

const card = "rounded-2xl border border-line bg-white p-4 md:p-6 print:border-0 print:p-0";

function Quote({ source }: { source: Source }) {
  return (
    <figure className="my-4 border-s-2 border-brand/40 ps-4 print:break-inside-avoid">
      <figcaption className="text-sm font-semibold text-text">
        <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-brand underline-offset-2 hover:underline print:min-h-0">{source.from}</a>
      </figcaption>
      <blockquote lang="he" dir="rtl" className="font-serif text-xl leading-loose text-text">{source.hebrew}</blockquote>
      <p className="mt-2 text-base leading-relaxed text-text"><span className="font-semibold">It means:</span> {source.means}</p>
    </figure>
  );
}

export function ParshaView({ parsha }: { parsha: Parsha }) {
  const d = parsha.dvarTorah;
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

      <section aria-labelledby="what-happened" className={card}>
        <h2 id="what-happened" className="text-lg font-bold text-text">What happened</h2>
        <ol className="mt-3 space-y-3">
          {parsha.steps.map((step, i) => (
            <li key={step.where} className="flex gap-3 text-base leading-relaxed text-text">
              <span aria-hidden="true" className="w-5 shrink-0 text-end font-bold tabular-nums text-brand">{i + 1}</span>
              <p>{step.text} <span className="whitespace-nowrap text-sm text-text-muted">({step.where})</span></p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="dvar-torah" className={card}>
        <p className="text-sm text-text-muted">A dvar Torah to share</p>
        <h2 id="dvar-torah" className="text-lg font-bold text-text">{d.title}</h2>
        <Quote source={d.opening} />
        <h3 className="mt-5 text-base font-bold text-text">The question</h3>
        <p className="mt-1 text-base leading-relaxed text-text">{d.question}</p>
        {d.questionSource && <Quote source={d.questionSource} />}
        <h3 className="mt-5 text-base font-bold text-text">The answer</h3>
        <Quote source={d.answer} />
        <h3 className="mt-5 text-base font-bold text-text">The lesson</h3>
        <p className="mt-1 text-base leading-relaxed text-text">{d.lesson}</p>
        <h3 className="mt-5 text-base font-bold text-text">Ask the table</h3>
        <p className="mt-1 text-base leading-relaxed text-text">{d.askTheTable}</p>
        <p className="mt-5 border-t border-line/60 pt-3 text-xs leading-relaxed text-text-muted">
          The Hebrew is quoted from Sefaria. The translations, lesson and question are Beseder’s own words, not the commentators’.
          {parsha.checkedBy && ` Checked by ${parsha.checkedBy}.`}
        </p>
      </section>
    </article>
  );
}
