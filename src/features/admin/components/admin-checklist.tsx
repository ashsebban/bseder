"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { AddBox, TickList } from "@/components/ui/tick-list";
import { addTodo, removeTodo, setTodoDone } from "@/features/admin/actions/checklist-actions";
import { cn } from "@/lib/cn";
import { isIdea, TODO_GROUPS, TODOS, type Todo } from "@/features/admin/content/todos";

/** What is saved: ticks for the built-in to-dos, and the ones an admin wrote. */
export interface SavedTodo { id: string; title: string | null; done: boolean }
interface Row { id: string; title: string; done: boolean; todo?: Todo }
const FAILED = "That wasn’t saved. Check your connection and try again.";

export function AdminChecklist({ saved: initial }: { saved: SavedTodo[] }) {
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string[]>([]);
  const [showDone, setShowDone] = useState(false);
  const isDone = (id: string) => saved.some(s => s.id === id && s.done);
  const builtIn: Row[] = TODOS.map(todo => ({ id: todo.id, title: todo.title, done: isDone(todo.id), todo }));
  const own: Row[] = saved.flatMap(s => s.title ? [{ id: s.id, title: s.title, done: s.done }] : []);
  const rows = [...own, ...builtIn], finished = rows.filter(r => r.done), work = rows.filter(r => !r.todo || !isIdea(r.todo)), workDone = work.filter(r => r.done).length;

  async function change(next: (was: SavedTodo[]) => SavedTodo[], save: () => Promise<{ error?: string }>) {
    const before = saved;
    setSaved(next); setError("");
    const result = await save().catch(() => ({ error: FAILED }));
    if (result.error) { setSaved(before); setError(result.error); }
  }
  const toggle = (row: Row) => void change(
    was => was.some(s => s.id === row.id) ? was.map(s => s.id === row.id ? { ...s, done: !row.done } : s) : [...was, { id: row.id, title: null, done: !row.done }],
    () => setTodoDone(row.id, !row.done));
  const remove = (row: Row) => void change(was => was.filter(s => s.id !== row.id), () => removeTodo(row.id));
  async function add(title: string) {
    setError("");
    const result = await addTodo(title).catch(() => ({ error: FAILED, id: undefined }));
    const id = result.id;
    if (id) setSaved(was => [...was, { id, title, done: false }]); else setError(result.error ?? FAILED);
    return !!id;
  }
  const list = (items: Row[]) => <Card className="px-4"><TickList onToggle={id => toggle(rows.find(r => r.id === id)!)} onRemove={id => remove(rows.find(r => r.id === id)!)}
    items={items.map(r => ({ id: r.id, text: r.title, done: r.done, fixed: !!r.todo, ...(r.todo && !r.done && {
      more: open.includes(r.id) && <Why todo={r.todo} />,
      action: <button type="button" aria-label={`About: ${r.title}`} aria-expanded={open.includes(r.id)} onClick={() => setOpen(was => was.includes(r.id) ? was.filter(id => id !== r.id) : [...was, r.id])}
        className="-mr-3 flex h-12 w-11 shrink-0 items-center justify-center rounded-lg text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><ChevronDown className={cn("h-4 w-4 transition-transform", open.includes(r.id) && "rotate-180")} aria-hidden="true" /></button>,
    }) }))} /></Card>;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <p className="text-sm text-text-muted"><span className="font-semibold text-text">{workDone} of {work.length}</span> done</p>
        <ProgressBar className="mt-2 h-2" percent={workDone / work.length * 100} />
      </div>
      <section aria-labelledby="own-todos" className="space-y-2">
        <h2 id="own-todos" className="text-lg font-bold text-text">Your own</h2>
        {own.some(r => !r.done) && list(own.filter(r => !r.done))}
        <AddBox label="Add a to-do" placeholder="Add a to-do" maxLength={300} onAdd={add} />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </section>
      {TODO_GROUPS.map(group => {
        const items = builtIn.filter(r => r.todo?.group === group && !r.done);
        return items.length > 0 && <section key={group} aria-label={group} className="space-y-2"><h2 className="text-lg font-bold text-text">{group}</h2>{list(items)}</section>;
      })}
      {finished.length > 0 && <section aria-label="Done" className="space-y-2">
        <button type="button" aria-expanded={showDone} onClick={() => setShowDone(was => !was)} className="flex min-h-11 items-center gap-2 rounded-lg text-lg font-bold text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">Done ({finished.length})<ChevronDown className={cn("h-5 w-5 text-text-muted transition-transform", showDone && "rotate-180")} aria-hidden="true" /></button>
        {showDone && list(finished)}
      </section>}
    </div>
  );
}

function Why({ todo }: { todo: Todo }) {
  const action = "inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand";
  return (
    <>
      <p className="text-sm leading-relaxed text-text-muted">{todo.why}</p>
      {todo.url && (todo.url.startsWith("/") ? <Link href={todo.url} className={action}>{todo.urlLabel}</Link>
        : <a href={todo.url} target="_blank" rel="noreferrer" className={action}>{todo.urlLabel}<ExternalLink className="h-4 w-4" aria-hidden="true" /></a>)}
    </>
  );
}
