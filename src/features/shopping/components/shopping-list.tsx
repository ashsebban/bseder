"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { ChefHat, ChevronDown, Plus, Send, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AddBox, TickList } from "@/components/ui/tick-list";
import { useUndo } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { addStore, buyAgain, byStore, clearCart, putBack, removeStore, shoppingText, storesFor, type ShabbosPlan, type ShoppingItem } from "@/features/shabbos/lib/plan";
import { combine, dishesOf, rewrite, type ShoppingLine } from "../lib/combine";

interface Props { plan: ShabbosPlan; saved: { lastStores: string[]; fresh: ReadonlySet<string> }; update: (next: ShabbosPlan) => void }

export function ShoppingList({ plan, saved, update }: Props) {
  const stores = storesFor(plan, saved.lastStores);
  const [chosen, setChosen] = useState<string | null>(null);
  const [naming, setNaming] = useState(false);
  const [sent, setSent] = useState("");
  const store = chosen && stores.includes(chosen) ? chosen : null;
  const set = (shopping: ShoppingItem[]) => update({ ...plan, shopping });
  const offerUndo = useUndo(), latest = useRef({ plan, update });
  latest.current = { plan, update };
  const lineOf = (id: string) => combine(plan.shopping).find(l => l.id === id);
  const change = (line: ShoppingLine | undefined, next: Partial<ShoppingItem>) => { if (line) set(plan.shopping.map(i => line.items.includes(i) ? { ...i, ...next } : i)); };
  function remove(id: string) {
    const line = lineOf(id);
    if (!line) return;
    const removed = line.items.map(item => ({ item, at: plan.shopping.indexOf(item) }));
    set(plan.shopping.filter(i => !line.items.includes(i)));
    offerUndo(line.text, () => { const { plan: now, update: save } = latest.current; save({ ...now, shopping: removed.reduce((list, r) => putBack(list, r.item, r.at), now.shopping) }); });
  }
  const shown = store ? plan.shopping.filter(i => i.store === store) : plan.shopping;
  const groups = byStore(shown, stores);
  const done = shown.filter(i => i.done), inCart = combine(done).length;
  const again = buyAgain(plan, store);
  const left = (name?: string) => combine(plan.shopping.filter(i => !i.done && (!name || i.store === name))).length;

  const list = (items: ShoppingItem[]) => (
    <TickList onToggle={id => { const line = lineOf(id); change(line, { done: !line?.done }); }} onRename={(id, text) => { const line = lineOf(id); if (line) set(rewrite(plan.shopping, line, text)); }} onRemove={remove}
      items={combine(items).map(line => ({ ...line, fresh: line.items.some(i => saved.fresh.has(i.id)), more: !line.done && line.dishes.length > 0 && <Dishes line={line} />,
        action: !line.done && stores.length > 0 && <StorePicker item={line} stores={stores} onPick={store => change(line, { store })} /> }))} />
  );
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
    <Card aria-label="Shopping list" className="overflow-hidden">
      <div role="group" aria-label="Store" className="flex flex-wrap gap-2 border-b border-line p-3">
        <Chip on={!store} onClick={() => setChosen(null)}>All{left() > 0 && ` ${left()}`}</Chip>
        {stores.map(s => <Chip key={s} on={store === s} onClick={() => setChosen(s)}>{s}{left(s) > 0 && ` ${left(s)}`}</Chip>)}
        {stores.length < 20 && <Chip dashed onClick={() => setNaming(true)}><Plus className="h-4 w-4" aria-hidden="true" />Store</Chip>}
      </div>
      <div className="px-4 pb-4 pt-2">
        {naming ? (
          <form onSubmit={nameStore} className="mt-2 flex gap-2">
            <input name="store" autoFocus maxLength={40} enterKeyHint="done" aria-label="Store name" placeholder="Store name" onKeyDown={e => { if (e.key === "Escape") setNaming(false); }}
              className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-base text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand" />
            <Button type="submit" size="sm">Save store</Button>
          </form>
        ) : <AddBox key={store ?? ""} label="Add to the shopping list" placeholder={store ? `Add for ${store}` : "Add an item"} full={plan.shopping.length >= 150}
              onAdd={text => set([...plan.shopping, { id: crypto.randomUUID(), text, done: false, ...(store ? { store } : {}) }])} />}
        {groups.map(g => (
          <section key={g.store ?? ""} aria-label={g.store ?? "Any store"} className="mt-3">
            {!store && (groups.length > 1 || g.store) && <h3 className="text-sm font-semibold text-text-muted">{g.store ?? "Any store"}</h3>}
            {list(g.items)}
          </section>
        ))}
        {again.length > 0 && (
          <section aria-label="Buy again" className="mt-4">
            <h3 className="text-sm font-semibold text-text-muted">Buy again</h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {again.map(b => (
                <li key={b.text} className="max-w-full"><button type="button" aria-label={`Add ${b.text}`} onClick={() => set([...plan.shopping, { id: crypto.randomUUID(), done: false, ...b }])}
                  className="inline-flex min-h-11 max-w-full items-center gap-1 rounded-full border border-dashed border-line px-3 text-sm font-semibold text-text-muted hover:border-brand/40 hover:text-brand">
                  <Plus className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="truncate">{b.text}</span></button></li>
              ))}
            </ul>
          </section>
        )}
        {!shown.length && <p className="pt-4 text-sm text-text-muted">{store ? `Nothing to get at ${store} yet.` : "Nothing on the list yet."}</p>}
        {done.length > 0 && (
          <section aria-label="In the cart" className="mt-3 border-t border-line pt-2">
            <div className="flex items-center justify-between"><h3 className="text-sm font-semibold text-text-muted">In the cart ({inCart})</h3>
              <Button variant="ghost" size="sm" onClick={() => update(clearCart(plan, done))}>Clear</Button></div>
            {list(done)}
          </section>
        )}
        {(groups.length > 0 || store) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
            {groups.length > 0 && <Button variant="secondary" size="sm" className="gap-2" onClick={send}><Send className="h-4 w-4" aria-hidden="true" />Send list</Button>}
            {store && <Button variant="ghost" size="sm" onClick={() => { update(removeStore(plan, saved.lastStores, store)); setChosen(null); }}>Remove this store</Button>}
            {sent && <p role="status" className="text-sm text-text-muted">{sent}</p>}
          </div>
        )}
      </div>
    </Card>
  );
}

