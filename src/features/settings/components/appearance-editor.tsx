"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, Moon, Sun, Monitor } from "lucide-react";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { catalog, catalogThemes, type Collection, type Theme } from "../content/themes";
import { rememberAppearancePaint } from "../lib/appearance-paint";
import { cssColors, themeTokens } from "../lib/theme-tokens";
import { build, FINISH_ATTRIBUTES, TOUCHES } from "../../../themes/define";
import { onMenu, type TryOut } from "../../../themes/menu";
import { SettingsChoice, SettingsGroup, SettingsLink } from "./settings-fields";

const legacy: Record<string,string> = {"Ohr & Choshech":"Day & Night",Daisy:"Cherry Blossom Lake",Rose:"Rose Garden",Lavender:"Lavender Hills","Grape & Olive":"Vineyard","Pomegranate & Date":"Orchard",Shoham:"Atzei Shittim","Heaven & Earth":"Earth & Heaven",Blue:"Default Blue",Green:"Default Green",Purple:"Default Purple",Onyx:"Default Black","Beseder Default":"Default Blue",Blossom:"Rose Garden",Evergreen:"Default Green",Eden:"Default Green",Bareket:"Default Green",Shesh:"Malchus",Ocean:"Techelet","Arba Minim":"Sukkos",Pomegranate:"Apple & Honey",Sefarim:"Kiddush",Champagne:"Matza","Shabbos Queen":"Shabbos Candles",Midnight:"Day & Night",Moonlight:"Day & Night","Sunrise, Sunset":"Sunrise & Sunset",Bougainvillea:"Choco B\'Sakit",Shuk:"Choco B\'Sakit","Cherry Blossom":"Cherry Blossom Lake",Opal:"Tulip Fields",Peony:"Tulip Fields",Wheat:"Wheat & Barley",Barley:"Wheat & Barley",Grape:"Vineyard",Olive:"Vineyard",Date:"Orchard","Grape & Pomegranate":"Vineyard","Olive & Date":"Orchard"};
type Mode = "light" | "dark" | "system";
/** `tryOut` is a design being tried in the theme lab, on this device only. Choosing another theme ends it. */
type Preference = { theme: string; mode: Mode; tryOut?: TryOut };
const key = "beseder.appearance.v1";
const defaults: Preference = {theme:"Default Blue",mode:"light"};
let sessionPreference: Preference | undefined;
function read(): Preference {
 if(sessionPreference) return sessionPreference;
 try { const p=JSON.parse(localStorage.getItem(key)||"null"); const theme=typeof p?.theme==="string"?(Object.prototype.hasOwnProperty.call(legacy,p.theme)?legacy[p.theme]:p.theme):""; const known=catalogThemes.some(t=>t.name===theme),tryOut=known?onMenu(p?.tryOut):undefined; return {theme:known?theme:"Default Blue",mode:["light","dark","system"].includes(p?.mode)?p.mode:"light",...(tryOut&&{tryOut})}; } catch {return defaults;}
}
export const themes=catalogThemes.map(t=>[t.name,t.light[2],t.dark[2],t.light[0],t.dark[0]] as const);
const eventName="beseder:appearance";
const resolvedDark=(p:Preference)=>p.mode==="dark"||(p.mode==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);
// Switching the same theme between day and night fades slowly (src/themes/day-night.css). Everything else changes at once, and so does
// a browser that can't fade, someone who asked for less motion, or a switch made with a sheet open on top of the header.
let fading:Preference|undefined;
function apply(p:Preference){
 if(fading){fading=p;return;}
 const root=document.documentElement;
 if(!document.startViewTransition||document.hidden||!root.dataset.appearance||root.dataset.theme!==p.theme.toLowerCase()||root.dataset.appearance===(resolvedDark(p)?"dark":"light")
  ||window.matchMedia("(prefers-reduced-motion: reduce)").matches||document.querySelector(':is([role="dialog"],[role="menu"]):not([inert],[aria-hidden="true"])')){paint(p);return;}
 fading=p;
 const fade=document.startViewTransition(()=>{const latest=fading??p;fading=undefined;paint(latest);});
 fade.ready.catch(()=>{}); // Tapped again before it started: the look is still applied.
}
// Works out the theme's colors, then saves the result so the next visit can paint it before any JavaScript loads.
function paint(p:Preference){
 const chosen=catalogThemes.find(t=>t.name===p.theme)??catalogThemes[0]!,theme=p.tryOut?build(chosen.form,p.tryOut):chosen,dark=resolvedDark(p),mode=dark?"dark":"light";
 const root=document.documentElement,name=theme.name.toLowerCase();
 // The sun and moon only slide when the same theme changes between light and dark.
 if(root.dataset.theme!==name||!root.dataset.appearance)delete root.dataset.celestialMotion;
 else if(root.dataset.appearance!==mode)root.dataset.celestialMotion="on";
 if(theme.art)root.dataset.themeArt="custom";else delete root.dataset.themeArt;
 root.dataset.colorRoles="balanced";root.dataset.appearance=mode;root.dataset.theme=name;
 for(const [css,value] of Object.entries(cssColors(themeTokens(theme[mode],dark,theme.change?.[mode],theme.know?.[mode]),dark)))root.style.setProperty("--color-"+css,value);
 // The last theme's gradient or counter must not stay behind, so a missing one is cleared.
 for(const name of TOUCHES){const value=theme.touches?.[mode][name];if(value)root.style.setProperty(name,value);else root.style.removeProperty(name);}
 for(const part of FINISH_ATTRIBUTES){const value=theme.finishes[part];if(value)root.setAttribute("data-"+part,value);else root.removeAttribute("data-"+part);}
 rememberAppearancePaint(p.mode,dark);
}
function save(change:Preference){
 const {tryOut,...rest}=change,next:Preference=tryOut&&read().theme===change.theme?change:rest;
 sessionPreference=next;
 apply(next);
 let persisted=true;
 try{localStorage.setItem(key,JSON.stringify(next));sessionPreference=undefined;}catch{persisted=false;}
 window.dispatchEvent(new Event(eventName));
 return persisted;
}
function subscribe(sync:()=>void){
 const media=window.matchMedia("(prefers-color-scheme: dark)");
 const storage=(e:StorageEvent)=>{if(e.key===key||e.key===null){sessionPreference=undefined;sync();}};
 window.addEventListener(eventName,sync);window.addEventListener("storage",storage);media.addEventListener("change",sync);
 return()=>{window.removeEventListener(eventName,sync);window.removeEventListener("storage",storage);media.removeEventListener("change",sync);};
}
export function cycleAppearanceTheme(direction: -1 | 1){
 const p=read();
 const collection=catalog.find(c=>c.themes.some(t=>t.name===p.theme));
 if(!collection || collection.themes.length<2)return;
 const index=collection.themes.findIndex(t=>t.name===p.theme);
 const next=collection.themes[(index+direction+collection.themes.length)%collection.themes.length];
 save({...p,theme:next.name});
}
export function AppearanceInitializer(){
 // A layout effect runs before the browser paints, so a stale saved look is corrected without a visible change.
 useLayoutEffect(()=>{const sync=()=>apply(read());sync();return subscribe(sync);},[]);
 return null;
}
export function AppearanceModeToggle(){
 const [dark,setDark]=useState(false);
 useEffect(()=>{const sync=()=>setDark(resolvedDark(read()));sync();return subscribe(sync);},[]);
 const [choosing,setChoosing]=useState(false);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null),held=useRef(false);
 const stop=()=>{if(timer.current)clearTimeout(timer.current);timer.current=null;};
 useEffect(()=>stop,[]);
 const label=dark?"Switch to light mode":"Switch to dark mode";
 return <><button type="button" aria-label={label} title={label+" (hold for themes)"} aria-haspopup="dialog"
  onPointerDown={e=>{if(e.button!==0)return;held.current=false;stop();timer.current=setTimeout(()=>{held.current=true;setChoosing(true);},500);}}
  onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={e=>e.preventDefault()}
  onClick={()=>{if(held.current){held.current=false;return;}const p=read();save({...p,mode:resolvedDark(p)?"light":"dark"});}} className="inline-flex h-11 w-11 shrink-0 touch-manipulation select-none items-center justify-center rounded-full border border-line bg-surface text-text transition-colors [-webkit-touch-callout:none] hover:bg-surfaceMuted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
 {dark?<Sun className="h-5 w-5" aria-hidden="true"/>:<Moon className="h-5 w-5" aria-hidden="true"/>}
 </button>
 <ResponsiveDialog open={choosing} onClose={()=>{held.current=false;setChoosing(false);}} title="Appearance" panelClassName="sm:max-w-[640px]"><AppearanceEditor/></ResponsiveDialog></>;
}
/** For the theme lab: what is on now, and how to change it. */
export function useThemeLab(){
 const {p,previewDark}=useAppearance();
 return {theme:p.theme,tryOut:p.tryOut,dark:previewDark,
  choose:(theme:string)=>{save({...read(),theme});},setDark:(dark:boolean)=>{save({...read(),mode:dark?"dark":"light"});},
  tryDesign:(tryOut?:TryOut)=>{save({...read(),tryOut});}};
}
export const displayName=(name:string)=>name==="Day & Night"?"Sun & Moon":name==="Vineyard"?"Grapes & Olives":name==="Orchard"?"Pomegranates & Dates":name;
/* Gallery art is static and uses the theme's actual scene assets. Its own
   selector class keeps legacy miniature-header sizing from distorting cards. */
