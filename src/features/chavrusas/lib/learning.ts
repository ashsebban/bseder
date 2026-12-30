import { z } from "zod";
import { addDaysIso, daysBetween, weekday, type When, type Slot } from "./when";

/** The masechtos and where each ends. The first page is always 2a. */
export const MASECHTOS: Record<string, string> = {
  Berachos: "64a", Shabbos: "157b", Eruvin: "105a", Pesachim: "121b", Yoma: "88a", Sukkah: "56b", Beitzah: "40b", "Rosh Hashanah": "35a", Taanis: "31a",
  Megillah: "32a", "Moed Katan": "29a", Chagigah: "27a", Yevamos: "122b", Kesubos: "112b", Nedarim: "91b", Nazir: "66b", Sotah: "49b", Gittin: "90b", Kiddushin: "82b",
  "Bava Kamma": "119b", "Bava Metzia": "119a", "Bava Basra": "176b", Sanhedrin: "113b", Makkos: "24b", Shevuos: "49b", "Avodah Zarah": "76b", Horayos: "14a",
  Zevachim: "120b", Menachos: "110a", Chullin: "142a", Bechoros: "61a", Arachin: "34a", Temurah: "34a", Kerisus: "28b", Meilah: "22a", Niddah: "73a",
};
/** How learning is counted, as one and as many. */
export const UNITS = { amud: ["amud", "amudim"], daf: ["daf", "dapim"], perek: ["perek", "perakim"], mishna: ["mishna", "mishnayos"], siman: ["siman", "simanim"], page: ["page", "pages"], chapter: ["chapter", "chapters"], shiur: ["shiur", "shiurim"], session: ["session", "sessions"] } as const;
export type Unit = keyof typeof UNITS;
/** Learning together with nothing to finish: only how often and how long is kept. Each time counts as one. */
export const TOGETHER = "session" satisfies Unit;
/** What someone finishing something can count in. */
export const AMOUNTS = (Object.keys(UNITS) as Unit[]).filter(u => u !== TOGETHER);
/** "Learning with Dovid", or "Makkos with Dovid". */
export const NO_SUBJECT = "Learning";
export const amountText = (n: number, unit: string) => `${n} ${(UNITS[unit as Unit] ?? [unit, unit])[n === 1 ? 0 : 1]}`;

export function masechtaTotal(name: string, unit: string): number | null {
  const end = Object.hasOwn(MASECHTOS, name) ? MASECHTOS[name] : undefined;
  if (!end || (unit !== "daf" && unit !== "amud")) return null;
  const daf = Number.parseInt(end, 10);
  return unit === "daf" ? daf - 1 : (daf - 2) * 2 + (end.endsWith("b") ? 2 : 1);
}
/** The page they are up to, for a masechta. */
export function upTo(subject: string, unit: string, learned: number): string | null {
  const total = masechtaTotal(subject, unit);
  if (total === null) return unit === TOGETHER ? null : `${UNITS[unit as Unit]?.[0] ?? unit} ${learned + 1}`;
  if (learned >= total) return null;
  return unit === "daf" ? `daf ${learned + 2}` : `${Math.floor(learned / 2) + 2}${learned % 2 ? "b" : "a"}`;
}

/** What was covered, by its place: "10a to 11b", "perek 3" or "perakim 3 to 5". `from` is how much was covered before it. */
export function spanText(subject: string, unit: Unit, from: number, amount: number): string {
  const first = bookmark(subject, unit, from), last = bookmark(subject, unit, from + amount - 1);
  const talmud = masechtaTotal(subject, unit) !== null, what = talmud && unit === "amud" ? "" : (talmud ? "daf" : UNITS[unit][amount === 1 ? 0 : 1]) + " ";
  return what + (amount === 1 ? first : `${first} to ${last}`);
}
/** Where each time they moved ahead began, by session. The order is by day, however they were entered. */
export function startedAt(c: Pick<Chavrusa, "already" | "sessions">): Map<string, number> {
  const all = new Map<string, number>();
  let covered = c.already;
  for (const s of c.sessions.filter(s => s.status === "done" && s.amount).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))) { all.set(s.id, covered); covered += s.amount!; }
  return all;
}

/** A bookmark names the next unit, while storage counts units already covered. */
export function bookmark(subject: string, unit: Unit, covered: number) {
  if (masechtaTotal(subject, unit) === null) return String(covered + 1);
  return unit === "daf" ? String(covered + 2) : `${Math.floor(covered / 2) + 2}${covered % 2 ? "b" : "a"}`;
}

