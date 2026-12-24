import { cn } from "@/lib/cn";
import { REVIEWS } from "@/features/admin/content/reviews";

const day = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

export function AdminReviews() {
  return (
    <div className="max-w-2xl space-y-8">
      {REVIEWS.map(review => (
        <section key={review.id} aria-labelledby={review.id} className="space-y-3">
          <div className="flex items-end justify-between gap-4">
            <div><h2 id={review.id} className="text-lg font-bold text-text">{review.by}</h2><p className="text-sm text-text-muted">{day(review.date)}</p></div>
            <p className="text-3xl font-bold tabular-nums text-text">{review.overall}<span className="text-base font-normal text-text-muted"> / 10</span></p>
          </div>
          <p className="rounded-2xl bg-warning-soft p-4 text-sm leading-relaxed text-text">{review.caution}</p>
          <ul className="divide-y divide-line/60 rounded-2xl border border-line bg-white px-4">
            {review.scores.map(s => (
              <li key={s.area} className="py-3">
                <div className="flex items-baseline justify-between gap-3 text-base"><span className="font-semibold text-text">{s.area}</span><span className="tabular-nums text-text">{s.score}</span></div>
                <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-surfaceMuted"><div className={cn("h-full rounded-full bg-brand")} style={{ width: `${s.score * 10}%` }} /></div>
                {s.since && <p className="mt-2 text-sm leading-relaxed text-text-muted"><span className="font-semibold">Since then: </span>{s.since}</p>}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-sm leading-relaxed text-text-muted">The scores stay as the reviewer gave them. For new ones, ask for a fresh review of the main branch, then send it to Claude to add here.</p>
    </div>
  );
}
