"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { closestCenter, DndContext, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { rectSortingStrategy, SortableContext, useSortable } from "@dnd-kit/sortable";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { NAV_ICONS, useNavTabs, useWaitingPages } from "@/components/layout/use-nav-tabs";
import { cn } from "@/lib/cn";
import { movePage, NAV_PAGES, saveOrder, switchPages, type NavPage } from "@/lib/nav-tabs";

const tile = "relative flex min-h-[72px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl px-1 text-xs font-semibold";

/** The pages that aren't in the menu, and where the menu is rearranged. */
export function MoreSheet({ userId, open, onClose, edit = false }: { userId: string; open: boolean; onClose: () => void; /** Start by rearranging. */ edit?: boolean }) {
  // Closing takes it out, so next time it starts fresh.
  return open ? <Sheet userId={userId} onClose={onClose} edit={edit} /> : null;
}
function Sheet({ userId, onClose, edit }: { userId: string; onClose: () => void; edit: boolean }) {
  const { rest } = useNavTabs(userId), waiting = useWaitingPages(userId), pathname = usePathname();
  const [editing, setEditing] = useState(edit);
  if (editing) return <ResponsiveDialog open onClose={onClose} title="Edit menu" description="Drag a page to move it, or tap two to switch them."><Editor userId={userId} onDone={onClose} /></ResponsiveDialog>;
  return (
    <ResponsiveDialog open onClose={onClose} title="More">
      <nav aria-label="More pages" className="grid grid-cols-4 gap-2">
        {rest.map(page => {
          const active = pathname === NAV_PAGES[page].path || pathname.startsWith(NAV_PAGES[page].path + "/");
          return <Link key={page} href={NAV_PAGES[page].path} onClick={onClose} aria-current={active ? "page" : undefined} className={cn(tile, active ? "bg-brand-soft text-text" : "bg-surfaceMuted text-text")}><Face page={page} waiting={waiting.has(page)} /></Link>;
        })}
      </nav>
      <Button variant="ghost" className="mt-3 w-full" onClick={() => setEditing(true)}><Pencil className="mr-2 h-4 w-4" aria-hidden="true" />Edit menu</Button>
    </ResponsiveDialog>
  );
}

function Face({ page, waiting }: { page: NavPage; waiting?: boolean }) {
  const Icon = NAV_ICONS[page];
  return <><span className="relative"><Icon className="h-6 w-6 text-brand" aria-hidden="true" />{waiting && <WaitingDot />}</span><span className="max-w-full truncate">{NAV_PAGES[page].label}</span>{waiting && <WaitingWords />}</>;
}
export const WaitingDot = () => <span aria-hidden="true" className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-surface bg-destructive" />;
/** The dot, for people who can't see it. It comes after the page's name. */
export const WaitingWords = () => <span className="sr-only">Someone is waiting for your answer</span>;

/** One list: the first four are the menu. So a page is moved, never lost, and a new one needs nothing here. */
function Editor({ userId, onDone }: { userId: string; onDone: () => void }) {
  const { order, tabs, rest, chosen } = useNavTabs(userId);
  const [picked, setPicked] = useState<NavPage | null>(null), [failed, setFailed] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const save = (next: NavPage[] | null) => { setPicked(null); setFailed(!saveOrder(userId, next)); };
  const tap = (page: NavPage) => picked && picked !== page ? save(switchPages(order, picked, page)) : setPicked(picked ? null : page);
  const group = (label: string, pages: NavPage[], className?: string) => (
    <Group label={label} className={className}>{pages.map(page => <Tile key={page} page={page} picked={picked === page} onTap={() => tap(page)} />)}</Group>
  );
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={() => setPicked(null)} onDragEnd={({ active, over }) => { if (over && over.id !== active.id) save(movePage(order, active.id as NavPage, over.id as NavPage)); }}>
      <SortableContext items={order} strategy={rectSortingStrategy}>
        <div className="select-none space-y-4">
          {group("In your menu", tabs, "rounded-2xl bg-surfaceMuted p-2")}
          {group("Under More", rest, "px-2")}
        </div>
      </SortableContext>
      <p role="status" className="min-h-5 pt-3 text-sm text-text-muted">{failed ? "This browser won’t let us save that." : picked ? `Now tap the page ${NAV_PAGES[picked].label} should switch with.` : ""}</p>
      <div className="mt-2 flex gap-2">
        {chosen && <Button variant="secondary" className="flex-1" onClick={() => save(null)}>Reset menu</Button>}
        <Button className="flex-1" onClick={onDone}>Done</Button>
      </div>
    </DndContext>
  );
}
function Group({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return <section aria-label={label}><h3 className="mb-1.5 text-sm font-semibold text-text-muted">{label}</h3><div className={cn("grid grid-cols-4 gap-2", className)}>{children}</div></section>;
}
function Tile({ page, picked, onTap }: { page: NavPage; picked: boolean; onTap: () => void }) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id: page });
  return (
    <button ref={setNodeRef} type="button" aria-pressed={picked} onClick={onTap} {...listeners} style={{ transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined, transition }}
      className={cn(tile, "touch-none border bg-surface text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", picked ? "border-brand ring-2 ring-brand" : "border-line", isDragging && "z-10 shadow-panel")}><Face page={page} /></button>
  );
}
