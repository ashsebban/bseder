"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Copy, Plus, Undo2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress-bar";
import { displayName, ThemeArt, useDesign } from "@/features/settings/components/appearance-editor";
import { catalogThemes } from "@/features/settings/content/themes";
import { designOf } from "@/features/settings/lib/design";
import { blendShades, contrast, themeTokens, tinted, unreadable } from "@/features/settings/lib/theme-tokens";
import { cn } from "@/lib/cn";
import { build, type Blend, type Color, type Form, type Theme } from "../../../themes/define";
import { canUse, FINISHES, plain, type Layout, type Pair, type TryOut } from "../../../themes/menu";
import { askClaude, describe, REQUESTS, type RequestName } from "../lib/ask-claude";
import { closeBuilder } from "../lib/builder-open";
import { pictureFiles, readPicture, setsFromPicture } from "../lib/picture-colors";

const TABS = { theme: "Theme", colors: "Colors", button: "Buttons", add: "+ button", shape: "+ shape", bar: "Progress bars", size: "Bar size", tick: "Checkmarks", fill: "Second color", card: "Cards", corners: "Corners", page: "Page", blend: "Blend", ask: "Ask Claude" } as const;
type Tab = keyof typeof TABS;
/** Every page has its own header, and the builder with it, so what was open is kept here. */
let lastTab: Tab = "theme";
const draft = { wants: [] as RequestName[], words: "" };
/** Where the two colors go, in a few words, and what that looks like. `LAYOUTS` in menu.ts says it for the people who draw themes. */
const PLACES: Record<Layout, [name: string, looks: string]> = {
  2: ["Normal", "One color on buttons, the other on the menu and times."], 5: ["Swapped", "The two colors trade places."],
  3: ["Tinted page", "The page takes on the button color."], 4: ["Tinted cards", "The cards take on the menu color."], 1: ["One color", "The button color does everything."],
};
const round = "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";

