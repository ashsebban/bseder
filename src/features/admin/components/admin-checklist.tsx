"use client";

import Link from "next/link";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";
import { AddBox, TickList } from "@/components/ui/tick-list";
import { addTodo, removeTodo, setTodoDone } from "@/features/admin/actions/checklist-actions";
import { TODO_GROUPS, TODOS, type Todo } from "@/features/admin/content/todos";

/** What is saved: ticks for the built-in to-dos, and the ones an admin wrote. */
export interface SavedTodo { id: string; title: string | null; done: boolean }
interface Row { id: string; title: string; done: boolean; todo?: Todo }
const FAILED = "That wasn’t saved. Check your connection and try again.";

export function AdminChecklist({ saved: initial }: { saved: SavedTodo[] }) {
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState("");
  const isDone = (id: string) => saved.some(s => s.id === id && s.done);
  const builtIn: Row[] = TODOS.map(todo => ({ id: todo.id, title: todo.title, done: isDone(todo.id), todo }));
  const own: Row[] = saved.flatMap(s => s.title ? [{ id: s.id, title: s.title, done: s.done }] : []);
  const rows = [...own, ...builtIn], finished = rows.filter(r => r.done);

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
    items={items.map(r => ({ id: r.id, text: r.title, done: r.done, fixed: !!r.todo, more: r.todo && !r.done && <Why todo={r.todo} /> }))} /></Card>;

  return (
    <div className="max-w-2xl space-y-6">
      <p className="text-base text-text">{rows.length - finished.length} to do, {finished.length} done</p>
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
      {finished.length > 0 && <section aria-label="Done" className="space-y-2"><h2 className="text-lg font-bold text-text">Done</h2>{list(finished)}</section>}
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
