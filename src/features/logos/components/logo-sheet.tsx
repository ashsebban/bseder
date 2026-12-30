"use client";
import { BesederLogo } from "@/components/ui/beseder-logo";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { SettingsChoice } from "@/features/settings/components/settings-fields";
import { cn } from "@/lib/cn";
import { LOGOS, playOpening, saveLogoChoice, useLogoChoice, type LogoColors, type Opening } from "../lib/logo-choice";
import { LogoMark } from "./logo-mark";

/** For admins: try a logo in the real app. Only this device changes. */
export function LogoSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { logo, opening, colors } = useLogoChoice();
  const card = (chosen: boolean) => cn("flex min-w-0 flex-col items-center gap-2 rounded-2xl border bg-surface px-2 py-3 text-sm font-semibold text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", chosen ? "border-brand ring-2 ring-brand" : "border-line");
  return (
    <ResponsiveDialog open={open} onClose={onClose} title="Try a logo" description="Only you see it, and only on this device." panelClassName="sm:max-w-[560px]"
      footer={logo && opening !== "off" ? <Button className="w-full" onClick={() => { onClose(); setTimeout(playOpening, 250); }}>Play the opening</Button> : undefined}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {LOGOS.map((l, i) => <button key={l.id} type="button" aria-pressed={logo === l.id} onClick={() => saveLogoChoice({ logo: l.id })} className={card(logo === l.id)}><LogoMark logo={l.id} className="h-20 w-20" /><span>{i + 1}. {l.name}</span></button>)}
        <button type="button" aria-pressed={!logo} onClick={() => saveLogoChoice({ logo: null })} className={card(!logo)}><BesederLogo className="h-20 w-20" aria-hidden="true" /><span>What we have now</span></button>
      </div>
      <div className="mt-4 border-t border-line pt-2">
        <SettingsChoice label="Colors" value={colors} options={[{ value: "theme", label: "Match my theme" }, { value: "own", label: "Their own" }]} onChange={v => saveLogoChoice({ colors: v as LogoColors })} />
        <SettingsChoice label="Opening" value={opening} options={[{ value: "screen", label: "Whole screen" }, { value: "header", label: "Only in the header" }, { value: "off", label: "None" }]} onChange={v => saveLogoChoice({ opening: v as Opening })} />
      </div>
    </ResponsiveDialog>
  );
}
