import type { Nusach } from "@/features/settings/types/calendar-preferences";
import type { MinyanOccurrence, Prayer, ShulGroup } from "../types/minyan";

// ShulGo's public API (https://shulgo.com/developers). Server only: the key must never reach
// the browser. Limits are 30 requests a minute and 2,000 a day for the whole app, so requests
// must grow with the number of areas, not the number of people:
//  - everyone in an area about half a mile across shares one answer, asked from its center;
//  - times are asked for once per area, day and tefillah, since a day's minyanim rarely change
//    once it starts (a new day always asks again, also for dates looked up earlier);
//  - distance and nusach are filtered here instead of being sent.
const BASE = "https://shulgo.com/api/v1";
const TIMEOUT_MS = 6500;
const DIRECTORY_RADIUS = 6; // 5, the most the app offers, plus the distance to the area's center
const DIRECTORY_PAGES = 3;
const DAY = 86400;
const DIRECTORY_SECONDS = 7 * DAY;
const PAUSE_MS = 60_000;
const MAX_PAUSE_MS = 3_600_000;
export const SHULGO_MAX_DAYS_AHEAD = 30;

const TEFILLAH: Record<Prayer, string> = { shacharit: "shacharis", mincha: "mincha", maariv: "maariv" };

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown): string => typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";

export interface ShulGoSearch {
  key: string;
  lat: number;
  lng: number;
  distance: number;
  nusach: string; // "ashkenaz" | "sefard" | "" (all)
  prayer: Prayer;
  /** The day to show, YYYY-MM-DD at the searched place. */
  date: string;
  /** Today at the searched place, YYYY-MM-DD. Times are asked for again each day. */
  today: string;
  /** Today before 6 AM: what is left of last night's Maariv is still useful, so include it with tonight's. */
  overnight: boolean;
  now: Date;
}
/** Saves what `load` returns under `key`. Must save nothing when `load` throws. */
export type SaveAnswer = <T>(load: () => Promise<T>, key: string[], seconds: number) => Promise<T>;
export interface ShulGoResult { groups: ShulGroup[]; partial: boolean; directoryLimited: boolean }

export function mapShulGoNusach(raw: unknown): Nusach {
  const n = (isObject(raw) ? Object.values(raw).map(text).join(" ") : text(raw)).toLowerCase();
  if (/sephard|mizra|\b(em|edot|eidot)\b/.test(n)) return "sephardi";
  if (/chabad|lubavitch|\bari\b/.test(n)) return "chabad";
  if (/teman|teiman|yemen|^t$|^t /.test(n)) return "temanim";
  if (/sefard|sfard|chassid|hasid|\bns\b/.test(n)) return "sfard";
  if (/ashkena|^a$/.test(n)) return "ashkenaz";
  return "custom";
}

export function formatShulGoAddress(raw: unknown): string {
  if (!isObject(raw)) return text(raw);
  const pick = (...keys: string[]) => keys.map(k => text(raw[k])).find(Boolean) ?? "";
  const whole = pick("formatted", "full", "display", "text");
  if (whole) return whole;
  const region = [pick("state", "region"), pick("zip", "postal_code", "postcode")].filter(Boolean).join(" ");
  return [pick("street", "address", "line1", "address1"), pick("city", "locality"), region].filter(Boolean).join(", ");
}

/** Only link to ShulGo's own pages, whatever the response says. */
function listingUrl(raw: unknown): string | undefined {
  try {
    const url = new URL(text(raw), "https://shulgo.com");
    return text(raw) && url.protocol === "https:" && /^(www\.)?shulgo\.com$/.test(url.hostname) ? url.href : undefined;
  } catch { return undefined; }
}

function miles(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const r = Math.PI / 180;
  const h = Math.sin((bLat - aLat) * r / 2) ** 2 +
    Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin((bLng - aLng) * r / 2) ** 2;
  return 7917.5 * Math.asin(Math.min(1, Math.sqrt(h)));
}

