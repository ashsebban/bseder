"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { DndContext, PointerSensor, pointerWithin, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { horizontalListSortingStrategy, SortableContext, useSortable } from "@dnd-kit/sortable";
import { Button } from "@/components/ui/button";
import { NAV_ICONS, useNavTabs, useWaitingPages } from "@/components/layout/use-nav-tabs";
import { cn } from "@/lib/cn";
import { dropTab, NAV_PAGES, placeTab, saveTabs, type NavPage } from "@/lib/nav-tabs";

const HOLD_MS = 500;
const bar = "grid auto-cols-fr grid-flow-col px-2 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))]";
const spot = "flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-semibold";

interface Props { links: { page: NavPage; base: string; href: string; label: string }[]; userId?: string }

/** The bottom menu on a phone. Press and hold it to rearrange it, or to trade a page for one that isn't in it. */
export function MobileNav({ links, userId }: Props) {
  const pathname = usePathname();
  const [editing, setEditing] = useState(false);
  const waiting = useWaitingPages(userId);
  const hold = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null);
  const held = useRef(false);
  const letGo = () => { if (hold.current) clearTimeout(hold.current.timer); hold.current = null; };
  useEffect(() => letGo, []);
  function press(e: PointerEvent) {
    letGo();
    held.current = false;
    if (!userId || e.button !== 0) return;
    hold.current = { x: e.clientX, y: e.clientY, timer: setTimeout(() => { held.current = true; navigator.vibrate?.(10); setEditing(true); }, HOLD_MS) };
  }
  return (
    <>
      <nav aria-label="Mobile navigation" className={cn("beseder-mobile-nav fixed inset-x-0 bottom-0 z-[39] border-t border-line bg-surface shadow-[0_-2px_12px_rgba(20,31,58,0.035)] md:hidden", bar)}
        onPointerDown={press} onPointerUp={letGo} onPointerCancel={letGo} onPointerLeave={letGo}
        onPointerMove={e => { if (hold.current && Math.hypot(e.clientX - hold.current.x, e.clientY - hold.current.y) > 10) letGo(); }}
        onContextMenu={e => e.preventDefault()} onDragStart={e => e.preventDefault()}
        onClickCapture={e => { if (held.current) { held.current = false; e.preventDefault(); e.stopPropagation(); } }}>
        {links.map(({ page, href, base, label }) => {
          const active = pathname === base || pathname.startsWith(base + "/"), Icon = NAV_ICONS[page];
          return <Link key={base} href={href} aria-current={active ? "page" : undefined} className={cn(spot, "transition-colors", active ? "bg-brand-soft text-brand theme-active" : "text-text-muted")}>
            <span className="relative"><Icon className="h-5 w-5" aria-hidden="true" />{waiting.has(page) && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-surface bg-destructive"><span className="sr-only">Someone is waiting for your answer</span></span>}</span>
            <span>{label}</span>
          </Link>;
        })}
      </nav>
      {editing && userId && <MenuEditor userId={userId} onDone={() => setEditing(false)} />}
    </>
  );
}

