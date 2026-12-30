"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, ChefHat, Plus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chips } from "@/components/ui/chips";
import { ProgressBar } from "@/components/ui/progress-bar";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Select } from "@/components/ui/select";
import { AddBox } from "@/components/ui/tick-list";
import { useUndo } from "@/components/ui/toast";
import { amountText, readIngredient } from "@/features/cookbook/lib/ingredient";
import { cn } from "@/lib/cn";
import { addStore, buyAgain, byStore, clearCart, putBack, removeStore, shoppingText, storesFor, type ShabbosPlan, type ShoppingItem } from "@/features/shabbos/lib/plan";
import { combine, dishesOf, rewrite, type ShoppingLine } from "../lib/combine";

interface Props { plan: ShabbosPlan; saved: { lastStores: string[]; fresh: ReadonlySet<string> }; update: (next: ShabbosPlan) => void }

export function ShoppingList({ plan, saved, update }: Props) {
  const stores = storesFor(plan, saved.lastStores);
  const [chosen, setChosen] = useState<string | null>(null);
  const [naming, setNaming] = useState(false);
  const [opened, setOpened] = useState<string | null>(null);
  const [sent, setSent] = useState("");
  const store = chosen && stores.includes(chosen) ? chosen : null;
  const set = (shopping: ShoppingItem[]) => update({ ...plan, shopping });
  const offerUndo = useUndo(), latest = useRef({ plan, update });
  latest.current = { plan, update };
  const toggle = (line: ShoppingLine) => set(plan.shopping.map(i => line.items.includes(i) ? { ...i, done: !line.done } : i));
  function remove(line: ShoppingLine) {
    const removed = line.items.map(item => ({ item, at: plan.shopping.indexOf(item) }));
    set(plan.shopping.filter(i => !line.items.includes(i)));
    offerUndo(line.text, () => { const { plan: now, update: save } = latest.current; save({ ...now, shopping: removed.reduce((list, r) => putBack(list, r.item, r.at), now.shopping) }); });
  }
  function change(line: ShoppingLine, text: string, store: string | undefined) {
    const mine = new Set(line.items.map(i => i.id));
    set((text && text !== line.text ? rewrite(plan.shopping, line, text) : plan.shopping).map(i => mine.has(i.id) ? { ...i, store } : i));
  }
  const shown = store ? plan.shopping.filter(i => i.store === store) : plan.shopping;
  const groups = byStore(shown, stores);
  const done = shown.filter(i => i.done), inCart = combine(done), again = buyAgain(plan, store);
  const left = (name?: string) => combine(plan.shopping.filter(i => !i.done && (!name || i.store === name))).length;
  const toBuy = left(store ?? undefined), line = opened ? combine(plan.shopping).find(l => l.id === opened) : undefined;
  const rows = (lines: ShoppingLine[]) => <ul>{lines.map(l => <Row key={l.id} line={l} fresh={l.items.some(i => saved.fresh.has(i.id))} onToggle={() => toggle(l)} onOpen={() => setOpened(l.id)} />)}</ul>;

  async function send() {
    const text = shoppingText(shown, stores);
    if (navigator.share) { await navigator.share({ text }).catch(() => {}); return; }
    await navigator.clipboard.writeText(text).then(() => setSent("Copied. Paste it into a message."), () => setSent("Couldn’t copy the list."));
  }
  function nameStore(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get("store") ?? "").trim().replace(/\s+/g, " ");
    if (name) {
      update(addStore(plan, saved.lastStores, name));
      setChosen(stores.find(s => s.toLowerCase() === name.toLowerCase()) ?? name);
    }
    setNaming(false);
  }

  return (
    <div role="group" aria-label="Shopping list" className="space-y-3">
      <AddBox key={store ?? ""} label="Add to the shopping list" placeholder={store ? `Add for ${store}` : "Add an item"} full={plan.shopping.length >= 150}
        onAdd={text => set([...plan.shopping, { id: crypto.randomUUID(), text, done: false, ...(store ? { store } : {}) }])} />
      <Chips label="Filter by store" value={store ?? ""} onChange={value => { setChosen(value || null); setNaming(false); }}
        options={stores.length ? [{ value: "", label: "All", count: left() }, ...stores.map(s => ({ value: s, label: s, count: left(s) }))] : []}
        after={stores.length < 20 && <button type="button" className="flex min-h-11 shrink-0 items-center gap-1 rounded-full px-3 text-sm font-semibold text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand" onClick={() => setNaming(!naming)}>
          {naming ? "Cancel" : <><Plus className="h-4 w-4" aria-hidden="true" />Store</>}</button>} />
      {naming && (
        <form onSubmit={nameStore} className="flex gap-2">
          <input name="store" autoFocus maxLength={40} enterKeyHint="done" aria-label="Store name" placeholder="Store name" onKeyDown={e => { if (e.key === "Escape") setNaming(false); }} className={box} />
          <Button type="submit" size="sm">Save store</Button>
        </form>
      )}
      {inCart.length > 0 && <ProgressBar percent={inCart.length / (inCart.length + toBuy) * 100} label={`${inCart.length} of ${inCart.length + toBuy} in the cart`} />}

      {groups.map(g => {
        const lines = combine(g.items);
        return (
          <Card key={g.store ?? ""} aria-label={g.store ?? "Any store"} className="overflow-hidden py-1">
            {!store && (groups.length > 1 || g.store) && <h2 className="flex items-center justify-between gap-3 px-4 pb-0.5 pt-2 text-sm font-bold text-text"><span className="min-w-0 truncate">{g.store ?? "Any store"}</span><span className="font-semibold tabular-nums text-text-muted">{lines.length}</span></h2>}
            {rows(lines)}
          </Card>
        );
      })}
      {!shown.length && <p className="py-4 text-center text-base text-text-muted">{store ? `Nothing to get at ${store} yet.` : "Nothing on the list yet."}</p>}
      {done.length > 0 && (
        <section aria-label="In the cart" className="rounded-2xl bg-surfaceMuted pb-1">
          <div className="flex items-center justify-between ps-4"><h2 className="text-sm font-bold text-text-muted">In the cart ({inCart.length})</h2>
            <Button variant="ghost" size="sm" onClick={() => update(clearCart(plan, done))}>Clear</Button></div>
          {rows(inCart)}
        </section>
      )}
      {again.length > 0 && (
        <section aria-label="Buy again">
          <h2 className="mb-1.5 px-1 text-sm font-bold text-text">Buy again</h2>
          <ul className="flex flex-wrap gap-1.5">
            {again.map(b => (
              <li key={b.text} className="max-w-full"><button type="button" aria-label={`Add ${b.text}`} onClick={() => set([...plan.shopping, { id: crypto.randomUUID(), done: false, ...b }])}
                className="inline-flex min-h-11 max-w-full items-center gap-1 rounded-full border border-dashed border-line-strong px-3 text-sm font-semibold text-text-muted hover:border-brand/40 hover:text-brand">
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="truncate">{b.text}</span></button></li>
            ))}
          </ul>
        </section>
      )}
      {(groups.length > 0 || store) && (
        <div className="flex flex-wrap items-center gap-2">
          {groups.length > 0 && <Button variant="ghost" size="sm" className="gap-2" onClick={send}><Send className="h-4 w-4" aria-hidden="true" />Send list</Button>}
          {store && <Button variant="ghost" size="sm" onClick={() => { update(removeStore(plan, saved.lastStores, store)); setChosen(null); }}>Remove this store</Button>}
          {sent && <p role="status" className="text-sm text-text-muted">{sent}</p>}
        </div>
      )}
      {line && <ItemSheet key={line.id} line={line} stores={stores} onClose={() => setOpened(null)} onSave={(text, to) => { change(line, text, to); setOpened(null); }} onRemove={() => { remove(line); setOpened(null); }} />}
    </div>
  );
}