function parseShul(raw: unknown, lat: number, lng: number): ShulGroup | null {
  if (!isObject(raw) || !isObject(raw.location)) return null;
  const { lat: sLat, lng: sLng } = raw.location;
  const id = text(raw.id), name = text(raw.name);
  if (!id || !name || typeof sLat !== "number" || typeof sLng !== "number" ||
    !(Math.abs(sLat) <= 90) || !(Math.abs(sLng) <= 180)) return null;
  return {
    shulId: `sg-${id}`, // never collides with GoDaven's plain numbers
    shulName: name,
    address: formatShulGoAddress(raw.address),
    lat: sLat, lng: sLng,
    nusach: mapShulGoNusach(raw.nusach),
    phone: text(raw.phone) || undefined,
    rabbi: text(raw.rabbis) || undefined,
    sourceUrl: listingUrl(raw.url),
    distanceMiles: miles(lat, lng, sLat, sLng),
    occurrences: [],
  };
}

/** null means the answer was not in a shape we understand, so the caller should not trust it. */
export function buildShulGoGroups(directory: unknown[], minyanim: unknown[], q: Omit<ShulGoSearch, "key">): ShulGroup[] | null {
  const groups = new Map<string, ShulGroup>();
  for (const raw of directory) {
    const shul = parseShul(raw, q.lat, q.lng);
    if (shul) groups.set(shul.shulId, shul);
  }
  let understood = 0;
  for (const raw of minyanim) {
    if (!isObject(raw)) continue;
    const nested = isObject(raw.shul) ? raw.shul : null;
    const id = `sg-${text(nested?.id ?? raw.shul_id)}`;
    const group = groups.get(id) ?? parseShul(nested, q.lat, q.lng);
    // starts_at carries the shul's own offset, so its clock digits are the local time.
    const match = /^(\d{4}-\d\d-\d\d)T((?:[01]\d|2[0-3]):[0-5]\d)/.exec(text(raw.starts_at));
    const startsAt = Date.parse(text(raw.starts_at));
    if (!group || !match || !Number.isFinite(startsAt)) continue;
    understood += 1;
    groups.set(id, group);
    const time = match[2]!;
    if (raw.tefillah !== TEFILLAH[q.prayer] || match[1] !== q.date) continue;
    if (q.prayer === "maariv" && time < "06:00" && !q.overnight) continue;
    const nusach = raw.nusach ? mapShulGoNusach(raw.nusach) : group.nusach;
    const key = `${id}-${q.prayer}-${time}-${nusach}`;
    if (group.occurrences.some(o => o.key === key)) continue;
    const occurrence: MinyanOccurrence = {
      key, shulId: id, shulName: group.shulName, address: group.address, lat: group.lat, lng: group.lng,
      nusach, phone: group.phone, rabbi: group.rabbi, prayer: q.prayer, time,
      distanceMiles: group.distanceMiles,
      minutesUntil: Math.round((startsAt - q.now.getTime()) / 60000),
    };
    group.occurrences.push(occurrence);
  }
  if (minyanim.length && !understood) return null;

  const wanted = q.nusach === "sefard" ? "sfard" : q.nusach;
  return [...groups.values()]
    .filter(g => g.distanceMiles <= q.distance)
    .map(g => wanted ? { ...g, occurrences: g.occurrences.filter(o => o.nusach === wanted) } : g)
    .filter(g => !wanted || g.nusach === wanted || g.occurrences.length > 0);
}

/** The center of the area a point is in, so everyone in the area asks the same question. */
export function areaCenter(lat: number, lng: number): { lat: string; lng: string } {
  return { lat: lat.toFixed(2), lng: lng.toFixed(2) };
}

// After a failure, stop asking for a while. Otherwise every search would wait for a timeout,
// or keep spending requests while over the limit. Saved answers are still used meanwhile.
let pausedUntil = 0;
const waiting = new Map<string, Promise<unknown[]>>();

