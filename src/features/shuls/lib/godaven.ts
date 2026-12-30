import type { Prayer, ShulGroup } from "../types/minyan";
import { mapGoDavenNusach, type GoDavenV2Shul } from "./godaven-v2-parser";
import { milesBetween } from "../../../lib/distance";
import { areaCenter, type SaveAnswer } from "./shulgo";
import { USER_AGENT } from "../../../lib/user-agent";

// GoDaven's own site uses these two addresses. Neither needs a key. It is the backup for ShulGo, so go easy:
// when every search asked for everything at once (up to 15 pages of shuls and the times, over and over), it
// stopped answering, and searches took 7 to 11 seconds.
//  - /minyanim/search has the times, and the shuls that have them. That is what people wait for.
//  - /shuls/radius-search has every shul nearby, also without times. It is the same all week, so it is kept.
const BASE = "https://www.godaven.com/api/V2";
const TIMEOUT_MS = 6500;
const AT_ONCE = 4; // for the whole app, not for each search
const TRIES = 2;
const MAX_TIME_PAGES = 60;
const ENOUGH_MS = 9000; // then show the times that came
const SHUL_PAGES = 15; // 150 shuls: covers Columbus Ave Shul (~rank 134 in Lakewood)
const SHUL_RADIUS = 5;
const TIMES_SECONDS = 3600;
const SHULS_SECONDS = 7 * 86400;
/** How long the times wait for the list of other shuls. If it isn't here yet, the next search has it. */
const EXTRA_WAIT_MS = 1200;

const TEFILLAH: Record<Prayer, string> = { shacharit: "shachris", mincha: "mincha", maariv: "mariv" };

interface NearbyShul { id: number; name: string; shul_nusach: string | null; phone?: string | null; formatted_address: string; location_point: { coordinates: [number, number] } }
interface Page<T> { num_of_pages: number; shuls: T[] }

export interface GoDavenSearch {
  lat: number; lng: number; distance: number;
  nusach: string; // "ashkenaz" | "sefard" | "" (all)
  prayer: Prayer;
  /** Day of the week being shown, 0 is Sunday. */
  day: number;
  window: { start: string; end: string };
  /** Today there, YYYY-MM-DD. GoDaven works out tomorrow itself. */
  today: string;
  tomorrow: boolean;
  /** They left the page, so don't ask for more. */
  signal?: AbortSignal;
}
export interface GoDavenResult { times: GoDavenV2Shul[]; nearby: ShulGroup[]; /** No times came at all. */ unavailable: boolean; /** Some times are missing. */ partial: boolean; directoryLimited: boolean }

// ─── One line for everyone ────────────────────────────────────────────────────
let running = 0;
const line: { times: (() => void)[]; shuls: (() => void)[] } = { times: [], shuls: [] };
async function inTurn<T>(kind: keyof typeof line, job: () => Promise<T>): Promise<T> {
  if (running >= AT_ONCE) await new Promise<void>(go => line[kind].push(go)); // whoever finishes hands over their place
  else running += 1;
  try { return await job(); } finally {
    const next = line.times.shift() ?? line.shuls.shift(); // times first
    if (next) next(); else running -= 1;
  }
}

// People asking the same thing at the same moment share one request.
const asking = new Map<string, Promise<unknown>>();
function ask<T>(kind: keyof typeof line, path: string, params: Record<string, string>, key: string[], seconds: number, save: SaveAnswer): Promise<Page<T>> {
  const name = key.join(" ");
  let answer = asking.get(name) as Promise<Page<T>> | undefined;
  if (!answer) {
    answer = save(() => inTurn(kind, () => request<T>(path, params)), ["godaven", ...key], seconds).finally(() => asking.delete(name));
    asking.set(name, answer);
  }
  return answer;
}

/** Throws unless the answer is a proper page, so that a failure is never saved. */
async function request<T>(path: string, params: Record<string, string>): Promise<Page<T>> {
  for (let left = TRIES - 1; ; left -= 1) {
    const res = await fetch(`${BASE}${path}?${new URLSearchParams(params)}`, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" }, signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store", // saved by SaveAnswer
    });
    if (res.ok) {
      const page = await res.json() as Page<T>;
      if (!Array.isArray(page?.shuls)) throw new Error("unexpected answer");
      return { num_of_pages: Number.isFinite(page.num_of_pages) ? Math.max(1, Math.floor(page.num_of_pages)) : 1, shuls: page.shuls };
    }
    // Asking again after a wait that ran out would only add to the pile, so that isn't tried.
    if (res.status < 500 || left <= 0) throw new Error(`HTTP ${res.status}`);
  }
}

