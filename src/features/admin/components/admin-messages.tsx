"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { deleteMessage } from "@/features/contact/actions/contact-actions";

export interface AdminMessage { id: string; email: string; message: string; createdAt: string }

export function AdminMessages({ messages, onDeleted }: { messages: AdminMessage[]; onDeleted: (id: string) => void }) {
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function remove(id: string) {
    setBusy(true); setError("");
    const result = await deleteMessage(id).catch(() => ({ error: "It wasn’t deleted. Check your connection and try again." }));
    if (result.error) setError(result.error); else { onDeleted(id); setConfirming(null); }
    setBusy(false);
  }
  if (!messages.length) return <p className="px-1 text-base text-text-muted">No messages. They come from the Contact page.</p>;
  return (
    <div className="max-w-2xl space-y-3">
      <p className="text-sm leading-relaxed text-text-muted">Anyone can type any email address, so be careful with links and with requests about someone’s account.</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <ul className="space-y-3">
        {messages.map(m => (
          <li key={m.id} className="rounded-2xl border border-line bg-surface p-4">
            <p className="break-words text-base font-semibold text-text">{m.email}</p>
            <p className="text-sm text-text-muted">{new Date(m.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</p>
            <p className="mt-3 whitespace-pre-wrap break-words text-base leading-relaxed text-text">{m.message}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {confirming === m.id ? <>
                <span className="text-sm text-text">Delete it for good?</span>
                <Button size="sm" variant="secondary" disabled={busy} onClick={() => setConfirming(null)}>Keep</Button>
                <Button size="sm" variant="secondary" disabled={busy} onClick={() => void remove(m.id)}>Yes, delete</Button>
              </> : <>
                <a href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent("Your message to Beseder")}`} className="inline-flex min-h-11 items-center rounded-lg border border-line px-4 text-sm font-semibold text-brand">Reply by email</a>
                <Button size="sm" variant="secondary" onClick={() => setConfirming(m.id)}>Delete</Button>
              </>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
