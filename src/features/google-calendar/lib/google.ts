import { db } from "@/lib/db";
import { open, seal } from "./token-box";
import { safeColor, toEvent, type GoogleCalendarInfo, type GoogleEvent, type RawEvent } from "./events";

// View only: with these, Google refuses any change we could try to make.
const SCOPES = ["https://www.googleapis.com/auth/calendar.events.readonly", "https://www.googleapis.com/auth/calendar.calendarlist.readonly"];
// The browser tests point these at a pretend Google.
const TEST = process.env.GOOGLE_CALENDAR_TEST_ORIGIN;
const AUTHORIZE = TEST ? `${TEST}/authorize` : "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = TEST ? `${TEST}/token` : "https://oauth2.googleapis.com/token";
const REVOKE = TEST ? `${TEST}/revoke` : "https://oauth2.googleapis.com/revoke";
const API = TEST ? `${TEST}/calendar/v3` : "https://www.googleapis.com/calendar/v3";

/** Null until the settings in docs/DEPLOYMENT.md are in place; the app then doesn't mention Google Calendar. */
export function googleConfig() {
  const id = process.env.GOOGLE_CALENDAR_CLIENT_ID, clientSecret = process.env.GOOGLE_CALENDAR_CLIENT_SECRET;
  const site = (process.env.AUTH_URL ?? process.env.NEXTAUTH_URL)?.replace(/\/+$/, ""), secret = process.env.AUTH_SECRET;
  return id && clientSecret && site && secret ? { id, clientSecret, site, secret, redirect: `${site}/api/google-calendar/callback` } : null;
}
type Config = NonNullable<ReturnType<typeof googleConfig>>;
export class GoogleDisconnected extends Error {}

const post = (url: string, body: Record<string, string>) => fetch(url, {
  method: "POST", body: new URLSearchParams(body), cache: "no-store", signal: AbortSignal.timeout(10_000),
});

export function authorizeUrl(config: Config, state: string, challenge: string) {
  return `${AUTHORIZE}?${new URLSearchParams({
    client_id: config.id, redirect_uri: config.redirect, response_type: "code", scope: SCOPES.join(" "), state,
    code_challenge: challenge, code_challenge_method: "S256",
    access_type: "offline", prompt: "consent", // without these Google may not give a lasting key
  })}`;
}

/** Trades Google's one-time code for a lasting key and saves it. False when they left a box unticked. */
export async function connect(config: Config, userId: string, code: string, verifier: string): Promise<boolean> {
  const res = await post(TOKEN, {
    client_id: config.id, client_secret: config.clientSecret, redirect_uri: config.redirect, grant_type: "authorization_code", code, code_verifier: verifier,
  });
  if (!res.ok) throw new Error(`Google refused the code (${res.status})`);
  const data = await res.json() as { refresh_token?: string; scope?: string };
  const granted = new Set(data.scope?.split(" "));
  if (!data.refresh_token) throw new Error("Google sent no lasting key");
  if (!SCOPES.every(s => granted.has(s))) { await post(REVOKE, { token: data.refresh_token }).catch(() => undefined); return false; }
  const refreshToken = seal(data.refresh_token, userId, config.secret);
  await db.googleCalendarLink.upsert({
    where: { userId }, create: { userId, refreshToken, hiddenCalendars: [] }, update: { refreshToken, hiddenCalendars: [] },
  });
  return true;
}

/** Forgets the key and tells Google to cancel it. */
export async function disconnect(userId: string) {
  const link = await db.googleCalendarLink.findUnique({ where: { userId } });
  if (!link) return;
  await db.googleCalendarLink.deleteMany({ where: { userId } });
  access.delete(link.refreshToken);
  const config = googleConfig();
  const token = config && open(link.refreshToken, userId, config.secret);
  if (token) await post(REVOKE, { token }).catch(() => undefined);
}

// Google's short-lived keys, in this server's memory only.
const access = new Map<string, { token: string; until: number }>();

