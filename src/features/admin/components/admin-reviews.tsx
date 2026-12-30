"use client";

import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { cn } from "@/lib/cn";
import { deleteReview, saveReview } from "../actions/review-actions";
import { REPO, REVIEW_AREAS } from "../content/review-areas";
import { evidenceUrl, readReview, type Problem, type SavedReview } from "../lib/review";
import { reviewPrompt } from "../lib/review-prompt";

const FAILED = "That wasn’t saved. Check your connection and try again.";
const field = "mt-1 w-full rounded-lg border border-line-strong bg-surface px-3 text-base text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand/20";
const link = "font-semibold text-brand underline-offset-2 hover:underline";
const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
const SEVERITY: Record<Problem["severity"], { word: string; look: string }> = {
  high: { word: "Fix soon", look: "bg-destructive-soft text-destructive" }, medium: { word: "Worth fixing", look: "bg-warning-soft text-warning" }, low: { word: "Small", look: "bg-surfaceMuted text-text-muted" },
};

interface Props { reviews: SavedReview[]; commit: string | null; onSaved: (review: SavedReview) => void; onDeleted: (id: string) => void }

export function AdminReviews({ reviews, commit, onSaved, onDeleted }: Props) {
  const [open, setOpen] = useState<string | null>(reviews[0]?.id ?? null);
  return (
    <div className="max-w-2xl space-y-8">
      <NewReview reviews={reviews} commit={commit} onSaved={review => { onSaved(review); setOpen(review.id); }} />
      <section aria-labelledby="all-scores" className="space-y-2">
        <h2 id="all-scores" className="text-lg font-bold text-text">All scores</h2>
        {!reviews.length && <p className="text-base text-text-muted">None yet.</p>}
        {reviews.length > 1 && <p className="text-sm leading-relaxed text-text-muted">Some AIs score higher than others, so a change means most between two reviews by the same one.</p>}
        <ul className="space-y-3">
          {reviews.map(review => {
            const shown = open === review.id;
            // The one before it by the same AI, because only that comparison is fair.
            const before = reviews.find(r => r.reviewer === review.reviewer && r.createdAt < review.createdAt);
            return (
              <li key={review.id}><Card className="px-4">
                <button type="button" aria-expanded={shown} onClick={() => setOpen(shown ? null : review.id)} className="flex min-h-16 w-full items-center gap-3 rounded-lg py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                  <span className="min-w-0 flex-1"><span className="block break-words text-base font-semibold text-text">{review.reviewer}</span><span className="block text-sm text-text-muted">{day(review.createdAt)}</span></span>
                  <span className="shrink-0 text-2xl font-bold tabular-nums text-text">{review.overall}<span className="text-sm font-normal text-text-muted"> / 10</span></span>
                  <ChevronDown className={cn("h-5 w-5 shrink-0 text-text-muted transition-transform", shown && "rotate-180")} aria-hidden="true" />
                </button>
                {shown && <Details review={review} before={before} onDeleted={() => onDeleted(review.id)} />}
              </Card></li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function NewReview({ reviews, commit, onSaved }: Omit<Props, "onDeleted">) {
  const [showEarlier, setShowEarlier] = useState(false);
  const [note, setNote] = useState("");
  const [pasted, setPasted] = useState("");
  const [name, setName] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const read = useMemo(() => pasted.trim() ? readReview(pasted) : null, [pasted]);
  const found = read && !("error" in read) ? read : null;
  const prompt = reviewPrompt({ commit, earlier: showEarlier ? reviews.slice(0, 3) : [] });

  async function save() {
    if (!found) return;
    setSaving(true); setError("");
    const result = await saveReview(pasted, name ?? found.reviewer).catch(() => ({ error: FAILED }));
    if ("error" in result) setError(result.error);
    else { onSaved(result.review); setPasted(""); setName(null); setNote(""); }
    setSaving(false);
  }
  return (
    <section aria-labelledby="new-review" className="space-y-3">
      <h2 id="new-review" className="text-lg font-bold text-text">Get a new review</h2>
      <Card className="space-y-6 p-4">
        <div className="space-y-3">
          <h3 className="text-base font-semibold text-text">1. Copy the prompt</h3>
          <p className="text-sm leading-relaxed text-text-muted">Every AI gets the same words and the same version of the code, the one that’s live now.</p>
          <Button className="w-full" onClick={() => void navigator.clipboard.writeText(prompt).then(() => setNote("Copied. Paste it in a new chat."), () => setNote("Couldn’t copy it. Open the prompt below and copy it from there."))}>Copy the prompt</Button>
          <p role="status" className={cn("text-sm text-text", !note && "sr-only")}>{note}</p>
          {reviews.length > 0 && <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2 text-sm text-text">
            <input type="checkbox" checked={showEarlier} onChange={e => { setShowEarlier(e.target.checked); setNote(""); }} className="mt-0.5 h-5 w-5 shrink-0 accent-brand" />
            <span>Tell it the last scores<span className="block text-text-muted">It can say what changed, but it may lean toward the old numbers. Leave this off for an independent score.</span></span>
          </label>}
          <details className="text-sm text-text">
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-brand">Read the prompt</summary>
            <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-surfaceMuted p-3 font-sans text-sm leading-relaxed">{prompt}</pre>
          </details>
        </div>
        <div className="space-y-2">
          <h3 className="text-base font-semibold text-text">2. Paste it in a new chat with any AI</h3>
          <p className="text-sm leading-relaxed text-text-muted">A chat that hasn’t worked on Beseder, with web access on. If it can’t open the code, <a className={link} href={`${REPO}/archive/${commit ?? "main"}.zip`}>download the code</a> and attach it.</p>
        </div>
        <div className="space-y-3">
          <label className="block text-base font-semibold text-text">3. Paste its answer here
            <textarea rows={5} value={pasted} onChange={e => { setPasted(e.target.value); setName(null); setError(""); }} placeholder="The whole answer, down to the end" className={cn(field, "py-3 font-normal")} />
          </label>
          {read && "error" in read && <p role="alert" className="text-sm text-destructive">{read.error}</p>}
          {found && <>
            <p role="status" className="text-sm text-text">Found {found.scores.filter(s => s.score !== null).length} of {REVIEW_AREAS.length} scores. Overall: <strong>{found.overall} / 10</strong>.{commit && found.commit && !commit.startsWith(found.commit) && " It read a different version of the code than the one that’s live."}</p>
            <label className="block text-sm font-semibold text-text">Which AI was it?<input value={name ?? found.reviewer} maxLength={80} onChange={e => setName(e.target.value)} className={cn(field, "min-h-12 font-normal")} /></label>
            <Button className="w-full" disabled={saving} onClick={() => void save()}>{saving ? "Saving" : "Save this review"}</Button>
          </>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
      </Card>
    </section>
  );
}

function Details({ review, before, onDeleted }: { review: SavedReview; before?: SavedReview; onDeleted: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function remove() {
    setBusy(true); setError("");
    const result = await deleteReview(review.id).catch(() => ({ error: "It wasn’t deleted. Check your connection and try again." }));
    if (result.error) { setError(result.error); setBusy(false); } else onDeleted();
  }
  return (
    <div className="space-y-5 border-t border-line/60 py-4">
      {review.summary && <p className="break-words text-base leading-relaxed text-text">{review.summary}</p>}
      {review.limits && <div className="rounded-lg bg-surfaceMuted p-3 text-sm leading-relaxed text-text"><p className="font-semibold">Before you trust it</p><p className="break-words">{review.limits}</p></div>}
      {review.problems.length > 0 && <div>
        <h3 className="text-base font-bold text-text">What to fix</h3>
        <ul className="divide-y divide-line/60">
          {review.problems.map((p, i) => <li key={i} className="space-y-1 py-3">
            <span className={cn("inline-block rounded-full px-2 py-0.5 text-xs font-semibold", SEVERITY[p.severity].look)}>{SEVERITY[p.severity].word}</span>
            <p className="break-words text-base font-semibold text-text">{p.title}</p>
            {p.fix && <p className="break-words text-sm leading-relaxed text-text-muted">{p.fix}</p>}
            <Evidence places={p.evidence} commit={review.commit} />
          </li>)}
        </ul>
      </div>}
      <div>
        <h3 className="text-base font-bold text-text">Scores</h3>
        <p className="text-sm text-text-muted">Tap one to see why.</p>
        <ul className="divide-y divide-line/60">
          {REVIEW_AREAS.map(area => {
            const s = review.scores.find(x => x.area === area.id), was = before?.scores.find(x => x.area === area.id)?.score;
            const more = !!s && (!!s.why || s.evidence.length > 0);
            const row = <span className="block flex-1">
              <span className="flex items-baseline justify-between gap-3 text-base"><span className="font-semibold text-text">{area.name}</span>
                <span className="shrink-0 tabular-nums text-text">{was != null && s?.score != null && was !== s.score && <span className="text-sm text-text-muted">was {was} · </span>}{s?.score ?? <span className="text-sm text-text-muted">Not scored</span>}</span></span>
              {s?.score != null && <ProgressBar className="mt-2 h-2" percent={s.score * 10} />}
            </span>;
            return (
              <li key={area.id}>
                {more ? <details className="group">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-lg py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand [&::-webkit-details-marker]:hidden">{row}<ChevronDown className="h-4 w-4 shrink-0 text-text-muted transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
                  <div className="pb-3">{s.why && <p className="break-words text-sm leading-relaxed text-text-muted">{s.why}</p>}<Evidence places={s.evidence} commit={review.commit} /></div>
                </details> : <div className="flex py-3 pr-7">{row}</div>}
              </li>
            );
          })}
        </ul>
      </div>
      <p className="text-sm leading-relaxed text-text-muted">
        {review.version === null ? "The overall score is the reviewer’s own. This one was from before the shared prompt." : `Overall is worked out here. Security, Privacy and Data integrity count double. Prompt version ${review.version}.`}
        {review.filesRead !== null && ` It says it read ${review.filesRead} files.`}
        {review.commit && <> Code version <a className={link} href={`${REPO}/tree/${review.commit}`} target="_blank" rel="noreferrer">{review.commit.slice(0, 7)}</a>.</>}
      </p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        {confirming ? <>
          <span className="text-sm text-text">Delete it for good?</span>
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => setConfirming(false)}>Keep</Button>
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => void remove()}>Yes, delete</Button>
        </> : <Button size="sm" variant="secondary" onClick={() => setConfirming(true)}>Delete</Button>}
      </div>
    </div>
  );
}

/** Where the reviewer says it saw something. Tapping one opens that line, so anyone can check it. */
function Evidence({ places, commit }: { places: string[]; commit: string | null }) {
  if (!places.length) return null;
  return <ul className="mt-1 flex flex-wrap gap-x-4">{places.map((where, i) => {
    const url = evidenceUrl(where, commit);
    return <li key={i} className="min-w-0 break-all text-sm">{url ? <a className="inline-flex min-h-11 items-center text-brand" href={url} target="_blank" rel="noreferrer">{where}</a> : <span className="inline-flex min-h-11 items-center text-text-muted">{where}</span>}</li>;
  })}</ul>;
}
