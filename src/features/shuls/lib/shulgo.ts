/// <reference types="next" />
import type { Nusach } from "@/features/settings/types/calendar-preferences";
import type { MinyanOccurrence, Prayer, ShulGroup } from "../types/minyan";

// ShulGo's public API (https://shulgo.com/developers). Server only: the key must never reach
// the browser. Limits are 30 requests a minute and 2,000 a day for the whole app, so nearby
// searches share cached answers: the search point is rounded, and distance and nusach are
// filtered here instead of being sent.
const BASE = "https://shulgo.com/api/v1";
const TIMEOUT_MS = 6500;
const DIRECTORY_RADIUS = 5;
const DIRECTORY_PAGES = 3;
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
  /** Today before 6 AM: what is left of last night's Maariv is still useful, so include it with tonight's. */
  overnight: boolean;
  now: Date;
}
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

async function get(path: string, params: Record<string, string>, key: string, revalidate: number): Promise<{ data: unknown[]; meta: unknown } | null> {
  try {
    const res = await fetch(`${BASE}${path}?${new URLSearchParams(params)}`, {
      headers: { "X-Api-Key": key, Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate },
    });
    if (!res.ok) { console.warn("ShulGo HTTP failure", path, res.status); return null; }
    const body: unknown = await res.json();
    if (isObject(body) && Array.isArray(body.data)) return { data: body.data, meta: body.meta };
    console.warn("ShulGo unexpected response", path);
    return null;
  } catch (error) {
    console.warn("ShulGo unavailable", path, error instanceof Error ? error.name : "Unknown");
    return null;
  }
}

/** null means ShulGo could not answer; the caller falls back to GoDaven. */
export async function searchShulGo(q: ShulGoSearch): Promise<ShulGoResult | null> {
  const point = { lat: q.lat.toFixed(3), lng: q.lng.toFixed(3) };
  const directoryPromise = (async () => {
    const shuls: unknown[] = [];
    for (let page = 1; page <= DIRECTORY_PAGES; page += 1) {
      const res = await get("/shuls", { ...point, radius: String(DIRECTORY_RADIUS), per_page: "100", page: String(page) }, q.key, 86400);
      if (!res) return { shuls, failed: true, limited: false };
      shuls.push(...res.data);
      if (res.data.length < 100) return { shuls, failed: false, limited: false };
    }
    return { shuls, failed: false, limited: true };
  })();
  const [directory, minyanim] = await Promise.all([
    directoryPromise,
    get("/next", { ...point, date: q.date, tefillah: TEFILLAH[q.prayer], mode: "drive" }, q.key, 600),
  ]);
  if (!minyanim) return null;
  const groups = buildShulGoGroups(directory.shuls, minyanim.data, q);
  if (!groups) {
    // Field names only, never values, so the mismatch can be fixed from the logs.
    const first = minyanim.data[0];
    console.warn("ShulGo minyan format not recognized", isObject(first) ? Object.keys(first).join(",") : typeof first);
    return null;
  }
  return { groups, partial: directory.failed, directoryLimited: directory.limited };
}