async function accessToken(config: Config, userId: string, sealed: string): Promise<string> {
  const known = access.get(sealed);
  if (known && known.until > Date.now()) return known.token;
  const refresh = open(sealed, userId, config.secret);
  const res = refresh ? await post(TOKEN, { client_id: config.id, client_secret: config.clientSecret, grant_type: "refresh_token", refresh_token: refresh }) : null;
  const data = res ? await res.json().catch(() => ({})) as { access_token?: string; expires_in?: number; error?: string } : { error: "invalid_grant" } as { access_token?: string; expires_in?: number; error?: string };
  if (data.error === "invalid_grant") {
    // They removed Beseder in their Google account, or the key ran out.
    await db.googleCalendarLink.deleteMany({ where: { userId, refreshToken: sealed } });
    access.delete(sealed);
    throw new GoogleDisconnected();
  }
  if (!res?.ok || !data.access_token) throw new Error(`Google gave no access (${res?.status})`);
  if (access.size > 1000) access.clear();
  access.set(sealed, { token: data.access_token, until: Date.now() + Math.max(0, (data.expires_in ?? 0) - 120) * 1000 });
  return data.access_token;
}

async function get<T>(token: string, path: string, params: Record<string, string>): Promise<T> {
  const res = await fetch(`${API}${path}?${new URLSearchParams(params)}`, {
    headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Google Calendar answered ${res.status}`);
  return res.json() as Promise<T>;
}

async function openCalendars(userId: string) {
  const config = googleConfig();
  const link = config && await db.googleCalendarLink.findUnique({ where: { userId } });
  if (!config || !link) return null;
  const token = await accessToken(config, userId, link.refreshToken);
  const list = await get<{ items?: { id: string; summary?: string; summaryOverride?: string; backgroundColor?: string; selected?: boolean; primary?: boolean }[] }>(
    token, "/users/me/calendarList", { maxResults: "100", fields: "items(id,summary,summaryOverride,backgroundColor,selected,primary)" });
  const hidden = new Set(Array.isArray(link.hiddenCalendars) ? link.hiddenCalendars.map(String) : []);
  // The ones ticked in Google Calendar itself.
  const calendars: GoogleCalendarInfo[] = (list.items ?? []).filter(c => c.selected || c.primary).slice(0, 25)
    .map(c => ({ id: c.id, name: c.summaryOverride ?? c.summary ?? "Calendar", color: safeColor(c.backgroundColor), shown: !hidden.has(c.id) }));
  return { token, calendars };
}

export const listCalendars = async (userId: string) => (await openCalendars(userId))?.calendars ?? null;

export async function listEvents(userId: string, from: string, to: string): Promise<{ events: GoogleEvent[]; partial: boolean } | null> {
  const opened = await openCalendars(userId);
  if (!opened) return null;
  const { token, calendars } = opened;
  const results = await Promise.allSettled(calendars.filter(c => c.shown).map(async (calendar) => {
    const events: GoogleEvent[] = [];
    let pageToken = "";
    for (let page = 0; page < 4; page += 1) {
      const answer = await get<{ items?: RawEvent[]; nextPageToken?: string }>(token, `/calendars/${encodeURIComponent(calendar.id)}/events`, {
        timeMin: from, timeMax: to, singleEvents: "true", orderBy: "startTime", maxResults: "250",
        fields: "nextPageToken,items(id,status,summary,eventType,htmlLink,start,end,attendees(self,responseStatus))", ...(pageToken && { pageToken }),
      });
      for (const raw of answer.items ?? []) { const event = toEvent(raw, calendar.id, calendar.color); if (event) events.push(event); }
      if (!answer.nextPageToken) break;
      pageToken = answer.nextPageToken;
    }
    return events;
  }));
  const failed = results.filter(r => r.status === "rejected").length;
  if (failed && failed === results.length) throw new Error("Google Calendar events could not be read");
  return { events: results.flatMap(r => r.status === "fulfilled" ? r.value : []), partial: failed > 0 };
}
