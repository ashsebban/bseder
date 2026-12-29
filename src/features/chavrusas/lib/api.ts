import { fetchApi } from "@/lib/api-client";
import type { ChavrusaAction } from "../../../../app/api/chavrusas/route";
import type { Chavrusa } from "./learning";

export const myZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
export const load = () => fetchApi<{ chavrusas: Chavrusa[] }>("/api/chavrusas").then(r => r.chavrusas);
export const act = (body: ChavrusaAction) => fetchApi<{ chavrusas: Chavrusa[]; token?: string }>("/api/chavrusas", { method: "POST", body: JSON.stringify(body) });
/** After the #, which browsers keep to themselves, so the invite never lands in a server's records. */
export const inviteLink = (token: string) => `${window.location.origin}/chavrusas/join#${token}`;
