"use client";

import { InviteCard } from "@/components/layout/invite-card";
import { fetchApi } from "@/lib/api-client";
import { changeShare } from "../lib/invite";

export function JoinList({ signedIn }: { signedIn: boolean }) {
  return (
    <InviteCard<{ from: string }> signedIn={signedIn} path="/join" then="/shopping" otherwise={{ href: "/shabbos", label: "Go to Shabbos" }}
      peek={token => fetchApi("/api/shabbos-share", { method: "POST", body: JSON.stringify({ action: "peek", token }) })}
      accept={token => changeShare({ action: "join", token })}
      title="Plan Shabbos together" titleFor={found => `Plan Shabbos with ${found.from}`}
      intro="Someone wants to share their Shabbos plan with you: guests, menu, to-do and shopping lists."
      busy="You already share a Shabbos plan. Stop sharing that one first, on the Shabbos page, then open this link again."
      full="This plan already has as many people as it can."
      details={() => <>
        <p className="text-base text-text">You’ll both see and change the same guests, menus, to-do and shopping lists. You’ll see each other’s recipes too, except private ones. Anything you already have for the coming Shabbos is added to it.</p>
        <p className="text-sm text-text-muted">Your goals, calendar and notes stay private. You can stop at any time and keep a copy.</p>
      </>} />
  );
}
