"use client";

import { useEffect } from "react";
import { keptInvite } from "../lib/invite";

/** Someone opened an invite, then had to sign in or make an account. Take them back to it. */
export function PendingInvite() {
  useEffect(() => { if (keptInvite()) window.location.replace("/join"); }, []);
  return null;
}
