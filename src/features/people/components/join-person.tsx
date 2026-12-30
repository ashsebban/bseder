"use client";

import { InviteCard } from "@/components/layout/invite-card";
import { fetchApi } from "@/lib/api-client";

const send = <T,>(action: "peek" | "join", token: string) => fetchApi<T>("/api/people", { method: "POST", body: JSON.stringify({ action, token }) });
export function JoinPerson({ signedIn }: { signedIn: boolean }) {
  return (
    <InviteCard<{ from: string }> signedIn={signedIn} path="/people/join" then="/people" otherwise={{ href: "/people", label: "Go to People" }}
      peek={token => send("peek", token)} accept={token => send("join", token)}
      title="Connect on Beseder" titleFor={found => `Connect with ${found.from}`}
      intro="Someone you know invited you, so you can plan Shabbos and learn together."
      details={found => <>
        <p className="text-base text-text">You’ll see each other’s name and picture. That’s all.</p>
        <p className="text-sm text-text-muted">{found.from} can’t see your calendar, goals, plans or people. You can disconnect at any time.</p>
      </>} />
  );
}
