"use client";

import { useEffect } from "react";
import { PageHeader } from "@/components/ui/page-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SharePlan } from "@/features/shabbos/components/share-plan";
import { editingProps } from "@/features/shabbos/lib/people";
import { SHOPPING } from "@/features/shabbos/lib/plan";
import { useShabbosPlan } from "@/features/shabbos/lib/use-shabbos-plan";
import { combine } from "../lib/combine";
import { ShoppingList } from "./shopping-list";

/** One running list for the whole week, Shabbos included. */
export function ShoppingWorkspace() {
  const saved = useShabbosPlan(SHOPPING);
  const { plan, state, setHere } = saved;
  useEffect(() => setHere(SHOPPING, false), [setHere]);
  const left = plan ? combine(plan.shopping.filter(i => !i.done)).length : 0;
  return (
    <div className="mx-auto w-full max-w-2xl space-y-3" {...editingProps(SHOPPING, setHere)}>
      <PageHeader title="Shopping">{left > 0 && <p className="me-1.5 shrink-0 text-sm font-semibold text-text-muted">{left} to buy</p>}{plan && <SharePlan people={saved.people} onChange={saved.reload} showName />}</PageHeader>
      {saved.loadFailed ? (
        <Card className="flex items-center justify-between gap-3 p-4 text-sm text-text"><p>Your list didn’t load.</p><Button size="sm" variant="secondary" onClick={saved.retryLoad}>Try again</Button></Card>
      ) : !plan ? <p role="status" className="py-6 text-sm text-text-muted">Loading your list…</p> : <>
        <ShoppingList plan={plan} saved={saved} update={saved.update} />
      </>}
      {state === "failed" && <Card role="alert" className="flex items-center justify-between gap-3 p-4 text-sm text-text"><p>Your last change isn’t saved yet.</p><Button size="sm" variant="secondary" onClick={saved.retrySave}>Try again</Button></Card>}
    </div>
  );
}