// ─── The two questions ────────────────────────────────────────────────────────
async function findTimes(q: GoDavenSearch, save: SaveAnswer) {
  const began = Date.now();
  const page = (n: number) => {
    const params = {
      lat: String(q.lat), lng: String(q.lng), day: String(q.day), start: q.window.start, end: q.window.end, tomorrow_search: String(q.tomorrow),
      pagenumber: String(n), distance: String(q.distance), nusach: q.nusach, tefillah: TEFILLAH[q.prayer], users_date: q.today,
    };
    return ask<GoDavenV2Shul>("times", "/minyanim/search", params, ["times", new URLSearchParams(params).toString()], TIMES_SECONDS, save);
  };
  let first: Page<GoDavenV2Shul>;
  try { first = await page(1); } catch (error) {
    console.warn("GoDaven unavailable", q.prayer, error instanceof Error ? `${error.name} ${error.message}`.slice(0, 80) : "Unknown");
    return { shuls: [], unavailable: true, partial: true };
  }
  const shuls = [...first.shuls], last = Math.min(first.num_of_pages, MAX_TIME_PAGES);
  let partial = first.num_of_pages > MAX_TIME_PAGES;
  for (let n = 2; n <= last; n += AT_ONCE) {
    if (q.signal?.aborted || Date.now() - began > ENOUGH_MS) { partial = true; break; }
    const some = await Promise.allSettled(Array.from({ length: Math.min(AT_ONCE, last - n + 1) }, (_, i) => page(n + i)));
    for (const p of some) if (p.status === "fulfilled") shuls.push(...p.value.shuls); else partial = true;
    // It has stopped answering. The rest would only wait too.
    if (some.every(p => p.status === "rejected")) break;
  }
  return { shuls, unavailable: false, partial };
}

/** Page after page, each kept as it comes, so an attempt that stops halfway still helps the next one. */
async function findNearby(q: GoDavenSearch, save: SaveAnswer) {
  const area = areaCenter(q.lat, q.lng), shuls: NearbyShul[] = [];
  for (let n = 1; n <= SHUL_PAGES; n += 1) {
    const params = { ...area, distance: String(SHUL_RADIUS), pagenumber: String(n), nusach: "", tefillah: "", day: String(q.day), current_time: "12:00", todays_day: String(q.day), users_date: q.today };
    let page: Page<NearbyShul>;
    try { page = await ask<NearbyShul>("shuls", "/shuls/radius-search", params, ["shuls", area.lat, area.lng, String(n)], SHULS_SECONDS, save); }
    catch { return { shuls, limited: true }; }
    shuls.push(...page.shuls);
    if (n >= page.num_of_pages) return { shuls, limited: false };
  }
  return { shuls, limited: true };
}

export async function searchGoDaven(q: GoDavenSearch, save: SaveAnswer): Promise<GoDavenResult> {
  const nearbyComing = findNearby(q, save);
  const times = await findTimes(q, save);
  // Without times, the list of shuls is all there is to show, so wait for it.
  const nearby = times.unavailable ? await nearbyComing
    : await Promise.race([nearbyComing, new Promise<{ shuls: NearbyShul[]; limited: boolean }>(done => setTimeout(() => done({ shuls: [], limited: true }), EXTRA_WAIT_MS))]);
  return { times: times.shuls, nearby: toGroups(nearby.shuls, q), unavailable: times.unavailable, partial: times.partial, directoryLimited: nearby.limited };
}

const titleCase = (s: string) => s.toLowerCase().split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
function formatPhone(raw?: string | null): string | undefined {
  const d = raw?.replace(/\D/g, "") ?? "";
  if (d.length === 10) return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
  if (d.length === 11 && d[0] === "1") return `(${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7)}`;
  return raw?.trim() || undefined;
}
/** The list is for the whole area, so distance and nusach are worked out here for each person. */
function toGroups(shuls: NearbyShul[], q: GoDavenSearch): ShulGroup[] {
  const groups = new Map<string, ShulGroup>(), wanted = q.nusach === "sefard" ? "sfard" : q.nusach;
  for (const s of shuls) {
    const at = s?.location_point?.coordinates;
    if (!s || at?.length !== 2 || !at.every(Number.isFinite) || Math.abs(at[0]) > 180 || Math.abs(at[1]) > 90 || typeof s.name !== "string" || typeof s.formatted_address !== "string") continue;
    const [lng, lat] = at, distanceMiles = milesBetween(q.lat, q.lng, lat, lng), nusach = mapGoDavenNusach(s.shul_nusach), shulId = String(s.id);
    if (distanceMiles > q.distance || (wanted && nusach !== wanted) || groups.has(shulId)) continue;
    groups.set(shulId, { shulId, shulName: titleCase(s.name), address: s.formatted_address, lat, lng, nusach, phone: formatPhone(s.phone), distanceMiles, occurrences: [] });
  }
  return [...groups.values()];
}
