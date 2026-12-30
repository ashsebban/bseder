"use client";

import { InviteCard } from "@/components/layout/invite-card";
import { fetchApi } from "@/lib/api-client";
import { act, myZone } from "../lib/api";
import type { Slot } from "../lib/when";
import { NO_SUBJECT } from "../lib/learning";
import { slotsText } from "./text";

interface Found { from: string; subject: string; slots: Slot[] }
export function JoinChavrusa({ signedIn }: { signedIn: boolean }) {
  return (
    <InviteCard<Found> signedIn={signedIn} path="/chavrusas/join" then="/chavrusas" otherwise={{ href: "/chavrusas", label: "Go to Chavrusas" }}
      peek={token => fetchApi("/api/chavrusas", { method: "POST", body: JSON.stringify({ action: "peek", token, zone: myZone() }) })}
      accept={token => act({ action: "join", token, zone: myZone() })}
      title="Learn together" titleFor={found => `Learn ${found.subject === NO_SUBJECT ? "" : found.subject + " "}with ${found.from}`}
      intro="Someone wants to set up learning with you and keep track of it together."
      details={found => <>
        <p className="text-base text-text">{slotsText(found.slots, "12h")}, your time. It goes on your Beseder calendar and becomes a goal there.</p>
        <p className="text-sm text-text-muted">You’ll both see when you meet and how much you learned. The rest of your goals and calendar stay private, and you can leave at any time.</p>
      </>} />
  );
}