const box = "min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-base text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand";
const forWhat = (line: ShoppingLine) => line.dishes.length > 1 ? `${line.dishes.length} dishes` : line.dishes[0]?.title;

/** One thing to buy, on one line. The box ticks it. The words open everything else about it. */
function Row({ line, fresh, onToggle, onOpen }: { line: ShoppingLine; fresh: boolean; onToggle: () => void; onOpen: () => void }) {
  const { text, done } = line, parts = readIngredient(text), amount = parts.item ? amountText(parts) : "", dish = done ? undefined : forWhat(line);
  return (
    <li className={cn("flex items-stretch ps-1 transition-colors duration-700 motion-reduce:transition-none [&:not(:last-child)>button]:border-b", fresh && "bg-info/15")}>
      <label className="flex min-h-11 w-11 shrink-0 cursor-pointer items-center justify-center">
        <input type="checkbox" aria-label={text} checked={done} onChange={onToggle} className="peer sr-only" />
        <span aria-hidden="true" className={cn("flex h-[22px] w-[22px] items-center justify-center rounded-md border peer-focus-visible:ring-2 peer-focus-visible:ring-brand", done ? "border-success bg-success text-onSuccess" : "border-line-strong")}>{done && <Check className="h-4 w-4" />}</span>
      </label>
      <button type="button" aria-label={dish ? `${text}, for ${dish}` : text} onClick={onOpen} className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-3 border-line/60 py-1.5 pe-4 text-left leading-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand">
        <span className={cn("min-w-0 break-words text-base leading-5", dish && "max-w-[78%] shrink-0", done ? "text-text-muted line-through" : "text-text")}>
          {amount && <span className={cn("tabular-nums", !done && "text-text-muted")}>{amount} </span>}<span className={cn(!done && "font-semibold")}>{parts.item || text}</span></span>
        {dish && <span className="min-w-0 truncate text-xs text-text-muted">{dish}</span>}
      </button>
    </li>
  );
}

