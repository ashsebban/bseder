"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Check, Clock, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { PageHeader } from "@/components/ui/page-bar";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Select } from "@/components/ui/select";
import { SegmentedTabs } from "@/components/ui/tabs";
import { displayName, useThemeLab } from "@/features/settings/components/appearance-editor";
import { catalog, catalogThemes } from "@/features/settings/content/themes";
import { cn } from "@/lib/cn";
import { FINISHES, LAYOUTS, PARTS, plain, type Layout, type TryOut } from "../../../themes/menu";

const PART_NAMES: Record<(typeof PARTS)[number], string> = {
  button: "Buttons", add: "The + button", fill: "Second color", bar: "Progress bars", tick: "Checkmarks", card: "Cards", page: "Page",
};
const LAYOUT_KEYS = Object.keys(LAYOUTS).map(Number) as Layout[];
const layoutName = (l: Layout) => LAYOUTS[l].slice(0, LAYOUTS[l].indexOf("."));

/** Try any theme in any layout and finish. It changes the whole app, but only on this device, until you undo it or pick another theme. */
export function ThemeLab() {
  const { theme, tryOut = {}, dark, choose, setDark, tryDesign } = useThemeLab();
  const [message, setMessage] = useState("");
  const form = (catalogThemes.find(t => t.name === theme) ?? catalogThemes[0]!).form;
  const now = { ...form, ...tryOut }, changed = Object.keys(tryOut).length > 0;
  // The theme's own choice isn't a change, so picking it again takes it off the list.
  const set = (part: keyof TryOut, value: string | number) => {
    const next: Record<string, unknown> = { ...tryOut, [part]: value };
    if (value === (form[part] ?? (part === "layout" ? undefined : plain(part)))) delete next[part];
    setMessage(""); tryDesign(Object.keys(next).length ? (next as TryOut) : undefined);
  };
  const line = [`layout: ${now.layout}`, ...PARTS.filter(p => now[p] && now[p] !== plain(p)).map(p => `${p}: "${now[p]}"`)].join(", ");
  async function copy() {
    try { await navigator.clipboard.writeText(`${theme}: ${line}`); setMessage("Copied. Paste it to Claude to keep it."); } catch { setMessage("It couldn’t be copied on this device."); }
  }
  return (
    <div className="mx-auto w-full max-w-2xl">
      <PageHeader title="Theme lab" back={{ href: "/admin", label: "Back to Admin" }}>
        <SegmentedTabs size="sm" value={dark ? "night" : "day"} onValueChange={v => setDark(v === "night")} options={[{ value: "day", label: "Day" }, { value: "night", label: "Night" }]} />
      </PageHeader>
      <div className="space-y-4">
        <p className="text-sm text-text-muted">Only you see this, on this device. A dot marks what the theme has now.</p>
        <Sample />
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-text">Colors</h2>
          <Select aria-label="Theme" value={theme} onChange={e => { setMessage(""); choose(e.target.value); }}>
            {catalog.map(c => <optgroup key={c.name} label={c.name}>{c.themes.map(t => <option key={t.name} value={t.name}>{displayName(t.name)}</option>)}</optgroup>)}
          </Select>
        </section>
        <Choices title="Layout" explain={LAYOUTS[now.layout]}>
          {LAYOUT_KEYS.map(l => <Choice key={l} on={now.layout === l} own={form.layout === l} onClick={() => set("layout", l)}>{l}. {layoutName(l)}</Choice>)}
        </Choices>
        {PARTS.map(part => {
          const value = now[part] ?? plain(part), all = FINISHES[part] as Record<string, string>;
          // These two need drawings or a color that only some themes have.
          const possible = Object.keys(all).filter(c => c !== "picture" || form.bar === "picture").filter(c => c !== "glow" || form.light.glow);
          return (
            <Choices key={part} title={PART_NAMES[part]} explain={all[value]!.replaceAll("`", "")}>
              {possible.map(c => <Choice key={c} on={value === c} own={(form[part] ?? plain(part)) === c} onClick={() => set(part, c)}>{c[0]!.toUpperCase() + c.slice(1)}</Choice>)}
            </Choices>
          );
        })}
        <Card className="space-y-3 p-4">
          <p className="break-words font-mono text-sm text-text">{line}</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void copy()}>Copy this design</Button>
            {changed && <Button variant="secondary" onClick={() => { setMessage(""); tryDesign(undefined); }}>Undo my changes</Button>}
            <Link href="/goals" className="inline-flex min-h-12 items-center px-2 font-semibold text-brand">See it in the app</Link>
          </div>
          {message && <p role="status" className="text-sm font-semibold text-text">{message}</p>}
        </Card>
      </div>
    </div>
  );
}

function Choices({ title, explain, children }: { title: string; explain: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-base font-bold text-text">{title}</h2>
      <p className="text-sm text-text-muted">{explain}</p>
      <div role="group" aria-label={title} className="mt-2 flex flex-wrap gap-2">{children}</div>
    </section>
  );
}
/** The dot marks what the theme has now. */
function Choice({ on, own, onClick, children }: { on: boolean; own: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cn("inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold", on ? "border-brand bg-brand-soft text-text" : "border-line bg-surface text-text-muted")}>
      {children}{own && <span className="h-1.5 w-1.5 rounded-full bg-info" title="The theme's own"><span className="sr-only"> (the theme’s own)</span></span>}
    </button>
  );
}

/** One of everything a design can change. It stays in view while you scroll through the choices. */
function Sample() {
  const [tab, setTab] = useState("one"), [done, setDone] = useState(true);
  return (
    <div className="sticky top-14 z-20 md:top-20">
      <Card className="space-y-3 p-3 shadow-soft">
        <div className="flex items-center justify-between gap-2">
          <SegmentedTabs size="sm" value={tab} onValueChange={setTab} options={[{ value: "one", label: "Chosen" }, { value: "two", label: "Tab" }]} />
          <span className="flex items-center gap-1.5 text-sm font-bold text-info"><Clock className="h-4 w-4" aria-hidden="true" />4:16pm</span>
        </div>
        <ProgressBar className="h-2" percent={60} label="Sample" />
        <div className="flex items-center gap-3">
          <Checkbox checked={done} onChange={() => setDone(!done)} aria-label="Sample checkmark" />
          <span className="min-w-0 flex-1 text-sm font-semibold text-text">Shacharis <span className="ml-1 rounded-full bg-info-soft px-2 py-0.5 text-xs text-info">15 days</span></span>
          <Button size="sm"><Check className="mr-1 h-4 w-4" aria-hidden="true" />Save</Button>
          <button type="button" aria-label="Sample + button" className="beseder-add flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand text-onBrand shadow-lg"><Plus className="h-6 w-6" aria-hidden="true" /></button>
        </div>
      </Card>
    </div>
  );
}
