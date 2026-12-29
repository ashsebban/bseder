"use client";

import { PageHeader } from "@/components/ui/page-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SharePlan } from "@/features/shabbos/components/share-plan";
import { SHOPPING } from "@/features/shabbos/lib/plan";
import { useShabbosPlan } from "@/features/shabbos/lib/use-shabbos-plan";
import { ShoppingList } from "./shopping-list";

/** One running list for the whole week, Shabbos included. */
export function ShoppingWorkspace() {
  const saved = useShabbosPlan(SHOPPING);
  const { plan, state } = saved;
  const left = plan?.shopping.filter(i => !i.done).length ?? 0;
  return (
    <div className="mx-auto w-full max-w-2xl space-y-3">
      <PageHeader title="Shopping">{left > 0 && <p className="shrink-0 text-sm font-semibold text-text-muted">{left} to buy</p>}</PageHeader>
      {saved.loadFailed ? (
        <Card className="flex items-center justify-between gap-3 p-4 text-sm text-text"><p>Your list didn’t load.</p><Button size="sm" variant="secondary" onClick={saved.retryLoad}>Try again</Button></Card>
      ) : !plan ? <p role="status" className="py-6 text-sm text-text-muted">Loading your list…</p> : <>
        <SharePlan sharedWith={saved.sharedWith} onChange={saved.reload} />
        <ShoppingList plan={plan} saved={saved} update={saved.update} />
      </>}
      {state === "failed" && <Card role="alert" className="flex items-center justify-between gap-3 p-4 text-sm text-text"><p>Your last change isn’t saved yet.</p><Button size="sm" variant="secondary" onClick={saved.retrySave}>Try again</Button></Card>}
    </div>
  );
}
