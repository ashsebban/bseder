import { db } from "@/lib/db";
import { open, seal } from "./token-box";
import { addDays, calendarDescription, dateIn, DAYS_AHEAD, finishedPlan, isBesederCalendar, planChanges, toPlanEvent, type SavedEvent } from "./plans";
import { safeColor, toEvent, type GoogleCalendarInfo, type GoogleEvent, type RawEvent } from "./events";

// View only: with these, Google refuses any change to their own calendars.
const SCOPES = ["https://www.googleapis.com/auth/calendar.events.readonly", "https://www.googleapis.com/auth/calendar.calendarlist.readonly"];
// Asked for only when they turn on copying plans. It reaches calendars that Beseder made, and no others.
const PLANS_SCOPE = "https://www.googleapis.com/auth/calendar.app.created";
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

export function authorizeUrl(config: Config, state: string, challenge: string, plans?: { account?: string }) {
  return `${AUTHORIZE}?${new URLSearchParams({
    client_id: config.id, redirect_uri: config.redirect, response_type: "code", scope: [...SCOPES, ...(plans ? [PLANS_SCOPE] : [])].join(" "), state,
    code_challenge: challenge, code_challenge_method: "S256",
    access_type: "offline", prompt: "consent", // without these Google may not give a lasting key
    ...(plans?.account && { login_hint: plans.account }),
  })}`;
}

/** Trades Google's one-time code for a lasting key and saves it. */
export async function connect(config: Config, userId: string, code: string, verifier: string): Promise<"incomplete" | "view" | "plans"> {
  const res = await post(TOKEN, {
    client_id: config.id, client_secret: config.clientSecret, redirect_uri: config.redirect, grant_type: "authorization_code", code, code_verifier: verifier,
  });
  if (!res.ok) throw new Error(`Google refused the code (${res.status})`);
  const data = await res.json() as { refresh_token?: string; scope?: string };
  const granted = new Set(data.scope?.split(" "));
  if (!data.refresh_token) throw new Error("Google sent no lasting key");
  const canAddPlans = granted.has(PLANS_SCOPE);
  const before = await db.googleCalendarLink.findUnique({ where: { userId }, select: { userId: true } });
  if (!SCOPES.every(s => granted.has(s))) {
    // Cancelling this key would also cancel a connection they already have.
    if (!before) await post(REVOKE, { token: data.refresh_token }).catch(() => undefined);
    return "incomplete";
  }
  const refreshToken = seal(data.refresh_token, userId, config.secret);
  await db.googleCalendarLink.upsert({
    where: { userId }, create: { userId, refreshToken, canAddPlans, hiddenCalendars: [] }, update: { refreshToken, canAddPlans, besederCalendarId: null },
  });
  return canAddPlans ? "plans" : "view";
}

