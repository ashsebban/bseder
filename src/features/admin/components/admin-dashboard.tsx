"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Activity, Inbox, ListChecks, Palette, Quote, RotateCw, ScrollText, Star, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-bar";
import { SegmentedTabs } from "@/components/ui/tabs";
import { QUOTES } from "@/features/quotes/content/quotes";
import { tagOf, type SavedTag } from "@/features/quotes/lib/tags";
import { SettingsLink } from "@/features/settings/components/settings-fields";
import type { Range } from "@/features/usage/lib/summary";
import type { UsageReport } from "@/features/usage/server/report";
import { cn } from "@/lib/cn";
import { openBuilder } from "../lib/builder-open";
import type { SavedReview } from "../lib/review";
import { isIdea, TODOS } from "../content/todos";
import { usePlace } from "../hooks/use-place";
import { AdminChecklist, type SavedTodo } from "./admin-checklist";
import { AdminLog, type LogEntry } from "./admin-log";
import { AdminMessages, type AdminMessage } from "./admin-messages";
import { AdminOverview } from "./admin-overview";
import { AdminPeople, type Person } from "./admin-people";
import { AdminQuotes } from "./admin-quotes";
import { AdminReviews } from "./admin-reviews";
import { AdminUsage, VIEWS, type View } from "./admin-usage";

const PAGES = {
  todo: { title: "To do", icon: ListChecks }, messages: { title: "Messages", icon: Inbox }, quotes: { title: "Quotes", icon: Quote },
  usage: { title: "Usage", icon: Activity }, people: { title: "Accounts", icon: Users }, log: { title: "Log", icon: ScrollText }, reviews: { title: "Reviews", icon: Star },
} as const;
type Page = keyof typeof PAGES;
const GROUPS: { name: string; pages: Page[] }[] = [{ name: "Waiting for you", pages: ["todo", "messages", "quotes"] }, { name: "How it’s going", pages: ["usage", "people", "log", "reviews"] }];
const RANGES = [{ label: "Today", value: "1" }, { label: "7 days", value: "7" }, { label: "30 days", value: "30" }];

interface Props { usage: UsageReport; people: Person[]; log: LogEntry[]; todos: SavedTodo[]; messages: AdminMessage[]; quoteTags: SavedTag[]; reviews: SavedReview[]; commit: string | null }