/** Sits over the app, so the page you are on is the preview. Changes are on this device only, until they are undone or another theme is chosen. */
export function ThemeBuilder() {
  const { theme, tryOut = {}, dark, choose, tryDesign } = useDesign();
  const [tab, setTab] = useState<Tab>(lastTab), [small, setSmall] = useState(false), [message, setMessage] = useState("");
  const at = Math.max(0, catalogThemes.findIndex(t => t.name === theme)), form = catalogThemes[at]!.form, mode = dark ? "dark" as const : "light" as const;
  const changes = Object.keys(tryOut).length, panel = useRef<HTMLElement>(null);
  // The page and the + make room for it, so nothing is stuck underneath.
  useLayoutEffect(() => {
    const el = panel.current, root = document.documentElement;
    if (!el) return;
    const fit = () => { root.style.setProperty("--builder-height", el.offsetHeight + "px"); document.body.style.paddingBottom = el.offsetHeight + "px"; };
    const watch = new ResizeObserver(fit); watch.observe(el); fit();
    return () => { watch.disconnect(); root.style.removeProperty("--builder-height"); document.body.style.paddingBottom = ""; };
  }, []);
  useEffect(() => { if (!message) return; const t = setTimeout(() => setMessage(""), 4000); return () => clearTimeout(t); }, [message]);
  // The theme's own choice isn't a change, so picking it again takes it off the list.
  const set = (part: string, value: unknown, own: unknown) => {
    const next: Record<string, unknown> = { ...tryOut, [part]: value };
    if (JSON.stringify(value) === JSON.stringify(own)) delete next[part];
    tryDesign(Object.keys(next).length ? next as TryOut : undefined);
  };
  const setBlend = (colors: Blend | false) => {
    const next = { ...tryOut.blend, [mode]: colors };
    if (JSON.stringify(colors || undefined) === JSON.stringify(form[mode].blend)) delete next[mode];
    set("blend", Object.keys(next).length ? next : undefined, undefined);
  };
  const setColors = (pair: Pair | undefined) => {
    const next = { ...tryOut.colors, [mode]: pair };
    if (!pair) delete next[mode];
    set("colors", Object.keys(next).length ? next : undefined, undefined);
  };
  const step = (by: number) => choose(catalogThemes[(at + by + catalogThemes.length) % catalogThemes.length]!.name);
  async function copy() {
    try { await navigator.clipboard.writeText(describe(form, tryOut)); setMessage("Copied. Paste it to Claude to keep it."); } catch { setMessage("It couldn’t be copied on this device."); }
  }
  return (
    <section ref={panel} aria-label="Theme builder" className="fixed inset-x-0 bottom-[calc(61px+env(safe-area-inset-bottom))] z-[42] rounded-t-2xl border-t border-line bg-surface text-text shadow-[0_-8px_28px_rgb(var(--color-shadow)/.16)] md:bottom-4 md:left-auto md:right-4 md:w-[440px] md:rounded-2xl md:border">
      <div className="flex items-center gap-1 px-2 py-1">
        <button type="button" aria-label="Previous theme" className={round} onClick={() => step(-1)}><ChevronLeft className="h-5 w-5" /></button>
        <p className="min-w-0 flex-1 text-center"><span className="block truncate text-sm font-bold">{displayName(theme)}</span><span role="status" className="block truncate text-[11px] text-text-muted">{message || (changes ? `${changes} ${changes === 1 ? "change" : "changes"}, only on this device` : dark ? "By night" : "By day")}</span></p>
        <button type="button" aria-label="Next theme" className={round} onClick={() => step(1)}><ChevronRight className="h-5 w-5" /></button>
        <span className="mx-1 h-6 w-px bg-line" />
        <button type="button" aria-label={small ? "Show the choices" : "Hide the choices"} aria-expanded={!small} className={round} onClick={() => setSmall(!small)}>{small ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}</button>
        <button type="button" aria-label="Close the theme builder" className={round} onClick={closeBuilder}><X className="h-5 w-5" /></button>
      </div>
      {!small && <>
        <Row label="What to change" className="gap-1 border-b border-line px-3">
          {(Object.keys(TABS) as Tab[]).map(t => (
            <button key={t} type="button" aria-pressed={tab === t} onClick={() => { lastTab = t; setTab(t); }} className={cn("relative min-h-11 shrink-0 whitespace-nowrap border-b-2 px-2 text-sm font-semibold", tab === t ? "border-brand text-text" : "border-transparent text-text-muted")}>
              {TABS[t]}{(t in tryOut || (t === "colors" && tryOut.layout)) && <span className="absolute right-0 top-2 h-1.5 w-1.5 rounded-full bg-info"><span className="sr-only"> (changed)</span></span>}
            </button>
          ))}
        </Row>
        <div className="min-h-[128px] py-3">
          {tab === "theme" ? (
            <Row key="theme" label="Themes" follow={theme} className="gap-2 px-3">
              {catalogThemes.map(t => <Choice key={t.name} on={t.name === theme} label={displayName(t.name)} onClick={() => choose(t.name)}><span className="block h-full w-full overflow-hidden rounded-lg"><ThemeArt theme={t} dark={dark} height={64} variant="tile" /></span></Choice>)}
            </Row>
          ) : tab === "colors" ? <ColorChoices key={theme + mode} theme={catalogThemes[at]!} tryOut={tryOut} dark={dark} onChange={setColors} onPlace={l => set("layout", l, form.layout)} />
          : tab === "ask" ? <AskClaude theme={catalogThemes[at]!} tryOut={tryOut} dark={dark} />
          : tab === "blend" ? <BlendChoices key={mode} form={form} tryOut={tryOut} dark={dark} onChange={setBlend} /> : (
            <Row key={tab} label={TABS[tab]} className="gap-2 px-3">
              {/* These two need drawings or a color that only some themes have. */}
              {Object.keys(FINISHES[tab]).filter(c => canUse(form, tab, c)).filter(c => c !== "glow" || form.light.glow).map(c => (
                <Choice key={c} on={(tryOut[tab] ?? form[tab] ?? plain(tab)) === c} label={c === "picture" && form.pair && tab !== "bar" ? "Picture 1" : c === "picture2" ? "Picture 2" : c[0]!.toUpperCase() + c.slice(1)} onClick={() => set(tab, c, form[tab] ?? plain(tab))}><Sample form={form} tryOut={{ ...tryOut, [tab]: c }} dark={dark} part={tab} /></Choice>
              ))}
            </Row>
          )}
        </div>
        {changes > 0 && tab !== "ask" && <div className="flex gap-2 px-3 pb-3">
          <Button size="sm" variant="secondary" className="flex-1" onClick={() => tryDesign(undefined)}><Undo2 className="mr-1.5 h-4 w-4" aria-hidden="true" />Undo all</Button>
          <Button size="sm" className="flex-1" onClick={() => void copy()}><Copy className="mr-1.5 h-4 w-4" aria-hidden="true" />Copy design</Button>
        </div>}
      </>}
    </section>
  );
}

