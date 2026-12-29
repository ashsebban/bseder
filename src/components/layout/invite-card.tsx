"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { dropInvite, keepInvite, keptInvite } from "@/lib/kept-invite";

type Trouble = "gone" | "yours" | "busy" | "full" | "failed";
type View<T> = { step: "loading" | "sign-in" | Trouble } | { step: "ask"; found: T };
interface Props<T> {
  signedIn: boolean;
  /** This page's own address. The invite comes after a # on it. */
  path: string;
  peek: (token: string) => Promise<T & { yours: boolean }>;
  accept: (token: string) => Promise<unknown>;
  /** Where they go after joining, and if they say no. */
  then: string; otherwise: { href: string; label: string };
  title: string; titleFor: (found: T) => string;
  /** What this is, before they have an account. */ intro: string;
  details: (found: T) => ReactNode;
  busy?: string; full?: string;
}

/** What someone sees when they open an invite link. */
export function InviteCard<T>(props: Props<T>) {
  const { signedIn, path } = props;
  const latest = useRef(props);
  latest.current = props;
  const [view, setView] = useState<View<T>>({ step: "loading" });
  const [token, setToken] = useState("");
  const [joining, setJoining] = useState(false);
  const say: Record<Trouble, string> = {
    gone: "This invite was already used, or it’s more than a week old. Ask for a new link.",
    yours: "This is your own invite. Send the link to the person you want to share with.",
    busy: props.busy ?? "", full: props.full ?? "",
    failed: "That didn’t work. Check your connection and try again.",
  };
  useEffect(() => {
    const opened = window.location.hash.slice(1);
    if (opened) { keepInvite(path, opened); window.history.replaceState(null, "", path); }
    const kept = keptInvite(), invite = opened || (kept?.path === path ? kept.token : "");
    if (!invite) return setView({ step: "gone" });
    setToken(invite);
    if (!signedIn) return setView({ step: "sign-in" });
    latest.current.peek(invite).then(found => { if (found.yours) { dropInvite(); setView({ step: "yours" }); } else setView({ step: "ask", found }); }, fail);
  }, [signedIn, path]);
  function fail(error: unknown) {
    const why = error instanceof Error ? error.message : "";
    const step = /not found|Invalid request/.test(why) ? "gone" : why.includes("Already sharing") ? "busy" : why.includes("full") ? "full" : "failed";
    if (step !== "failed") dropInvite();
    setJoining(false);
    setView({ step });
  }
  function accept() {
    setJoining(true);
    props.accept(token).then(() => { dropInvite(); window.location.replace(props.then); }, fail);
  }
  return (
    <Card className="mx-auto max-w-md space-y-4 p-6">
      <Users className="h-8 w-8 text-brand" aria-hidden="true" />
      <h1 className="text-2xl font-bold text-text">{view.step === "ask" ? props.titleFor(view.found) : props.title}</h1>
      {view.step === "loading" && <p role="status" className="text-base text-text-muted">Opening the invite…</p>}
      {view.step === "sign-in" && <>
        <p className="text-base text-text">{props.intro} You need a Beseder account to join. It’s free.</p>
        <div className="flex flex-col gap-2">
          <Link href="/auth/sign-up" className="flex min-h-12 items-center justify-center rounded-lg bg-brand px-4 text-base font-semibold text-onBrand">Make an account</Link>
          <Link href={`/auth/sign-in?callbackUrl=${path}`} className="flex min-h-12 items-center justify-center rounded-lg border border-line px-4 text-base font-semibold text-text">I have one, sign in</Link>
        </div>
      </>}
      {view.step === "ask" && <>
        {props.details(view.found)}
        <div className="flex flex-col gap-2">
          <Button disabled={joining} onClick={accept}>{joining ? "Joining…" : "Join"}</Button>
          <Button variant="ghost" onClick={() => { dropInvite(); window.location.replace(props.otherwise.href); }}>Not now</Button>
        </div>
      </>}
      {view.step in say && <>
        <p role="alert" className="text-base text-text">{say[view.step as Trouble]}</p>
        <Link href={props.otherwise.href} className="inline-flex min-h-11 items-center text-base font-semibold text-brand">{props.otherwise.label}</Link>
      </>}
    </Card>
  );
}