/** Enough about a web page to tell a robot check from an outage. Its address is left out past the path, since that has where someone searched. */
export function describePage(res: Pick<Response, "status" | "url" | "redirected" | "headers">, page: string) {
  const title = /<title[^>]*>([^<]*)/i.exec(page)?.[1]?.trim();
  let path = ""; try { path = new URL(res.url).pathname; } catch { /* no address */ }
  return [`a web page, HTTP ${res.status}`, res.redirected && `sent on to ${path}`, title && `titled "${title.slice(0, 80)}"`, `${page.length} letters`,
    `server ${res.headers.get("server") ?? "unknown"}`, /captcha|challenge|robot|cf-chl/i.test(page) && "looks like a robot check"].filter(Boolean).join(", ");
}

/** Throws unless the answer is a proper list, so a failure or an error page is never saved. */
async function request(path: string, params: Record<string, string>, key: string): Promise<unknown[]> {
  if (Date.now() < pausedUntil) throw new Error("paused");
  let pause = PAUSE_MS;
  try {
    const res = await fetch(`${BASE}${path}?${new URLSearchParams(params)}`, {
      headers: { "X-Api-Key": key, Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store", // saved by SaveAnswer, only once checked
    });
    if (!res.ok) {
      const retryAfter = Number(res.headers.get("Retry-After")) * 1000;
      if (retryAfter > 0) pause = Math.min(Math.max(retryAfter, PAUSE_MS), MAX_PAUSE_MS);
      throw new Error(`HTTP ${res.status}`);
    }
    const answer = await res.text();
    // Sometimes it sends a web page and says all went well. What the page is should say why.
    if (answer.trimStart().startsWith("<")) throw new Error(describePage(res, answer));
    const body: unknown = JSON.parse(answer);
    if (!isObject(body) || !Array.isArray(body.data)) throw new Error("unexpected response");
    return body.data;
  } catch (error) {
    pausedUntil = Date.now() + pause;
    console.warn("ShulGo unavailable", path, error instanceof Error ? `${error.name} ${error.message}`.slice(0, 300) : "Unknown");
    throw error;
  }
}

/** null means ShulGo could not answer; the caller falls back to GoDaven. */
export async function searchShulGo(q: ShulGoSearch, save: SaveAnswer): Promise<ShulGoResult | null> {
  const area = areaCenter(q.lat, q.lng);
  // People searching at the same moment share one request.
  const ask = async (path: string, params: Record<string, string>, seconds: number, day = ""): Promise<unknown[] | null> => {
    const id = [path, new URLSearchParams(params).toString(), day];
    const name = id.join(" ");
    let answer = waiting.get(name);
    if (!answer) {
      answer = save(() => request(path, params, q.key), ["shulgo", ...id], seconds).finally(() => waiting.delete(name));
      waiting.set(name, answer);
    }
    return answer.catch(() => null);
  };
  const directoryPromise = (async () => {
    const shuls: unknown[] = [];
    for (let page = 1; page <= DIRECTORY_PAGES; page += 1) {
      const found = await ask("/shuls", { ...area, radius: String(DIRECTORY_RADIUS), per_page: "100", page: String(page) }, DIRECTORY_SECONDS);
      if (!found) return { shuls, failed: true, limited: false };
      shuls.push(...found);
      if (found.length < 100) return { shuls, failed: false, limited: false };
    }
    return { shuls, failed: false, limited: true };
  })();
  const [directory, minyanim] = await Promise.all([
    directoryPromise,
    ask("/next", { ...area, date: q.date, tefillah: TEFILLAH[q.prayer], mode: "drive" }, DAY, q.today),
  ]);
  if (!minyanim) return null;
  const groups = buildShulGoGroups(directory.shuls, minyanim, q);
  if (!groups) {
    // Field names only, never values, so the mismatch can be fixed from the logs.
    const first = minyanim[0];
    console.warn("ShulGo minyan format not recognized", isObject(first) ? Object.keys(first).join(",") : typeof first);
    return null;
  }
  return { groups, partial: directory.failed, directoryLimited: directory.limited };
}