/** Slides sideways, and starts with the chosen one in view. `follow`: and again whenever this changes. */
function Row({ label, follow, className, children }: { label: string; follow?: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const row = ref.current, on = row?.querySelector<HTMLElement>('[aria-pressed="true"]'); if (row && on) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2; }, [follow]);
  return <div ref={ref} role="group" aria-label={label} className={cn("relative flex overflow-x-auto overscroll-x-contain [scrollbar-width:none]", className)}>{children}</div>;
}
function Choice({ on, label, onClick, children }: { on: boolean; label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className="w-[92px] shrink-0 text-left focus-visible:outline-none">
      <span className={cn("block h-[72px] overflow-hidden rounded-xl border-2 p-0.5", on ? "border-brand" : "border-line")}>{children}</span>
      <span className={cn("mt-1 block truncate text-center text-xs font-semibold", on ? "text-text" : "text-text-muted")}>{label}</span>
    </button>
  );
}

/** A little piece of the app in another design. It uses the app's own styles (`.theme-sample` in finishes.css), so it can't be out of date. */
function Sample({ form, tryOut, dark, part }: { form: Form; tryOut: TryOut; dark: boolean; part: Exclude<Tab, "theme" | "ask"> }) {
  const key = JSON.stringify(tryOut);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` is the design, spelled out.
  const { names, values } = useMemo(() => designOf(build(form, tryOut), dark), [form, key, dark]);
  const style = Object.fromEntries(Object.entries(values).map(([name, value]) => [name, value ?? "initial"])) as CSSProperties;
  const scene = part === "button" ? <span className="theme-active flex h-9 w-16 items-center justify-center rounded-lg text-xs font-bold">Save</span>
    : part === "add" || part === "shape" ? <span className={cn("beseder-add flex h-11 w-11 items-center justify-center rounded-2xl", "theme-active")}><Plus className="h-6 w-6" /></span>
    : part === "bar" || part === "size" ? <span className="w-full px-2"><ProgressBar className="h-2" percent={65} /></span>
    : part === "tick" ? <>{(tryOut.tick === "both" ? [0, 1] : [0]).map(i => <span key={i} data-row className={tryOut.tick === "both" ? "mx-1.5" : undefined}><span className={cn("flex items-center justify-center rounded-full border-2 border-success bg-success text-onSuccess", tryOut.tick === "both" ? "h-6 w-6" : "h-8 w-8")}><Check className="h-4 w-4" strokeWidth={3} /></span></span>)}</>
    : part === "fill" ? <span className="h-7 w-16 rounded-lg bg-progress" />
    : part === "card" ? <span className="block h-11 w-16 rounded-xl border border-line bg-surface" />
    : part === "corners" ? <span className="flex h-12 w-16 items-end rounded-xl border border-line bg-surface p-1.5"><span className="theme-active h-5 w-full rounded-lg" /></span>
    : part === "blend" || part === "colors" ? <span className="flex w-full flex-col gap-1 px-1.5"><span className="theme-active h-3 w-8 rounded" /><span className="flex flex-col gap-1.5 rounded-lg border border-line bg-surface p-1.5"><span className="h-1 w-10 rounded bg-text/70" /><ProgressBar className="!h-1" percent={60} /></span></span>
    : null;
  return (
    <span aria-hidden="true" {...names} data-tip={undefined} style={style} className="theme-sample block h-full overflow-hidden rounded-lg">
      <span className="theme-sample-blend block h-full"><span className={cn("flex h-full !min-h-0 items-center justify-center", part === "page" || part === "blend" || part === "colors" || part === "card" || part === "corners" ? "min-h-screen bg-canvas" : "bg-surface")}>{scene}</span></span>
    </span>
  );
}

function Swatch({ label, value, onChange }: { label: string; value: string; onChange: (color: string) => void }) {
  return <input type="color" aria-label={label} value={value} onChange={e => onChange(e.target.value)} className="h-11 w-11 shrink-0 cursor-pointer appearance-none overflow-hidden rounded-full border-2 border-line bg-transparent p-0 [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:border-0" />;
}

/** The two colors, for day or for night, whichever is on: the theme's own, three sets from its header picture, or any two. Then where they go. */
function ColorChoices({ theme, tryOut, dark, onChange, onPlace }: { theme: Theme; tryOut: TryOut; dark: boolean; onChange: (pair: Pair | undefined) => void; onPlace: (layout: Layout) => void }) {
  const { form } = theme, mode = dark ? "dark" as const : "light" as const, p = form[mode], picked = tryOut.colors?.[mode], now = picked ?? { main: p.main, second: p.second }, place = tryOut.layout ?? form.layout;
  const art = useRef<HTMLSpanElement>(null), [sets, setSets] = useState<Pair[]>();
  useEffect(() => {
    let here = true;
    const tile = art.current?.firstElementChild;
    if (tile) readPicture(tile).then(pixels => setsFromPicture(pixels, p.card, dark), () => []).then(found => { if (here) setSets(found); });
    return () => { here = false; };
  }, [p.card, dark]);
  const t = build(form, tryOut), tokens = themeTokens(t[mode], dark, t.change?.[mode], t.know?.[mode], t.behind?.[mode]), faint = !!picked && (contrast(now.main, p.card) < 2.4 || unreadable(tokens).length > 0);
  const change = (part: keyof Pair, color: string) => onChange({ ...now, [part]: color.toUpperCase() });
  const sample = (pair: Pair | undefined) => <Sample form={form} tryOut={{ ...tryOut, colors: { ...tryOut.colors, [mode]: pair } }} dark={dark} part="colors" />;
  return (
    <div>
      <Row label="Colors" className="gap-2 px-3">
        <Choice on={!picked} label="Its own" onClick={() => onChange(undefined)}>{sample(undefined)}</Choice>
        {sets?.map((pair, i) => <Choice key={pair.main + pair.second} on={picked?.main === pair.main && picked.second === pair.second} label={`Picture ${i + 1}`} onClick={() => onChange(pair)}>{sample(pair)}</Choice>)}
        {theme.art && <span ref={art} className="block h-[72px] w-[92px] shrink-0 overflow-hidden rounded-xl"><ThemeArt theme={theme} dark={dark} height={72} variant="tile" /></span>}
      </Row>
      <div className="mt-2 flex items-center gap-2 px-3 text-xs font-semibold leading-tight text-text-muted">
        <Swatch label="Button color" value={now.main} onChange={c => change("main", c)} /><span>Buttons<br />and links</span>
        {now.second && place !== 1 && <><span className="w-1" /><Swatch label="Menu color" value={now.second} onChange={c => change("second", c)} /><span>Menu<br />and times</span></>}
        <span className="ml-auto text-right font-normal">{dark ? "Changes night only" : "Changes day only"}</span>
      </div>
      {now.second && <>
        <Row label="Where the colors go" className="mt-2 gap-2 px-3">
          {([2, 5, 3, 4] as const).map(l => <button key={l} type="button" aria-pressed={place === l} onClick={() => onPlace(l)} className={cn("min-h-11 shrink-0 whitespace-nowrap rounded-lg border px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", place === l ? "border-brand bg-brand-soft text-text" : "border-line text-text-muted")}>{PLACES[l][0]}</button>)}
        </Row>
        <p className="mt-1 px-3 text-xs text-text-muted">{PLACES[place][1]}</p>
      </>}
      {theme.art && sets?.length === 0 && <p className="mt-2 px-3 text-xs text-text-muted">There were no colors to take from this picture.</p>}
      {faint && <p role="alert" className="mt-2 px-3 text-xs font-semibold text-warning">{dark ? "This button color is hard to see at night. Try a lighter one." : "This button color is hard to see on a card. Try a deeper one."}</p>}
    </div>
  );
}

/** For what the choices here can't do: a request to paste to Claude, which says which theme it is and what was changed. */
function AskClaude({ theme, tryOut, dark }: { theme: Theme; tryOut: TryOut; dark: boolean }) {
  const [wants, setWants] = useState(draft.wants), [words, setWords] = useState(draft.words), [message, setMessage] = useState(""), art = useRef<HTMLSpanElement>(null);
  const ready = wants.length > 0 || words.trim() !== "";
  const toggle = (name: RequestName) => { draft.wants = wants.includes(name) ? wants.filter(w => w !== name) : [...wants, name]; setWants(draft.wants); setMessage(""); };
  async function copy() {
    const tile = art.current?.firstElementChild, files = tile && theme.art ? pictureFiles(tile).filter(f => !f.startsWith("data:")) : [];
    try { await navigator.clipboard.writeText(askClaude({ form: theme.form, tryOut, dark, wants, words, art: files })); setMessage("Copied. Paste it to Claude."); } catch { setMessage("It couldn’t be copied on this device."); }
  }
  return (
    <div className="px-3">
      <Row label="Quick requests" className="-mx-3 gap-2 px-3">
        {(Object.keys(REQUESTS) as RequestName[]).filter(name => theme.art || (name !== "colors" && name !== "picture")).map(name => (
          <button key={name} type="button" aria-pressed={wants.includes(name)} onClick={() => toggle(name)} className={cn("flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", wants.includes(name) ? "border-brand bg-brand-soft text-text" : "border-line text-text-muted")}>
            {wants.includes(name) && <Check className="h-4 w-4" aria-hidden="true" />}{REQUESTS[name].label}
          </button>
        ))}
      </Row>
      <textarea aria-label="In your own words" placeholder="Or say it in your own words" rows={2} value={words} onChange={e => { draft.words = e.target.value; setWords(e.target.value); setMessage(""); }} className="mt-2 block w-full resize-none rounded-lg border border-line-strong bg-surface px-3 py-2 text-base text-text placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand" />
      <div className="mt-2 flex items-center gap-3">
        <p role="status" className="min-w-0 flex-1 text-xs text-text-muted">{message || "It adds the theme, day or night, your changes and the files."}</p>
        <Button size="sm" disabled={!ready} onClick={() => void copy()}><Copy className="mr-1.5 h-4 w-4" aria-hidden="true" />Copy request</Button>
      </div>
      <span ref={art} hidden><ThemeArt theme={theme} dark={dark} height={1} variant="tile" /></span>
    </div>
  );
}

/** Two or three colors behind the page, for day or for night, whichever is on. Off unless the theme has one. */
function BlendChoices({ form, tryOut, dark, onChange }: { form: Form; tryOut: TryOut; dark: boolean; onChange: (colors: Blend | false) => void }) {
  const mode = dark ? "dark" as const : "light" as const, p = form[mode], tried = tryOut.blend?.[mode], now = tried === false ? undefined : tried ?? p.blend;
  // Somewhere to start: the theme's own two colors, as pale as a page, or as deep at night.
  const start = p.blend ?? [tinted(p.second ?? p.main, dark ? 0.31 : 0.9, 0.08), p.page, tinted(p.main, dark ? 0.31 : 0.9, 0.08)] as Color[] as unknown as Blend;
  const t = build(form, tryOut), hard = now && unreadable(themeTokens(t[mode], dark, t.change?.[mode], t.know?.[mode], t.behind?.[mode]), blendShades(now)).length > 0;
  const change = (i: number, color: string) => { if (now) onChange(now.map((c, at) => at === i ? color.toUpperCase() : c) as unknown as Blend); };
  return (
    <div className="px-3">
      <div className="flex items-start gap-2">
        <Choice on={!now} label="Off" onClick={() => onChange(false)}><Sample form={form} tryOut={{ ...tryOut, blend: { ...tryOut.blend, [mode]: false } }} dark={dark} part="blend" /></Choice>
        <Choice on={!!now} label="On" onClick={() => { if (!now) onChange(start); }}><Sample form={form} tryOut={{ ...tryOut, blend: { ...tryOut.blend, [mode]: now ?? start } }} dark={dark} part="blend" /></Choice>
        {now && <div className="min-w-0 flex-1 pl-1">
          <p className="text-xs font-semibold text-text-muted">{dark ? "Night colors" : "Day colors"}</p>
          <div className="mt-1 flex items-center gap-2">
            {now.map((color, i) => <Swatch key={i} label={`${["First", "Second", "Third"][i]} color`} value={color} onChange={c => change(i, c)} />)}
          </div>
          <button type="button" className="min-h-9 text-xs font-semibold text-brand" onClick={() => onChange(now.length === 3 ? [now[0], now[2]!] : [now[0], start[1], now[1]])}>{now.length === 3 ? "Use only two" : "Add a third"}</button>
        </div>}
      </div>
      {hard && <p role="alert" className="mt-2 text-xs font-semibold text-warning">Some words are hard to read on this. Colors closer to each other work better.</p>}
    </div>
  );
}