/** Opens over the menu, with each page in the same place, so what you move is what you get. */
function MenuEditor({ userId, onDone }: { userId: string; onDone: () => void }) {
  const { tabs, rest, chosen } = useNavTabs(userId);
  const [picked, setPicked] = useState<NavPage | null>(null);
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  /** Letting go of the press that opened this isn't a tap on what is under the finger. */
  const touched = useRef(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  const save = (next: NavPage[]) => { setPicked(null); setFailed(!saveTabs(userId, next)); };
  const drop = (page: NavPage, on: NavPage) => { if (page !== on) save(dropTab(tabs, page, on)); };
  function tap(page: NavPage) {
    if (!picked) return setPicked(page);
    if (picked === page || (rest.includes(picked) && rest.includes(page))) return setPicked(picked === page ? null : page);
    const [inside, other] = tabs.includes(page) ? [page, picked] : [picked, page];
    save(placeTab(tabs, tabs.indexOf(inside), other));
  }
  return (
    <dialog ref={ref} aria-label="Edit menu" onPointerDownCapture={() => { touched.current = true; }}
      onClickCapture={e => { if (!touched.current && e.detail > 0) { e.preventDefault(); e.stopPropagation(); } }} onCancel={e => { e.preventDefault(); onDone(); }} onClick={e => { if (e.target === e.currentTarget) onDone(); }}
      className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none select-none overflow-hidden rounded-t-2xl border-0 bg-surface p-0 text-text shadow-panel backdrop:bg-shade/35 md:hidden">
      <div className="flex items-center justify-between gap-2 px-4 pt-3">
        <h2 className="text-lg font-semibold">Edit menu</h2>
        <div className="flex gap-1">
          {chosen && <Button variant="ghost" size="sm" onClick={() => { setPicked(null); setFailed(!saveTabs(userId, null)); }}>Reset</Button>}
          <Button size="sm" onClick={onDone}>Done</Button>
        </div>
      </div>
      <p role="status" className="px-4 pt-1 text-sm text-text-muted">{failed ? "This browser won’t let us save that." : picked ? `Now tap where ${NAV_PAGES[picked].label} should go.` : "Drag a page to move it, or tap two to switch them."}</p>
      <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragStart={() => setPicked(null)} onDragEnd={({ active, over }) => { if (over) drop(active.id as NavPage, over.id as NavPage); }}>
        <div className="flex items-center gap-3 px-4 py-4 max-[379px]:flex-wrap max-[379px]:gap-2">
          <p className="text-sm font-semibold text-text-muted max-[379px]:basis-full">Not in the menu</p>
          {rest.map(page => <OutsidePage key={page} page={page} picked={picked === page} onTap={() => tap(page)} />)}
        </div>
        <SortableContext items={tabs} strategy={horizontalListSortingStrategy}>
          <div className={cn("gap-1 border-t border-line bg-surfaceMuted", bar)}>{tabs.map(page => <InsidePage key={page} page={page} picked={picked === page} onTap={() => tap(page)} />)}</div>
        </SortableContext>
      </DndContext>
    </dialog>
  );
}

interface PageProps { page: NavPage; picked: boolean; onTap: () => void }
const face = (picked: boolean, moving: boolean) => cn(spot, "touch-none border border-dashed bg-surface", picked ? "border-brand text-brand ring-2 ring-brand" : "border-line text-text", moving && "relative z-10 shadow-panel");
const at = (t: { x: number; y: number } | null) => t ? { transform: `translate3d(${t.x}px, ${t.y}px, 0)` } : undefined;
function Face({ page }: { page: NavPage }) {
  const Icon = NAV_ICONS[page];
  return <><Icon className="h-5 w-5 text-brand" aria-hidden="true" /><span className="max-w-full truncate">{NAV_PAGES[page].label}</span></>;
}
function InsidePage({ page, picked, onTap }: PageProps) {
  const { setNodeRef, listeners, transform, transition, isDragging, isOver, active } = useSortable({ id: page });
  const trade = isOver && active?.id !== page;
  return <button ref={setNodeRef} type="button" aria-pressed={picked} onClick={onTap} {...listeners} style={{ ...at(transform), transition }} className={cn(face(picked, isDragging), trade && "border-brand")}><Face page={page} /></button>;
}
function OutsidePage({ page, picked, onTap }: PageProps) {
  const drag = useDraggable({ id: page }), drop = useDroppable({ id: page });
  return <button ref={node => { drag.setNodeRef(node); drop.setNodeRef(node); }} type="button" aria-pressed={picked} onClick={onTap} {...drag.listeners} style={at(drag.transform)} className={cn(face(picked, drag.isDragging), "w-20", drop.isOver && !drag.isDragging && "border-brand")}><Face page={page} /></button>;
}
