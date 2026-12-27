// Reads answers from mikvah.org's directory of women's mikvahs, used with their permission.
// Their terms are in docs/MIKVAHS.md. Nothing here trusts the answer: it is other people's typing.

export interface DirectoryMikvah {
  id: string;
  name: string;
  shul?: string;
  address: string;
  /** "Thornhill, ON" */
  place: string;
  country: string;
  lat: number;
  lng: number;
}
export interface DirectoryDetails {
  phones: string[];
  email?: string;
  website?: string;
  /** This mikvah's page on mikvah.org. */
  page?: string;
  schedule?: string;
  notes?: string;
  crossStreet?: string;
  contact?: string;
  rav?: string;
  /** How it was built, which some people choose by. */
  built?: string;
  access?: string;
}

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => !!v && typeof v === "object" && !Array.isArray(v);
const ENTITIES: Record<string, string> = { amp: "&", quot: '"', apos: "'", "#39": "'", lt: "<", gt: ">", nbsp: " " };
function text(value: unknown): string {
  if (typeof value === "number") return String(value);
  if (typeof value !== "string") return "";
  return value.replace(/<br\s*\/?>|<\/p>/gi, "\n").replace(/<[^>]*>/g, "").replace(/&(amp|quot|apos|#39|lt|gt|nbsp);/g, (_, e: string) => ENTITIES[e]!)
    .replace(/[^\S\n]+/g, " ").replace(/ ?\n[\s]*/g, "\n").trim();
}
/** Words typed by a mikvah. A line that gives a door code is left out, even though it is published. */
const safeWords = (value: unknown) => text(value).split("\n").filter(line => !/\b(code|combination|passcode|pin)\b/i.test(line)).join("\n").trim() || undefined;
const link = (value: unknown): string | undefined => {
  const raw = text(value);
  if (!raw) return undefined;
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return /^https?:$/.test(url.protocol) && url.hostname.includes(".") && !url.username ? url.href : undefined;
  } catch { return undefined; }
};

/** null means the answer wasn't one we understand, so show our own list instead. */
export function readSearch(answer: unknown): DirectoryMikvah[] | null {
  if (!isObject(answer) || answer.success !== true || !Array.isArray(answer.result)) return null;
  const found = answer.result.flatMap((raw): DirectoryMikvah[] => {
    if (!isObject(raw)) return [];
    const id = text(raw.id), name = text(raw.name), lat = parseFloat(text(raw.latitude)), lng = parseFloat(text(raw.longitude));
    if (!/^\d{1,9}$/.test(id) || !name || !(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180) || (lat === 0 && lng === 0)) return [];
    const country = text(raw.country);
    return [{ id, name, shul: text(raw.shul) || undefined, address: text(raw.address), place: [text(raw.city), text(raw.state)].filter(Boolean).join(", "), country, lat, lng }];
  });
  return answer.result.length > 0 && found.length === 0 ? null : found;
}

export function readDetails(answer: unknown): DirectoryDetails | null {
  if (!isObject(answer) || answer.success !== true) return null;
  const raw = isObject(answer.result) ? answer.result : answer;
  if (!text(raw.id)) return null;
  const page = link(raw.url), email = text(raw.email), built = text(raw.type), notes = [safeWords(raw.description), safeWords(raw.notes)].filter(Boolean).join("\n");
  const access = safeWords(raw.handicapNotes);
  return {
    phones: [text(raw.phone1), text(raw.phone2)].filter((p, i, all) => p.replace(/\D/g, "").length >= 7 && all.indexOf(p) === i),
    email: /^[^\s@<>?&]+@[^\s@<>?&]+\.[^\s@<>?&]+$/.test(email) ? email : undefined,
    website: link(raw.website),
    page: page && /^(www\.)?mikvah\.org$/.test(new URL(page).hostname) ? page : undefined,
    schedule: safeWords(raw.schedule),
    notes: notes || undefined,
    crossStreet: text(raw.cross_street) || undefined,
    contact: text(raw.contact) || undefined,
    rav: text(raw.rav) || undefined,
    built: built && !/^unknown/i.test(built) ? built : undefined,
    access: access ?? (["1", "yes", "true"].includes(text(raw.isHandicap).toLowerCase()) || raw.isHandicap === true ? "Wheelchair accessible" : undefined),
  };
}

/** About half a mile. mikvah.org learns the area, not where someone is standing, and neighbors share one saved answer. */
export const roughly = (degrees: number) => Math.round(degrees * 100) / 100;

/** A link that dials. North American numbers need the 1 in front. */
export function dial(phone: string, country: string): string {
  const digits = phone.split(/\s*(?:x|ext)/i)[0]!.replace(/[^\d+]/g, "");
  return digits.startsWith("+") ? `tel:${digits}` : /^(United States|Canada)$/.test(country) && digits.length === 10 ? `tel:+1${digits}` : `tel:${digits}`;
}
