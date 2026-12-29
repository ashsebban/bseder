"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { fetchApi } from "@/lib/api-client";
import { changeShare, dropInvite, keepInvite, keptInvite } from "../lib/invite";

type View = { step: "loading" | "sign-in" | "gone" | "yours" | "busy-elsewhere" | "full" | "failed" } | { step: "ask"; from: string };
const SAY: Record<"gone" | "yours" | "busy-elsewhere" | "full" | "failed", string> = {
  gone: "This invite was already used, or it’s more than a week old. Ask for a new link.",
  yours: "This is your own invite. Send the link to the person you want to share with.",
  "busy-elsewhere": "You already share a Shabbos plan. Stop sharing that one first, on the Shabbos page, then open this link again.",
  full: "This plan already has as many people as it can.",
  failed: "That didn’t work. Check your connection and try again.",
};

export function JoinList({ signedIn }: { signedIn: boolean }) {
  const [view, setView] = useState<View>({ step: "loading" });
  const [token, setToken] = useState("");
  const [joining, setJoining] = useState(false);
  useEffect(() => {
    const opened = window.location.hash.slice(1);
    if (opened) { keepInvite(opened); window.history.replaceState(null, "", "/join"); }
    const invite = opened || keptInvite();
    if (!invite) return setView({ step: "gone" });
    setToken(invite);
    if (!signedIn) return setView({ step: "sign-in" });
    fetchApi<{ from: string; yours: boolean }>("/api/shabbos-share", { method: "POST", body: JSON.stringify({ action: "peek", token: invite }) })
      .then(found => { if (found.yours) { dropInvite(); setView({ step: "yours" }); } else setView({ step: "ask", from: found.from }); }, fail);
  }, [signedIn]);
  function fail(error: unknown) {
    const why = error instanceof Error ? error.message : "";
    const step = /not found|Invalid request/.test(why) ? "gone" : why.includes("Already sharing") ? "busy-elsewhere" : why.includes("full") ? "full" : "failed";
    if (step !== "failed") dropInvite();
    setJoining(false);
    setView({ step });
  }
  function accept() {
    setJoining(true);
    changeShare({ action: "join", token }).then(() => { dropInvite(); window.location.replace("/shopping"); }, fail);
  }
  return (
    <Card className="mx-auto max-w-md space-y-4 p-6">
      <Users className="h-8 w-8 text-brand" aria-hidden="true" />
      <h1 className="text-2xl font-bold text-text">{view.step === "ask" ? `Plan Shabbos with ${view.from}` : "Plan Shabbos together"}</h1>
      {view.step === "loading" && <p role="status" className="text-base text-text-muted">Opening the invite…</p>}
      {view.step === "sign-in" && <>
        <p className="text-base text-text">Someone wants to share their Shabbos plan with you: guests, menu, to-do and shopping lists. You need a Beseder account to join. It’s free.</p>
        <div className="flex flex-col gap-2">
          <Link href="/auth/sign-up" className="flex min-h-12 items-center justify-center rounded-lg bg-brand px-4 text-base font-semibold text-onBrand">Make an account</Link>
          <Link href="/auth/sign-in?callbackUrl=/join" className="flex min-h-12 items-center justify-center rounded-lg border border-line px-4 text-base font-semibold text-text">I have one, sign in</Link>
        </div>
      </>}
      {view.step === "ask" && <>
        <p className="text-base text-text">You’ll both see and change the same guests, menus, to-do and shopping lists. Anything you already have for the coming Shabbos is added to it.</p>
        <p className="text-sm text-text-muted">Your goals, calendar and notes stay private. You can stop at any time and keep a copy.</p>
        <div className="flex flex-col gap-2">
          <Button disabled={joining} onClick={accept}>{joining ? "Joining…" : "Join"}</Button>
          <Button variant="ghost" onClick={() => { dropInvite(); window.location.replace("/shabbos"); }}>Not now</Button>
        </div>
      </>}
      {view.step in SAY && <>
        <p role="alert" className="text-base text-text">{SAY[view.step as keyof typeof SAY]}</p>
        <Link href="/shabbos" className="inline-flex min-h-11 items-center text-base font-semibold text-brand">Go to Shabbos</Link>
      </>}
    </Card>
  );
}
