import { fetchApi } from "@/lib/api-client";
import type { ShareState } from "../server/sharing";

const KEY = "beseder.shabbos-invite";
type Action = { action: "invite" } | { action: "cancel-invite" } | { action: "join"; token: string } | { action: "end"; memberId: string };
export const changeShare = (body: Action) => fetchApi<ShareState & { token?: string }>("/api/shabbos-share", { method: "POST", body: JSON.stringify(body) });
/** After the #, which browsers keep to themselves, so the invite never lands in a server's records. */
export const inviteLink = (token: string) => `${window.location.origin}/join#${token}`;

/** Kept on the device while someone makes an account, so the invite is still there afterwards. */
export function keepInvite(token: string) { try { localStorage.setItem(KEY, JSON.stringify({ token, at: Date.now() })); } catch { /* They can open the link again. */ } }
export function keptInvite(): string | null {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? "null") as { token?: unknown; at?: unknown } | null;
    return kept && typeof kept.token === "string" && typeof kept.at === "number" && Date.now() - kept.at < 86_400_000 ? kept.token : null;
  } catch { return null; }
}
export function dropInvite() { try { localStorage.removeItem(KEY); } catch { /* It lapses in a day. */ } }
