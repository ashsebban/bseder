import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { usageDay } from "../lib/days";
import { isPrivate } from "../lib/names";
import { tidyUp } from "./daily";

// Totals gather here and are saved together a few seconds later, so counting never slows a request
// and a quiet app doesn't write at all. Restarting loses at most those seconds.
const SAVE_AFTER_MS = 10_000;

interface Total { day: string; kind: string; name: string; calls: number; failed: number; ms: number; bytes: number }
interface Store { waiting: Map<string, Total>; timer: NodeJS.Timeout | null; saving: Promise<void>; tidied: string; logged: Map<string, number> }
// Next.js can load this file more than once in the same server. They all have to share one list.
const shared = globalThis as unknown as { besederUsage?: Store };
const store = shared.besederUsage ??= { waiting: new Map(), timer: null, saving: Promise.resolve(), tidied: "", logged: new Map() };

function add(total: Total) {
  const key = `${total.day} ${total.kind} ${total.name}`, sum = store.waiting.get(key);
  if (!sum) { store.waiting.set(key, { ...total }); return; }
  sum.calls += total.calls; sum.failed += total.failed; sum.ms += total.ms; sum.bytes += total.bytes;
}
function saveSoon() {
  store.timer ??= setTimeout(() => void saveCounts(), SAVE_AFTER_MS);
  store.timer.unref();
}

export function count(kind: "call" | "service" | "people", name: string, more: { failed?: boolean; ms?: number; bytes?: number } = {}) {
  if (isPrivate(name)) return;
  add({ day: usageDay(new Date()), kind, name: name.slice(0, 60), calls: 1, failed: more.failed ? 1 : 0, ms: Math.round(more.ms ?? 0), bytes: more.bytes ?? 0 });
  saveSoon();
}

async function save() {
  if (store.timer) clearTimeout(store.timer);
  store.timer = null;
  const totals = [...store.waiting.values()];
  if (totals.length) {
    store.waiting.clear();
    const rows = totals.map(t => Prisma.sql`(${t.day}, ${t.kind}, ${t.name}, ${t.calls}, ${t.failed}, ${t.ms}, ${t.bytes})`);
    try {
      await db.$executeRaw`INSERT INTO usage_counts (day, kind, name, calls, failed, totalMs, bytes) VALUES ${Prisma.join(rows)} AS more
        ON DUPLICATE KEY UPDATE calls = usage_counts.calls + more.calls, failed = usage_counts.failed + more.failed,
          totalMs = usage_counts.totalMs + more.totalMs, bytes = usage_counts.bytes + more.bytes`;
    } catch (error) {
      totals.forEach(add); // try again with the next ones
      console.warn("[usage] counts weren't saved", error instanceof Error ? error.name : "");
      return;
    }
  }
  const today = usageDay(new Date());
  if (store.tidied !== today) {
    store.tidied = today;
    await tidyUp(today).catch(error => console.warn("[usage] daily tidying failed", error instanceof Error ? error.name : ""));
  }
}
/** Saves what is waiting. Never throws. One at a time. */
export const saveCounts = () => store.saving = store.saving.then(save);

const ERROR_AGAIN_MS = 3_600_000;
/**
 * Puts a crash in the admin log, once an hour for each kind. Only where it happened and what sort it was:
 * the message itself can hold someone's words, so that stays in Railway's log.
 */
export async function logCrash(where: string, error: unknown) {
  if (isPrivate(where)) return;
  const code = error instanceof Prisma.PrismaClientKnownRequestError ? ` ${error.code}` : "";
  const details = `${where}: ${error instanceof Error ? error.name : "Error"}${code}`.slice(0, 300), now = Date.now();
  if (now - (store.logged.get(details) ?? 0) < ERROR_AGAIN_MS) return;
  if (store.logged.size > 200) store.logged.clear();
  store.logged.set(details, now);
  await db.adminEvent.create({ data: { type: "error", details } }).catch(() => undefined);
}

type Handler = (request: Request) => Promise<Response> | Response;
/** Counts a route's calls, how long they take, how big the answers are, and how many fail. */
export function counted<H extends (request: never) => Promise<Response> | Response>(label: string, handler: H): H {
  if (isPrivate(label)) return handler;
  return (async (request: Request) => {
    const started = performance.now();
    try {
      const response = await (handler as unknown as Handler)(request);
      const ms = performance.now() - started, failed = response.status >= 500;
      // Read from a copy, after the answer is on its way.
      const size = response.body ? response.clone().arrayBuffer().then(b => b.byteLength, () => 0) : Promise.resolve(0);
      void size.then(bytes => count("call", label, { failed, ms, bytes }));
      return response;
    } catch (error) {
      count("call", label, { failed: true, ms: performance.now() - started });
      throw error;
    }
  }) as unknown as H;
}
