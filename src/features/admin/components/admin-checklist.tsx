"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, ExternalLink, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { addTodo, removeTodo, setTodoDone } from "@/features/admin/actions/checklist-actions";
import { TODO_GROUPS, TODOS, type Todo } from "@/features/admin/content/todos";

/** What is saved: ticks for the built-in to-dos, and the ones an admin wrote. */
export interface SavedTodo { id: string; title: string | null; done: boolean }
interface Row { id: string; title: string; done: boolean; todo?: Todo }
const FAILED = "That wasn’t saved. Check your connection and try again.";

export function AdminChecklist({ saved: initial }: { saved: SavedTodo[] }) {
  const [saved, setSaved] = useState(initial);
  const [text, setText] = useState("");
  const [adding, setAdding] = useState(false);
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
  async function add() {
    const title = text.trim();
    if (!title || adding) return;
    setAdding(true); setError("");
    const result = await addTodo(title).catch(() => ({ error: FAILED, id: undefined }));
    if (result.id) { const id = result.id; setSaved(was => [...was, { id, title, done: false }]); setText(""); } else setError(result.error ?? FAILED);
    setAdding(false);
  }
  const list = (items: Row[]) => <ul className="divide-y divide-line/60 rounded-2xl border border-line bg-white px-4">{items.map(r => <TodoRow key={r.id} row={r} onToggle={() => toggle(r)} onRemove={r.todo ? undefined : () => remove(r)} />)}</ul>;

  return (
    <div className="max-w-2xl space-y-6">
      <p className="text-base text-text">{rows.length - finished.length} to do, {finished.length} done</p>
      <section aria-labelledby="own-todos" className="space-y-2">
        <h2 id="own-todos" className="text-lg font-bold text-text">Your own</h2>
        {own.some(r => !r.done) && list(own.filter(r => !r.done))}
        <form className="flex gap-2" onSubmit={e => { e.preventDefault(); void add(); }}>
          <input aria-label="Add a to-do" placeholder="Add a to-do" maxLength={300} value={text} onChange={e => setText(e.target.value)}
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-3 text-base text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand/20" />
          <Button type="submit" variant="secondary" size="sm" disabled={!text.trim() || adding}>Add</Button>
        </form>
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

function TodoRow({ row, onToggle, onRemove }: { row: Row; onToggle: () => void; onRemove?: () => void }) {
  const { todo, done } = row;
  const action = "inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand";
  return (
    <li className="py-2">
      <div className="flex items-start">
        <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-start gap-3 py-2 text-base">
          <input type="checkbox" checked={done} onChange={onToggle} className="peer sr-only" />
          <span aria-hidden="true" className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-md border peer-focus-visible:ring-2 peer-focus-visible:ring-brand/40", done ? "border-brand bg-brand text-white" : "border-line")}>{done && <Check className="h-4 w-4" />}</span>
          <span className={cn("min-w-0 break-words font-semibold leading-snug", done ? "text-text-muted line-through" : "text-text")}>{row.title}</span>
        </label>
        {onRemove && <button type="button" aria-label={`Remove ${row.title}`} onClick={onRemove} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text-muted hover:text-text"><X className="h-4 w-4" aria-hidden="true" /></button>}
      </div>
      {todo && !done && (
        <div className="ps-9">
          <p className="text-sm leading-relaxed text-text-muted">{todo.why}</p>
          {todo.url && (todo.url.startsWith("/")
            ? <Link href={todo.url} className={action}>{todo.urlLabel}</Link>
            : <a href={todo.url} target="_blank" rel="noreferrer" className={action}>{todo.urlLabel}<ExternalLink className="h-4 w-4" aria-hidden="true" /></a>)}
        </div>
      )}
    </li>
  );
}