function Chip({ on, dashed, onClick, children }: { on?: boolean; dashed?: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={dashed ? undefined : !!on} onClick={onClick} className={cn("inline-flex min-h-11 max-w-[14rem] shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-4 text-sm font-semibold",
    on ? "border-transparent bg-brand text-onBrand" : dashed ? "border-dashed border-line text-text-muted hover:border-brand/40 hover:text-brand" : "border-line text-text")}><span className="contents">{children}</span></button>;
}

/** What a line is for. One dish is a link to its recipe. More are a chef's hat each, and open to show how much each one needs. */
function Dishes({ line }: { line: ShoppingLine }) {
  const row = "min-h-11 max-w-full items-center gap-1.5 text-sm font-semibold text-brand";
  const link = (dish: { id: string; title: string }) => <Link href={`/cookbook?recipe=${encodeURIComponent(dish.id)}`} className={cn("-my-1 inline-flex", row)}><ChefHat className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="truncate"><span className="sr-only">For </span>{dish.title}</span></Link>;
  if (line.dishes.length === 1) return <div className="-mt-2">{link(line.dishes[0]!)}</div>;
  return (
    <details className="group -mt-2">
      <summary className={cn("inline-flex cursor-pointer list-none rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand [&::-webkit-details-marker]:hidden", row)}>
        <span aria-hidden="true" className="flex">{line.dishes.slice(0, 4).map(d => <ChefHat key={d.id} className="h-4 w-4" />)}</span>
        {line.dishes.length} dishes<ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
      </summary>
      <ul className="space-y-1 pb-1">
        {line.items.map(i => (
          <li key={i.id} className="text-sm text-text-muted">
            {line.items.length > 1 && <span className="block break-words">{i.text}{!i.recipe && ", added by hand"}</span>}
            {dishesOf(i).map(d => <div key={d.id}>{link(d)}</div>)}
          </li>
        ))}
      </ul>
    </details>
  );
}

/** The phone's own picker, behind a small icon. */
function StorePicker({ item, stores, onPick }: { item: Pick<ShoppingItem, "text" | "store">; stores: string[]; onPick: (store?: string) => void }) {
  return (
    <span className="relative flex h-12 w-11 shrink-0 items-center justify-center rounded-lg text-text-muted focus-within:ring-2 focus-within:ring-brand">
      <Store className="h-4 w-4" aria-hidden="true" />
      <select aria-label={`Store for ${item.text}`} value={item.store && stores.includes(item.store) ? item.store : ""} onChange={e => onPick(e.target.value || undefined)} className="absolute inset-0 h-full w-full cursor-pointer appearance-none text-base opacity-0">
        <option value="">Any store</option>
        {stores.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    </span>
  );
}