function ThemeArt({theme,dark,height,variant="current"}:{theme:Theme;dark:boolean;height:number;variant?:"tile"|"current"}){
 const [bg,surface,primary,accent]=dark?theme.dark:theme.light;
 const fallback=!theme.art?`linear-gradient(135deg, ${bg} 0 52%, ${surface} 52% 70%, ${primary} 70% 100%)`:`radial-gradient(120% 90% at 85% 10%, ${accent}cc, transparent 60%), radial-gradient(90% 80% at 10% 100%, ${bg}, transparent 70%), linear-gradient(135deg, ${primary}, ${accent})`;
 return <span data-preview-theme={theme.name.toLowerCase()} data-preview-mode={dark?"dark":"light"} data-gallery-variant={variant} className="beseder-gallery-art" style={{["--gallery-fallback" as string]:fallback,["--gallery-art-height" as string]:height+"px"}} aria-hidden="true"/>;
}
function ThemeCard({theme,dark,selected,onSelect}:{theme:Theme;dark:boolean;selected:boolean;onSelect:()=>void}){
 return <button type="button" aria-pressed={selected} aria-label={displayName(theme.name)} data-selected={selected||undefined} onClick={onSelect}
  className="beseder-gallery-card flex w-[46%] flex-col justify-start min-w-[156px] max-w-48 shrink-0 snap-start text-left">
  <span className="beseder-gallery-frame">
   <ThemeArt theme={theme} dark={dark} height={88} variant="tile"/>
  </span>
  <span className="mt-1.5 flex items-start justify-between gap-1 px-1">
   <span className="min-w-0 text-sm font-semibold leading-snug">{displayName(theme.name)}</span>
   <span className="beseder-gallery-selection" aria-hidden="true"><Check className="h-3.5 w-3.5" strokeWidth={3}/></span>
  </span>
  <span className="mt-0.5 block px-1 text-[11px] leading-snug text-text-muted line-clamp-2">{theme.description}</span>
 </button>;
}
function ThemeRow({collection,free,dark,current,onSelect}:{collection:Collection;free:boolean;dark:boolean;current:string;onSelect:(name:string)=>void}){
 const row=useRef<HTMLDivElement>(null);
 // Bring the current theme into view inside its row, without moving the page.
 useEffect(()=>{
  const el=row.current;
  if(!el)return;
  const reveal=()=>{
   if(el.scrollWidth<=el.clientWidth+1){el.scrollLeft=0;return;}
   const card=el.querySelector<HTMLElement>('[aria-pressed="true"]');
   if(!card)return;
   const rowRect=el.getBoundingClientRect(),cardRect=card.getBoundingClientRect();
   if(cardRect.left<rowRect.left+12||cardRect.right>rowRect.right-12){
    el.scrollLeft=Math.max(0,el.scrollLeft+cardRect.left-rowRect.left-16);
   }
  };
  reveal();
  let width=el.clientWidth;
  const observer=new ResizeObserver(()=>{
   if(el.clientWidth!==width){width=el.clientWidth;reveal();}
  });
  observer.observe(el);
  return()=>observer.disconnect();
 },[current]);
 return <section className="beseder-gallery-collection" data-setting-label={collection.name} aria-label={collection.name}>
  <div className="flex items-baseline justify-between gap-3 px-1"><h4 className="text-sm font-semibold">{collection.name}{collection.themes.some(t=>t.name===current)&&<Check className="beseder-gallery-collection-check ml-1 inline h-4 w-4" aria-label="Contains current theme"/>}</h4><span className="shrink-0 text-[11px] text-text-muted">{collection.themes.length} {collection.themes.length===1?"theme":"themes"}{free?" · Free":""}</span></div>
  <p className="mt-0.5 px-1 text-xs text-text-muted">{collection.description}</p>
  <div ref={row} className="beseder-gallery-row -mx-4 mt-2 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
   {collection.themes.map(t=><ThemeCard key={t.name} theme={t} dark={dark} selected={t.name===current} onSelect={()=>onSelect(t.name)}/>)}
  </div>
 </section>;
}
function useAppearance(){
 const [p,setP]=useState<Preference>(defaults);
 const [previewDark,setPreviewDark]=useState(false);
 useEffect(()=>{setP(read());return subscribe(()=>setP(read()));},[]);
 // Previews always match the app's own light or dark look, however it was changed
 // (these settings, the moon button in the header, or the device in System mode).
 useEffect(()=>{const root=document.documentElement,sync=()=>setPreviewDark(root.dataset.appearance==="dark");sync();const observer=new MutationObserver(sync);observer.observe(root,{attributes:true,attributeFilter:["data-appearance"]});return()=>observer.disconnect();},[]);
 return {p,previewDark};
}
export function useThemeName(){return displayName(useAppearance().p.theme);}
/** The Settings page: two lines, with the themes in a sheet of their own. */
export function AppearanceSettings(){
 const {p,previewDark}=useAppearance();
 const [choosing,setChoosing]=useState(false);
 const active=catalogThemes.find(t=>t.name===p.theme)??catalogThemes[0]!;
 return <SettingsGroup title="Look">
  <SettingsChoice label="Display mode" value={p.mode} options={[{value:"light",label:"Light"},{value:"dark",label:"Dark"},{value:"system",label:"Auto"}]} onChange={mode=>save({...read(),mode:mode as Mode})}/>
  <div data-setting-label="Color theme" tabIndex={-1} className="scroll-mt-24"><SettingsLink label="Color theme" value={displayName(active.name)} onClick={()=>setChoosing(true)}/>
   <button type="button" tabIndex={-1} aria-hidden="true" onClick={()=>setChoosing(true)} className="mb-3 mt-1 block w-full overflow-hidden rounded-lg"><ThemeArt theme={active} dark={previewDark} height={96}/></button></div>
  <ResponsiveDialog open={choosing} onClose={()=>setChoosing(false)} title="Color theme" panelClassName="sm:max-w-[640px]"><AppearanceEditor themesOnly/></ResponsiveDialog>
 </SettingsGroup>;
}
export function AppearanceEditor({themesOnly=false}:{themesOnly?:boolean}){
 const {p,previewDark}=useAppearance();
 const [status,setStatus]=useState("");
 function update(next:Preference){setStatus(save(next)?"Saved on this device":"Applied for this session only");}
 const active=catalogThemes.find(t=>t.name===p.theme)??catalogThemes[0];
 return <div className="space-y-4">
 {!themesOnly&&<><section className="rounded-2xl border border-line bg-surface p-4" data-setting-label="Display mode">
 <h3 className="font-semibold">Display mode</h3><p className="mt-1 text-xs text-text-muted">Choose a look, or follow your device.</p>
 <div className="mt-3 grid grid-cols-3 gap-2">{([{mode:"light",Icon:Sun},{mode:"dark",Icon:Moon},{mode:"system",Icon:Monitor}] as const).map(({mode,Icon})=><button key={mode} type="button" aria-pressed={p.mode===mode} onClick={()=>update({...read(),mode})} className="beseder-gallery-mode flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-xs font-semibold capitalize"><Icon className="h-5 w-5" aria-hidden="true"/>{mode}</button>)}</div>
 </section>
 <section className="overflow-hidden rounded-2xl border border-line bg-surface" data-setting-label="Color theme">
 <ThemeArt theme={active} dark={previewDark} height={96}/>
 <div className="p-4"><p className="text-xs font-medium text-text-muted">Current theme</p><h3 className="mt-1 font-semibold">{displayName(active.name)}</h3><p className="mt-1 text-xs text-text-muted">{active.description}</p></div>
 </section></>}
 <div className="px-1"><h3 className="font-semibold">{themesOnly?displayName(active.name):"Themes"}</h3><p className="mt-1 text-xs text-text-muted">{catalogThemes.length} themes · shown in {previewDark?"dark":"light"} mode · all free during beta</p></div>
 <div className="space-y-6">
 {catalog.map((collection,index)=><ThemeRow key={collection.name} collection={collection} free={index===0} dark={previewDark} current={p.theme} onSelect={name=>update({...read(),theme:name})}/>)}
 </div>
 <button type="button" className="min-h-11 w-full rounded-xl border border-line bg-surface text-sm font-medium text-text" onClick={()=>update(defaults)}>Reset appearance</button><p role="status" className="text-xs text-text-muted">{status}</p>
 </div>;
}

