"use client";

import { useState } from "react";
import { Check, Globe, Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { reportBook } from "../lib/api";
import type { BookAction, Cookbook } from "../lib/books";

type Save = (body: BookAction) => Promise<boolean>;
const FAILED = "That didn’t work. Try again.", people = (n: number) => n === 1 ? "1 person" : `${n} people`;

/** On a cookbook of their own: whether it is in Browse. */
export function Published({ book, onSave, onPublish }: { book: Cookbook; onSave: Save; onPublish: () => void }) {
  const [asking, setAsking] = useState(false), [note, setNote] = useState("");
  async function send() {
    const url = `${window.location.origin}/cookbook?tab=browse&book=${book.id}`;
    if (navigator.share) { await navigator.share({ title: book.name, url }).catch(() => {}); return; }
    await navigator.clipboard.writeText(url).then(() => setNote("The link is copied. Paste it into a message."), () => setNote("Couldn’t copy the link."));
  }
  if (book.isHidden) return <Card className="space-y-1 p-4"><p className="text-base font-semibold text-text">Beseder took this out of Browse</p><p className="text-sm text-text-muted">You still have it. If you think that’s a mistake, write to us from the Contact page.</p></Card>;
  if (!book.isPublished) return !book.recipeIds.length ? null : (
    <Card className="space-y-3 p-4"><div><p className="text-base font-semibold text-text">Ready to share it?</p><p className="text-sm text-text-muted">Publish it, and anyone on Beseder can find it and cook from it.{book.adds > 0 && ` ${people(book.adds)} still ${book.adds === 1 ? "has" : "have"} it from before.`}</p></div>
      <Button className="w-full gap-2" onClick={onPublish}><Globe className="h-5 w-5" aria-hidden="true" />Publish this cookbook</Button></Card>
  );
  return (
    <Card className="space-y-3 p-4">
      <div><p className="flex items-center gap-2 text-base font-semibold text-text"><Globe className="h-5 w-5 text-brand" aria-hidden="true" />It’s in Browse</p><p className="text-sm text-text-muted">{book.adds ? `${people(book.adds)} added it.` : "Nobody added it yet. Send it to a friend."}</p></div>
      {asking ? <div className="space-y-3 text-sm text-text"><p>Nobody new will find it.{book.adds > 0 && ` The ${people(book.adds)} who added it keep it, unless you make it private or delete it.`}</p>
        <div className="flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onClick={() => setAsking(false)}>Leave it</Button><Button size="sm" className="flex-1" onClick={async () => { if (await onSave({ action: "unpublish", id: book.id })) setAsking(false); else setNote(FAILED); }}>Yes, take it down</Button></div></div>
        : <div className="flex flex-wrap gap-2"><Button size="sm" className="flex-1 gap-2" onClick={() => void send()}><Share className="h-4 w-4" aria-hidden="true" />Send it</Button><Button size="sm" variant="secondary" className="flex-1" onClick={onPublish}>Change it</Button><Button size="sm" variant="ghost" onClick={() => setAsking(true)}>Take it down</Button></div>}
      {note && <p role="status" className="text-sm text-text">{note}</p>}
    </Card>
  );
}

/** Adding a cookbook brings every dish in it along. */
export function Keep({ book, onSave, onKitchen }: { book: Cookbook; onSave: Save; onKitchen: () => void }) {
  const [busy, setBusy] = useState(false), [note, setNote] = useState("");
  async function keep(on: boolean) {
    setBusy(true);
    setNote(await onSave({ action: "keep", id: book.id, on }) ? "" : FAILED);
    setBusy(false);
  }
  const count = book.recipeIds.length, dishes = count === 1 ? "its one dish" : `all ${count} dishes`;
  return (
    <div className="space-y-2 text-center">
      {book.kept ? <>
        <p role="status" className="flex items-center justify-center gap-1.5 text-base font-semibold text-text"><Check className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />It’s on your shelf, with {dishes}</p>
        {!book.isPublished && <p className="text-sm text-text-muted">It isn’t in Browse anymore. If you take it out, you can’t add it again.</p>}
        <div className="flex gap-2"><Button variant="secondary" className="flex-1" disabled={busy} onClick={() => void keep(false)}>Take it out</Button><Button className="flex-1" onClick={onKitchen}>Go to my kitchen</Button></div>
      </> : <>
        <Button className="w-full" disabled={busy} onClick={() => void keep(true)}>{busy ? "Adding…" : "Add to my kitchen"}</Button>
        <p className="text-sm text-text-muted">Free, with {dishes}.{book.adds > 1 && ` ${people(book.adds)} have it.`}</p>
      </>}
      {note && <p role="alert" className="text-sm font-semibold text-destructive">{note}</p>}
    </div>
  );
}

/** Under a cookbook someone posted: nobody checked it, and a way to say something is wrong. Admins can take it down here. */
export function Report({ book, isAdmin, onSave }: { book: Cookbook; isAdmin: boolean; onSave: Save }) {
  const [why, setWhy] = useState<string | null>(null), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  async function send() {
    setBusy(true);
    const isSent = await reportBook(book.id, why!).then(() => true, () => false);
    setBusy(false);
    setNote(isSent ? "Thank you. We’ll look at it." : FAILED);
    if (isSent) setWhy(null);
  }
  return (
    <div className="space-y-2 border-t border-line pt-4 text-sm text-text-muted">
      <p>{book.from} posted this. Beseder doesn’t check the recipes or their kashrus.</p>
      {why !== null ? <div className="space-y-2"><label className="block font-semibold text-text">What’s wrong with it?<textarea autoFocus rows={3} maxLength={500} value={why} onChange={e => setWhy(e.target.value)} placeholder="It’s copied from a cookbook, it isn’t kosher…" className="mt-1 w-full resize-none rounded-lg border border-line bg-surface px-3 py-2.5 text-base font-normal text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand" /></label>
        <div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => setWhy(null)}>Never mind</Button><Button size="sm" disabled={busy || !why.trim()} onClick={() => void send()}>{busy ? "Sending…" : "Send"}</Button></div></div>
        : <div className="flex flex-wrap gap-2"><Button size="sm" variant="ghost" className="-ml-3" onClick={() => { setNote(""); setWhy(""); }}>Report a problem</Button>
          {isAdmin && <Button size="sm" variant="secondary" onClick={async () => { if (!await onSave({ action: "hide", id: book.id, on: !book.isHidden })) setNote(FAILED); }}>{book.isHidden ? "Hidden. Show it again" : "Hide it from everyone"}</Button>}</div>}
      {note && <p role="status" className="text-text">{note}</p>}
    </div>
  );
}