export function beforeBookmark(subject: string, unit: Unit, text: string): number | null {
  const match = /^(\d{1,5})([ab]?)$/i.exec(text.trim());
  if (!match) return null;
  const number = Number(match[1]);
  const talmud = masechtaTotal(subject, unit) !== null;
  if (talmud && unit === "amud") return number < 2 ? null : (number - 2) * 2 + Number(match[2]?.toLowerCase() === "b");
  const first = talmud ? 2 : 1;
  return match[2] || number < first ? null : number - first;
}

/** Number of whole units to cover per meeting to finish by the end of a date. */
export function paceBy(slots: Slot[], now: When, end: string, remaining: number) {
  const span = daysBetween(now.date, end);
  if (!Number.isFinite(span) || span < 0 || remaining <= 0) return null;
  let meetings = 0;
  for (const slot of slots) {
    let first = (slot.day - weekday(now.date) + 7) % 7;
    if (!first && slot.time < now.time) first = 7;
    if (first <= span) meetings += 1 + Math.floor((span - first) / 7);
  }
  return meetings ? Math.ceil(remaining / meetings) : null;
}

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const daySchema = z.string().regex(/^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/).refine(d => { const at = new Date(d + "T00:00:00Z"); return !Number.isNaN(at.getTime()) && at.toISOString().slice(0, 10) === d; });
export const whenSchema = z.object({ date: daySchema, time });
// Zero means no pace. The goal counts meetings and only explicit amounts advance the bookmark.
const each = z.number().int().min(0).max(500);
/** What was covered one time. 0 is learning without moving ahead, such as chazarah. */
export const amountSchema = z.number().int().min(0).max(500);
/** What someone fills in. */
export const detailsSchema = z.object({
  partnerName: z.string().trim().min(1).max(60),
  subject: z.string().trim().min(1).max(80),
  unit: z.enum(Object.keys(UNITS) as [Unit, ...Unit[]]),
  perSession: each,
  total: z.number().int().min(1).max(20_000).nullable(),
  already: z.number().int().min(0).max(20_000),
  slots: z.array(z.object({ day: z.number().int().min(0).max(6), time })).min(1).max(7).refine(all => new Set(all.map(s => s.day)).size === all.length),
  minutes: z.number().int().min(5).max(600),
}).refine(d => d.total === null || d.already < d.total).refine(d => d.unit !== TOGETHER || (d.perSession === 1 && d.total === null && d.already === 0));
export type Details = z.infer<typeof detailsSchema>;

export interface Session { id: string; extra?: boolean; date: string; time: string; minutes: number; status: "planned" | "done" | "skipped"; amount: number | null; /** The other person's clock, when it differs. */ theirs: string | null; ask: { date: string; time: string; mine: boolean } | null }
export interface Chavrusa extends Omit<Details, "slots"> {
  id: string; /** What you call them: the name on their card in People, if they have one. */ name: string; /** The name others know them by, for anything you send. */ fullName: string; hasCard: boolean; avatar: string | null; joined: boolean; slots: Slot[]; startsOn: string;
  status: "active" | "finished"; finishedOn: string | null; siyum: { date: string; time: string } | null; inviteUntil: string | null; sessions: Session[];
}

export function progress(c: Pick<Chavrusa, "already" | "total" | "perSession" | "slots" | "sessions" | "startsOn">, today: string) {
  const done = c.sessions.filter(s => s.status === "done");
  const together = done.reduce((sum, s) => sum + (s.amount ?? 0), 0);
  const learned = c.already + together;
  const left = c.total === null ? null : Math.max(0, c.total - learned);
  // How fast it really goes, once there is a month to go by. Until then, how fast it's planned to.
  const month = done.filter(s => s.date > addDaysIso(today, -28) && s.date <= today);
  const isKnown = c.perSession > 0 && daysBetween(c.startsOn, today) >= 28 && month.length > 0;
  const perWeek = isKnown ? month.reduce((sum, s) => sum + (s.amount ?? 0), 0) / 4 : c.perSession * c.slots.length;
  const finishesOn = left && perWeek > 0 && left / perWeek < 520 ? addDaysIso(today, Math.ceil(left / perWeek * 7)) : null;
  const scheduled = c.sessions.filter(s => !s.extra && s.date < today && !s.ask).length;
  const behind = Math.max(0, scheduled * c.perSession - together);
  const catchUp = Math.min(behind, left ?? behind);
  return { catchUp, times: done.length, minutes: done.reduce((sum, s) => sum + s.minutes, 0), together, learned, left, finishesOn, first: done[0]?.date ?? null, last: done.at(-1)?.date ?? null };
}
/** "1 hour 30 min" */
export function lengthText(minutes: number): string {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return [h && `${h} ${h === 1 ? "hour" : "hours"}`, m && `${m} min`].filter(Boolean).join(" ") || "0 min";
}
