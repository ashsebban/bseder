"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { SettingsLink } from "@/features/settings/components/settings-fields";
import { LOGOS, useLogoChoice } from "../lib/logo-choice";

const LogoSheet = dynamic(() => import("./logo-sheet").then(m => m.LogoSheet), { ssr: false });

/** The line in Settings, for admins. Tapping the logo in the header opens the same sheet. */
export function LogoSetting() {
  const { data: session } = useSession(), { logo } = useLogoChoice(), [open, setOpen] = useState(false);
  if (!session?.user?.isAdmin) return null;
  return <div data-setting-label="Try a logo" tabIndex={-1} className="scroll-mt-24">
    <SettingsLink label="Try a logo" value={LOGOS.find(l => l.id === logo)?.name ?? "What we have now"} onClick={() => setOpen(true)} />
    {open && <LogoSheet open onClose={() => setOpen(false)} />}
  </div>;
}
