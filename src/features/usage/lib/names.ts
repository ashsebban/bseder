// What is counted, and what the Usage tab calls it.

/** The privacy page says we don't record what people do on the Mikvahs page, so nothing about it is counted, not even a total. */
export const isPrivate = (name: string) => /mikvah/i.test(name);

const CALLS: Record<string, string> = {
  "api/auth GET": "Checking who is signed in", "api/auth POST": "Signing in and out",
  "api/goals GET": "Loading goals", "api/goals PUT": "Saving goals",
  "api/assignments GET": "Loading the calendar", "api/assignments PUT": "Saving the calendar",
  "api/google-calendar/events GET": "Google Calendar events", "api/google-calendar GET": "Google Calendar settings",
  "api/google-calendar PUT": "Saving Google Calendar settings", "api/google-calendar DELETE": "Disconnecting Google Calendar",
  "api/google-calendar/connect GET": "Connecting Google Calendar", "api/google-calendar/callback GET": "Coming back from Google",
  "api/google-calendar/plans PUT": "Copying plans to Google",
  "api/shabbos-plan GET": "Loading Shabbos plans", "api/shabbos-plan PUT": "Saving Shabbos plans",
  "api/shabbos-share GET": "Shabbos sharing", "api/shabbos-share POST": "Changing Shabbos sharing",
  "api/recipes GET": "Loading recipes", "api/recipes POST": "Saving recipes", "api/cookbooks POST": "Saving mini cookbooks",
  "api/chavrusas GET": "Loading chavrusas", "api/chavrusas POST": "Saving chavrusas",
  "api/people GET": "Loading people", "api/people POST": "Saving people",
  "api/minyanim GET": "Finding shuls and minyanim", "api/shuls/conditions POST": "Weather and drive times",
  "api/shuls/reverse-geocode GET": "Naming a location", "api/daily-quote GET": "Daily quote",
};
/** A route without a name here still shows, under its address. */
export const callName = (label: string) => CALLS[label] ?? label;

/** `key` is the Railway variable that turns it on, and `without` is what happens until then. */
export interface Service { name: string; hosts: string[]; use: string; limit?: { calls: number; per: "day" | "month"; note?: string }; key?: string; without?: string }
// Free limits as of December 2026. Check them again if a plan changes.
export const SERVICES: Service[] = [
  { name: "ShulGo", hosts: ["shulgo.com"], use: "Shuls and minyanim", limit: { calls: 2000, per: "day" }, key: "SHULGO_API_KEY", without: "Shuls come only from GoDaven." },
  { name: "GoDaven", hosts: ["godaven.com"], use: "Shuls, when ShulGo can’t answer" },
  { name: "Mapbox", hosts: ["mapbox.com"], use: "Drive times", limit: { calls: 10_000, per: "month", note: "100,000 with a card on file" }, key: "MAPBOX_ACCESS_TOKEN", without: "Drive times are our own estimates, without traffic." },
  { name: "Open-Meteo", hosts: ["open-meteo.com"], use: "Weather", limit: { calls: 10_000, per: "day" } },
  { name: "OpenStreetMap", hosts: ["openstreetmap.org"], use: "Naming a location" },
  { name: "Resend", hosts: ["resend.com"], use: "Password reset emails", limit: { calls: 100, per: "day", note: "and 3,000 a month" }, key: "RESEND_API_KEY", without: "Nobody can reset a forgotten password." },
  { name: "Google", hosts: ["googleapis.com", "google.com"], use: "Sign-in and Google Calendar" },
];
/** Which service an address belongs to. Null means don't count it. */
export function serviceAt(host: string): string | null {
  if (isPrivate(host)) return null;
  return SERVICES.find(s => s.hosts.some(h => host === h || host.endsWith("." + h)))?.name ?? "Other";
}
/** Next.js fetches the next page from its own address after some actions, such as signing in. That isn't an outside service. */
export function isOurselves(url: URL, port: string | undefined, site: string | undefined) {
  if (["localhost", "127.0.0.1", "0.0.0.0", "[::1]"].includes(url.hostname)) return (url.port || "80") === port;
  try { return !!site && new URL(site).hostname === url.hostname; } catch { return false; }
}
/**
 * All these services answer with data. A web page instead means something is wrong, even when it says 200:
 * ShulGo did that in December 2026. Node gives the headers as a list (name, value, name, value) over HTTP/1
 * and as an object over HTTP/2, which newer versions use when they can.
 */
export function didFail(status: number, headers?: unknown) {
  if (status >= 400) return true;
  const pairs: [unknown, unknown][] = Array.isArray(headers) ? headers.flatMap((h, i) => i % 2 ? [] : [[h, headers[i + 1]] as [unknown, unknown]]) : Object.entries(headers ?? {});
  return pairs.some(([name, value]) => String(name).toLowerCase() === "content-type" && /text\/html/i.test(String(value)));
}
