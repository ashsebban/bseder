import { fetchApi } from "@/lib/api-client";
import type { ShareState } from "../server/sharing";

type Action = { action: "invite" } | { action: "cancel-invite" } | { action: "join"; token: string } | { action: "end"; memberId: string };
export const changeShare = (body: Action) => fetchApi<ShareState & { token?: string }>("/api/shabbos-share", { method: "POST", body: JSON.stringify(body) });
/** After the #, which browsers keep to themselves, so the invite never lands in a server's records. */
export const inviteLink = (token: string) => `${window.location.origin}/join#${token}`;