/** An overview, and a page for each part of it. On a phone one shows at a time, as in Settings; on a computer the list stays beside it. */
export function AdminDashboard({ usage, people, log, todos, messages: loaded, quoteTags, reviews: savedReviews, commit }: Props) {
  const router = useRouter(), [place, setPlace] = usePlace(), asked = place.get("tab");
  const page = asked && Object.hasOwn(PAGES, asked) ? asked as Page : null;
  const view: View = VIEWS.find(v => v.value === place.get("view"))?.value ?? "activity";
  const [deleted, setDeleted] = useState<string[]>([]);
  const [reviews, setReviews] = useState(savedReviews);
  const [range, setRange] = useState("7");
  // A page stays once opened, so what was just ticked or tagged is still there on coming back.
  const [opened, setOpened] = useState<Page[]>([]);
  if (page && !opened.includes(page)) setOpened([...opened, page]);

  const go = (to: Page | null, part?: View) => { setPlace(to ? `tab=${to}${part ? `&view=${part}` : ""}` : ""); window.scrollTo({ top: 0 }); };
  const [refreshing, startRefresh] = useTransition();
  const refresh = useRef(() => {}), read = useRef(0);
  refresh.current = () => startRefresh(() => router.refresh());
  useEffect(() => { read.current = Date.now(); }, [usage.asOf]);
  // The overview counts what was just ticked or read, and Usage is about now.
  const before = useRef(page);
  useEffect(() => {
    if (before.current === page) return;
    before.current = page;
    if (!page || (page === "usage" && Date.now() - read.current > 15_000)) refresh.current();
  }, [page]);
  // Coming back to the app after a while shows today as it is now, not as it was.
  useEffect(() => {
    let left = 0;
    const seen = () => { if (document.hidden) left = Date.now(); else if (left && Date.now() - left > 60_000) refresh.current(); };
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, []);

  const messages = loaded.filter(m => !deleted.includes(m.id));
  const done = new Set(todos.filter(t => t.done).map(t => t.id)), tags = new Map(quoteTags.map(t => [t.quoteId, t]));
  const toDo = TODOS.filter(t => !isIdea(t) && !done.has(t.id)).length + todos.filter(t => t.title && !t.done).length;
  const unread = QUOTES.filter(q => tagOf(q, tags.get(q.id)).status === "unreviewed").length;
  const crashes = log.filter(l => l.type === "error").length;
  const now: Partial<Record<Page, string>> = {
    todo: toDo ? `${toDo} left` : "All done", messages: messages.length ? `${messages.length} waiting` : "None", quotes: unread ? `${unread} to read` : "All read",
    people: `${usage.people.all}`, log: crashes ? `${crashes} ${crashes === 1 ? "crash" : "crashes"}` : undefined, reviews: reviews[0] && `${reviews[0].overall} / 10`,
  };
  const show = (which: Page) => cn(page !== which && "hidden");

  return (
    <>
      <PageHeader className="mb-1 md:mb-3" back={page ? { label: "Back to Admin", onClick: () => go(null) } : undefined} title={page ? PAGES[page].title : "Admin"}>
        {!page && <button type="button" onClick={() => refresh.current()} disabled={refreshing} aria-label="Refresh" className="-mr-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
          <span suppressHydrationWarning>{new Date(usage.asOf).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s/g, "").toLowerCase()}</span>
          <RotateCw className={cn("h-4 w-4 text-brand", refreshing && "animate-spin motion-reduce:animate-none")} aria-hidden="true" />
        </button>}
        {page === "usage" && view !== "storage" && <SegmentedTabs size="sm" className="shrink-0 flex-nowrap p-0.5 [&>button]:px-2.5" value={range} onValueChange={setRange} options={RANGES} />}
      </PageHeader>
      <div className="grid min-w-0 gap-4 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-8">
        <nav aria-label="Admin pages" className={cn("order-2 space-y-4 lg:order-1", page && "hidden lg:block")}>
          {GROUPS.map(group => (
            <section key={group.name} aria-label={group.name}>
              <h2 className="mb-1.5 px-1 text-sm font-semibold text-text-muted">{group.name}</h2>
              <div className="divide-y divide-line/60 rounded-2xl border border-line bg-surface px-4">
                {group.pages.map(p => <SettingsLink key={p} label={PAGES[p].title} icon={PAGES[p].icon} value={now[p]} active={page === p} onClick={() => go(p)} />)}
              </div>
            </section>
          ))}
          <section aria-label="Design">
            <h2 className="mb-1.5 px-1 text-sm font-semibold text-text-muted">Design</h2>
            <div className="rounded-2xl border border-line bg-surface px-4"><SettingsLink label="Theme builder" icon={Palette} onClick={openBuilder} /></div>
          </section>
        </nav>
        <main className="order-1 min-w-0 max-w-3xl lg:order-2">
          {!page && <AdminOverview usage={usage} onOpen={where => {
            if (where === "services") setRange("1"); // the warning is about today
            go(where === "log" ? "log" : "usage", where === "log" ? undefined : where);
          }} />}
          {opened.includes("todo") && <div className={show("todo")}><AdminChecklist saved={todos} /></div>}
          {opened.includes("messages") && <div className={show("messages")}><AdminMessages messages={messages} onDeleted={id => setDeleted(was => [...was, id])} /></div>}
          {opened.includes("quotes") && <div className={show("quotes")}><AdminQuotes saved={quoteTags} /></div>}
          {page === "usage" && <AdminUsage usage={usage} range={Number(range) as Range} view={view} onView={v => setPlace(`tab=usage&view=${v}`, "replace")} />}
          {opened.includes("people") && <div className={show("people")}><AdminPeople people={people} total={usage.people.all} /></div>}
          {opened.includes("log") && <div className={show("log")}><AdminLog log={log} /></div>}
          {opened.includes("reviews") && <div className={show("reviews")}><AdminReviews reviews={reviews} commit={commit} onSaved={review => setReviews(was => [review, ...was])} onDeleted={id => setReviews(was => was.filter(r => r.id !== id))} /></div>}
        </main>
      </div>
    </>
  );
}