/** Removes our calendar, forgets the key and tells Google to cancel it. False when our calendar may still be there. */
export async function disconnect(userId: string): Promise<boolean> {
  const link = await db.googleCalendarLink.findUnique({ where: { userId } });
  if (!link) return true;
  const removed = await stopPlans(userId).then(() => true, () => false);
  await db.googleCalendarLink.deleteMany({ where: { userId } });
  access.delete(link.refreshToken);
  const config = googleConfig();
  const token = config && open(link.refreshToken, userId, config.secret);
  if (token) await post(REVOKE, { token }).catch(() => undefined);
  return removed;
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

class GoogleError extends Error { constructor(readonly status: number) { super(`Google Calendar answered ${status}`); } }
const isGone = (error: unknown) => error instanceof GoogleError && (error.status === 404 || error.status === 410);

async function call(token: string, method: string, path: string, body?: unknown): Promise<Response> {
  const res = await fetch(API + path, {
    method, headers: { Authorization: `Bearer ${token}`, ...(body !== undefined && { "Content-Type": "application/json" }) },
    body: body === undefined ? undefined : JSON.stringify(body), cache: "no-store", signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new GoogleError(res.status);
  return res;
}
const get = async <T>(token: string, path: string, params: Record<string, string>) => (await call(token, "GET", `${path}?${new URLSearchParams(params)}`)).json() as Promise<T>;

async function openCalendars(userId: string) {
  const config = googleConfig();
  const link = config && await db.googleCalendarLink.findUnique({ where: { userId } });
  if (!config || !link) return null;
  const token = await accessToken(config, userId, link.refreshToken);
  const list = await get<{ items?: { id: string; summary?: string; summaryOverride?: string; backgroundColor?: string; selected?: boolean; primary?: boolean; description?: string; accessRole?: string }[] }>(
    token, "/users/me/calendarList", { maxResults: "100", fields: "items(id,summary,summaryOverride,backgroundColor,selected,primary,description,accessRole)" });
  const hidden = new Set(Array.isArray(link.hiddenCalendars) ? link.hiddenCalendars.map(String) : []);
  // The ones ticked in Google Calendar itself, without our own copy of what Beseder already shows.
  const calendars: GoogleCalendarInfo[] = (list.items ?? []).filter(c => (c.selected || c.primary) && c.id !== link.besederCalendarId && !isBesederCalendar(c)).slice(0, 25)
    .map(c => ({ id: c.id, name: c.summaryOverride ?? c.summary ?? "Calendar", color: safeColor(c.backgroundColor), shown: !hidden.has(c.id) }));
  const ours = (list.items ?? []).find(c => isBesederCalendar(c) && c.description === calendarDescription(userId))?.id ?? null;
  return { token, calendars, link, ours, account: list.items?.find(c => c.primary)?.id };
}

export async function getStatus(userId: string) {
  const opened = await openCalendars(userId);
  return { calendars: opened?.calendars ?? null, canAddPlans: opened?.link.canAddPlans ?? false, sendingPlans: !!opened?.link.besederCalendarId };
}
/** Which Google account is connected, so Google can offer the same one again. */
export const connectedAccount = async (userId: string) => (await openCalendars(userId))?.account;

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

// ─── Copying plans into our own calendar ──────────────────────────────────────

/** Makes the Beseder calendar, or finds the one from before. False when Google hasn't given permission. */
export async function startPlans(userId: string, timeZone: string): Promise<boolean> {
  const opened = await openCalendars(userId);
  if (!opened?.link.canAddPlans) return false;
  const besederCalendarId = opened.ours
    ?? (await (await call(opened.token, "POST", "/calendars", { summary: "Beseder", description: calendarDescription(userId), timeZone })).json() as { id: string }).id;
  await db.googleCalendarLink.updateMany({ where: { userId }, data: { besederCalendarId, timeZone } });
  return true;
}

/** Deletes the Beseder calendar from Google. Plans stay in Beseder. */
export async function stopPlans(userId: string) {
  const config = googleConfig();
  const link = config && await db.googleCalendarLink.findUnique({ where: { userId } });
  if (!config || !link?.besederCalendarId) return;
  const token = await accessToken(config, userId, link.refreshToken);
  await call(token, "DELETE", `/calendars/${encodeURIComponent(link.besederCalendarId)}`).catch(error => { if (!isGone(error)) throw error; });
  await db.googleCalendarLink.updateMany({ where: { userId, besederCalendarId: link.besederCalendarId }, data: { besederCalendarId: null } });
}

// One copy at a time for each person. True means something changed meanwhile, so go again.
const copying = new Map<string, boolean>();

/** Makes the Beseder calendar match the planner. Never throws: a miss is made up the next time. */
export async function copyPlans(userId: string, timeZone?: string) {
  try {
    if (timeZone) await db.googleCalendarLink.updateMany({ where: { userId, besederCalendarId: { not: null } }, data: { timeZone } });
    if (copying.has(userId)) { copying.set(userId, true); return; }
    try {
      do { copying.set(userId, false); await copyOnce(userId); } while (copying.get(userId));
    } finally { copying.delete(userId); }
  } catch (error) {
    if (!(error instanceof GoogleDisconnected)) console.error("[google-calendar] copying plans failed", error);
  }
}

async function copyOnce(userId: string) {
  const config = googleConfig();
  const link = config && await db.googleCalendarLink.findUnique({ where: { userId } });
  if (!config || !link?.besederCalendarId || !link.timeZone) return;
  const { besederCalendarId, timeZone } = link;
  const today = dateIn(timeZone, new Date()), day = (iso: string) => new Date(iso + "T00:00:00Z");
  const [rows, preferences, token] = await Promise.all([
    db.assignment.findMany({
      where: { userId, deletedAt: null, status: { not: "skipped" }, goal: { userId, deletedAt: null }, OR: [
        { scheduledTime: { not: null }, date: { gte: day(today), lte: day(addDays(today, DAYS_AHEAD)) } },
        // Not planned for a time, but finished at one. The same ones as loggedBlock in calendar/lib/completion-log.ts.
        { scheduledTime: null, completed: true, completedAt: { gte: day(today) }, durationMins: { gt: 0 }, materializedReason: { in: ["logged_time", "logged_late"] } },
      ] },
      select: { id: true, date: true, scheduledTime: true, durationMins: true, location: true, completed: true, completedAt: true, goal: { select: { title: true } } },
      orderBy: [{ date: "asc" }, { scheduledTime: "asc" }], take: 500,
    }),
    db.userPreferences.findUnique({ where: { userId }, select: { timelineDefaultDurationMins: true } }),
    accessToken(config, userId, link.refreshToken),
  ]);
  const wanted = rows.map(row => {
    const minutes = Math.max(5, row.durationMins ?? preferences?.timelineDefaultDurationMins ?? 30);
    const when = row.scheduledTime ? { date: row.date.toISOString().slice(0, 10), time: row.scheduledTime } : finishedPlan(row.completedAt!, minutes);
    return toPlanEvent({ id: row.id, ...when, minutes, title: row.goal.title, location: row.location, done: row.completed }, timeZone);
  });
  const path = `/calendars/${encodeURIComponent(besederCalendarId)}/events`;
  try {
    const saved: SavedEvent[] = [];
    let pageToken = "";
    do {
      const answer = await get<{ items?: { id: string; extendedProperties?: { private?: Record<string, string> } }[]; nextPageToken?: string }>(token, path, {
        // From a bit before today began in any zone. planChanges leaves past days alone.
        timeMin: new Date(day(today).getTime() - 14 * 3600_000).toISOString(), maxResults: "250", fields: "nextPageToken,items(id,extendedProperties/private)", ...(pageToken && { pageToken }),
      });
      for (const item of answer.items ?? []) saved.push({ id: item.id, mark: item.extendedProperties?.private?.beseder, date: item.extendedProperties?.private?.besederDate });
      pageToken = answer.nextPageToken ?? "";
    } while (pageToken);
    const { add, change, remove } = planChanges(wanted, saved, today);
    const replace = (event: (typeof wanted)[number]) => call(token, "PUT", `${path}/${event.id}`, event.body);
    const jobs = [
      ...remove.map(id => () => call(token, "DELETE", `${path}/${id}`).catch(error => { if (!isGone(error)) throw error; })),
      ...change.map(event => () => replace(event)),
      // Google remembers deleted events, so bringing one back is a change, not a new one.
      ...add.map(event => () => call(token, "POST", path, { id: event.id, ...event.body }).catch(error => {
        if (error instanceof GoogleError && error.status === 409) return replace(event);
        throw error;
      })),
    ];
    for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map(job => job()));
  } catch (error) {
    if (!isGone(error)) throw error;
    // They may have deleted the calendar in Google. If so, take that as turning this off.
    await get(token, `/calendars/${encodeURIComponent(besederCalendarId)}`, { fields: "id" }).catch(async (gone) => {
      if (isGone(gone)) await db.googleCalendarLink.updateMany({ where: { userId, besederCalendarId }, data: { besederCalendarId: null } });
    });
  }
}
