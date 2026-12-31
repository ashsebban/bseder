// An invite someone opened before they had an account. Kept on the device while they make one, so it's still there afterwards.
const KEY = "beseder.shabbos-invite"; // its first use
const DAY = 86_400_000;

export function keepInvite(path: string, token: string) { try { localStorage.setItem(KEY, JSON.stringify({ path, token, at: Date.now() })); } catch { /* They can open the link again. */ } }
export function keptInvite(): { path: string; token: string } | null {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? "null") as { path?: unknown; token?: unknown; at?: unknown } | null;
    if (!kept || typeof kept.token !== "string" || typeof kept.at !== "number" || Date.now() - kept.at >= DAY) return null;
    return { path: kept.path === "/chavrusas/join" || kept.path === "/people/join" ? kept.path : "/join", token: kept.token };
  } catch { return null; }
}
export function dropInvite() { try { localStorage.removeItem(KEY); } catch { /* It lapses in a day. */ } }
