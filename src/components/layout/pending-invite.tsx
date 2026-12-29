"use client";

import { useEffect } from "react";
import { keptInvite } from "@/lib/kept-invite";

/** Someone opened an invite, then had to sign in or make an account. Take them back to it. */
export function PendingInvite() {
  useEffect(() => { const kept = keptInvite(); if (kept) window.location.replace(kept.path); }, []);
  return null;
}
