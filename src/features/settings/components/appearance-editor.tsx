"use client";
import { useEffect, useState } from "react";

export const themes = [
 ["Blue","#285CC5","#82AAFF","#F4F7FC","#171C25"],
 ["Onyx","#34363C","#E0E3EA","#F5F5F6","#111214"],
 ["Blossom","#B04D82","#F3A6D0","#FFF3F8","#1D191E"],
 ["Lavender","#8054B3","#C3A1F2","#F8F4FC","#1B1922"],
 ["Evergreen","#296449","#8BCBA7","#F2F6EF","#171E1B"],
 ["Ocean","#087C8C","#69D6E5","#EFF9FA","#141E24"],
 ["Jerusalem","#96702D","#E5C47E","#FBF7ED","#211F1B"],
 ["Pomegranate","#A3354B","#F08DA3","#FCF3F3","#20191C"],
 ["Sefarim","#78513B","#D9B18C","#F5EDDC","#231F1C"],
 ["Techelet","#195AA6","#8DCBFF","#F0F5FA","#171F30"],
 ["Havdalah","#60418C","#C2A5F5","#F6F0FA","#171126"],
 ["Eden","#246B50","#9DDFB8","#F4F7E9","#14231D"],
] as const;
type Mode = "light" | "dark" | "system";
type Preference = { theme: string; mode: Mode };
const key = "beseder.appearance.v1";
const defaults: Preference = {theme:"Blue",mode:"light"};
function read(): Preference {
 try { const p=JSON.parse(localStorage.getItem(key)||"null"); return {theme:themes.some(t=>t[0]===p?.theme)?p.theme:"Blue",mode:["light","dark","system"].includes(p?.mode)?p.mode:"light"}; } catch {return defaults;}
}
const rgb=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const mix=(a:string,b:string,w:number)=>rgb(a).map((v,i)=>Math.round(v*(1-w)+rgb(b)[i]*w)).join(" ");
function apply(p:Preference){
 const t=themes.find(t=>t[0]===p.theme)||themes[0];
 const dark=p.mode==="dark"||(p.mode==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);
 const root=document.documentElement;
 root.dataset.appearance=dark?"dark":"light";
 root.dataset.theme=t[0].toLowerCase();
 const accent=dark?t[2]:t[1], canvas=dark?t[4]:t[3];
 const values:Record<string,string>={canvas:rgb(canvas).join(" "),surface:dark?mix(canvas,"#FFFFFF",.055):"255 255 255","surface-muted":mix(canvas,accent,dark?.13:.08),line:mix(canvas,dark?"#FFFFFF":"#000000",dark?.19:.13),text:dark?"241 243 247":"26 37 58","text-muted":dark?"190 199 212":"83 98 121","text-subtle":dark?"167 178 195":"96 110 132",brand:rgb(accent).join(" "),"brand-strong":mix(accent,dark?"#FFFFFF":"#000000",.15),"brand-soft":mix(canvas,accent,dark?.20:.10),"brand-foreground":dark?rgb(canvas).join(" "):"255 255 255"};
 for(const [k,v] of Object.entries(values))root.style.setProperty("--color-"+k,v);
}
export function AppearanceInitializer(){
 useEffect(()=>{const media=matchMedia("(prefers-color-scheme: dark)");const sync=()=>apply(read());sync();media.addEventListener("change",sync);window.addEventListener("storage",sync);return()=>{media.removeEventListener("change",sync);window.removeEventListener("storage",sync);};},[]);
 return null;
}
export function AppearanceEditor(){
 const [p,setP]=useState<Preference>(defaults);
 const [status,setStatus]=useState("");
 useEffect(()=>setP(read()),[]);
 function update(next:Preference){setP(next);apply(next);try{localStorage.setItem(key,JSON.stringify(next));setStatus("Saved on this device");}catch{setStatus("Applied for this session only");}}
 return <div className="space-y-4">
 <section className="rounded-xl border border-line bg-surface p-4" data-setting-label="Display mode"><h3 className="font-semibold">Display mode</h3><div className="mt-3 grid grid-cols-3 gap-2">{(["light","dark","system"] as const).map(mode=><button key={mode} type="button" aria-pressed={p.mode===mode} onClick={()=>update({...p,mode})} className={"min-h-11 rounded-lg border border-line capitalize "+(p.mode===mode?"bg-brand-soft text-brand font-semibold":"bg-surface text-text")}>{mode}</button>)}</div></section>
 {[0,6].map(start=><section key={start} className="rounded-xl border border-line bg-surface p-4" data-setting-label={start?"Premium themes":"Color theme"}><h3 className="font-semibold">{start?"Premium collection":"Free collection"}</h3>{start>0&&<p className="mt-1 text-xs text-text-muted">Unlocked during beta</p>}<div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">{themes.slice(start,start+6).map(t=><button key={t[0]} type="button" aria-pressed={p.theme===t[0]} onClick={()=>update({...p,theme:t[0]})} className={"min-w-0 rounded-xl border p-2 text-left "+(p.theme===t[0]?"border-brand ring-2 ring-brand":"border-line")}><span className="flex h-14 overflow-hidden rounded-lg" aria-hidden="true"><span className="flex-1" style={{background:t[3]}}><span className="m-2 block h-3 rounded" style={{background:t[1]}}/></span><span className="flex-1" style={{background:t[4]}}><span className="m-2 block h-3 rounded" style={{background:t[2]}}/></span></span><span className="mt-2 block text-sm font-medium">{t[0]}{p.theme===t[0]?" ✓":""}</span>{["Havdalah","Eden"].includes(t[0])&&<span className="text-xs text-text-muted">Signature</span>}</button>)}</div></section>)}
 <button type="button" className="min-h-11 text-sm font-medium text-brand" onClick={()=>update(defaults)}>Reset appearance</button><p role="status" className="text-xs text-text-muted">{status}</p></div>;
}