/** Its words, its store, what it is for, and taking it off. Nothing changes until Save, and closing it changes nothing. */
function ItemSheet({ line, stores, onSave, onRemove, onClose }: { line: ShoppingLine; stores: string[]; onSave: (text: string, store: string | undefined) => void; onRemove: () => void; onClose: () => void }) {
  const [text, setText] = useState(line.text);
  const [store, setStore] = useState(line.store && stores.includes(line.store) ? line.store : "");
  const label = "mb-1 text-sm font-semibold text-text";
  return (
    <ResponsiveDialog open onClose={onClose} title={line.text}>
      <form className="space-y-4" onSubmit={e => { e.preventDefault(); if (text.trim()) onSave(text.trim(), store || undefined); }}>
        <div><p className={label} aria-hidden="true">Item and amount</p><input aria-label={`Edit ${line.text}`} maxLength={120} enterKeyHint="done" value={text} onChange={e => setText(e.target.value)} className={cn(box, "w-full")} /></div>
        {stores.length > 0 && <div><p className={label} aria-hidden="true">Where to get it</p>
          <Select aria-label={`Store for ${line.text}`} value={store} onChange={e => setStore(e.target.value)}><option value="">Any store</option>{stores.map(s => <option key={s} value={s}>{s}</option>)}</Select></div>}
        {line.dishes.length > 0 && <div><p className={label}>For</p>
          <ul className="divide-y divide-line/60">
            {line.items.map(i => <li key={i.id}>
              {dishesOf(i).map(d => <Link key={d.id} href={`/cookbook?recipe=${encodeURIComponent(d.id)}`} className="flex min-h-11 items-center gap-2 rounded-lg text-base font-semibold text-brand">
                <ChefHat className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="min-w-0 flex-1 truncate">{d.title}</span>{line.items.length > 1 && <span className="shrink-0 text-sm font-normal text-text-muted">{i.text}</span>}</Link>)}
              {!i.recipe && line.items.length > 1 && <p className="py-2 text-sm text-text-muted">{i.text}, added by hand</p>}
            </li>)}
          </ul></div>}
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" aria-label={`Remove ${line.text}`} onClick={onRemove}>Remove</Button>
          <Button type="submit" className="flex-1" disabled={!text.trim()}>Save</Button>
        </div>
      </form>
    </ResponsiveDialog>
  );
}
