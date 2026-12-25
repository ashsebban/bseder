"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { sendMessage } from "../actions/contact-actions";

const field = "mt-1 w-full rounded-xl border border-line bg-white px-3 text-base text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand/20";

export function ContactForm({ email }: { email: string }) {
  const [state, setState] = useState<"writing" | "sending" | "sent">("writing");
  const [error, setError] = useState("");

  async function send(form: HTMLFormElement) {
    setState("sending"); setError("");
    const result = await sendMessage(Object.fromEntries(new FormData(form)))
      .catch(() => ({ error: "Your message wasn’t sent. Check your connection and try again." }));
    if (result.error) { setError(result.error); setState("writing"); } else setState("sent");
  }

  if (state === "sent") return <p role="status" className="mt-6 rounded-2xl bg-brand-soft p-4 text-base text-text">Thanks, we got your message.</p>;
  return (
    <form className="mt-6 space-y-4" onSubmit={e => { e.preventDefault(); void send(e.currentTarget); }}>
      <label className="block text-sm font-semibold text-text">Your email
        <input name="email" type="email" required maxLength={254} autoComplete="email" defaultValue={email} className={`${field} min-h-12 font-normal`} />
      </label>
      <label className="block text-sm font-semibold text-text">Message
        <textarea name="message" required maxLength={3000} rows={7} className={`${field} py-3 font-normal`} />
      </label>
      <div aria-hidden="true" className="absolute -left-[9999px]"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send message"}</Button>
    </form>
  );
}
