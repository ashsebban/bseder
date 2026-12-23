"use client";
import {useState} from "react";
import {pickMinyan,sortMinyanim} from "@/features/shuls/lib/minyan-selection";
import {CalendarPlus,Check,Navigation,Star,X,Phone,Footprints} from "lucide-react";
import type {MinyanOccurrence,Prayer,ShulGroup} from "@/features/shuls/types/minyan";
import type {RouteInsight} from "@/features/shuls/types/conditions";
import {getPrayerLabel} from "@/features/shuls/lib/prayer-detector";
import {canAddOccurrence,formatTime} from "@/features/shuls/components/shul-card";
import {cn} from "@/lib/cn";

interface Props{
 group:ShulGroup;selectedKey?:string|null;prayer:Prayer;timeFormat:"12h"|"24h";dateOffset:number;
 pending:boolean;isFavorite:boolean;addedKeys:Set<string>;travelMode?:"auto"|"walking"|"driving";
 onSelectMinyan?:(occurrence:MinyanOccurrence)=>void;
 onClose:()=>void;onAdd:(o:MinyanOccurrence)=>void;onToggleFavorite:()=>void;onViewMap?:()=>void;routeInsight?:RouteInsight;
}
export function SelectedMapShul(p:Props){
 const times=sortMinyanim(p.group.occurrences.filter(o=>o.prayer===p.prayer),p.dateOffset);
 const selected=pickMinyan(times,p.dateOffset,p.selectedKey);
 const added=selected? p.addedKeys.has(selected.key):false;
 const nusach:Record<string,string>={ashkenaz:"Ashkenaz",sfard:"Sfard",sephardi:"Sephardi",chabad:"Chabad",temanim:"Temanim",custom:"Nusach not specified"};
 const relative=(o:MinyanOccurrence)=>p.dateOffset===0?(o.minutesUntil< -5?"Passed":o.minutesUntil<=0?"Now":o.minutesUntil<60?"In "+o.minutesUntil+" min":"In "+Math.floor(o.minutesUntil/60)+"h "+o.minutesUntil%60+"m"):"";
 const canAdd=!!selected&&canAddOccurrence(selected,p.dateOffset)&&!p.pending;
 const nearby=p.travelMode==="walking"||(p.travelMode!=="driving"&&p.group.distanceMiles<0.25);
 const route=p.routeInsight;
 const showDrive=!!(route&&!nearby&&selected&&p.dateOffset===0&&selected.minutesUntil>=0&&selected.minutesUntil<=90);
 const [showInfo,setShowInfo]=useState(false);

 return <section onKeyDown={e=>{if(e.key==="Escape"){e.stopPropagation();p.onClose();}}} aria-label="Selected shul" className="shrink-0 border-t border-line bg-white px-4 py-3">
   <div className="flex items-start gap-0.5">
     <div className="min-w-0 flex-1">
       <h2 className="break-words text-base font-semibold leading-tight text-slate-900">{p.group.shulName}</h2>
       <p className="mt-0.5 text-xs text-slate-500">{p.group.distanceMiles<0.1?"Under 0.1 mi":p.group.distanceMiles.toFixed(2)+" mi"}{p.group.nusach!=="custom"?" · "+(nusach[p.group.nusach]??p.group.nusach):""}</p>
     </div>
     <button type="button" aria-label={p.isFavorite?"Remove saved shul":"Save shul"} aria-pressed={p.isFavorite} onClick={p.onToggleFavorite} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500"><Star className={cn("h-5 w-5",p.isFavorite&&"fill-amber-400 text-amber-500")}/></button>
     <button type="button" aria-label="Close shul details" onClick={p.onClose} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500"><X className="h-5 w-5"/></button>
   </div>
   <div className="mt-3 border-t border-line/60 pt-3">
     <p className="mb-2 text-sm font-medium text-text-muted">{getPrayerLabel(p.prayer)} · {p.dateOffset===0?"Today":p.dateOffset===1?"Tomorrow":"Selected date"}</p>
     {p.pending?<p role="status" className="py-3 text-sm text-text-muted">Checking times…</p>:times.length===0?<p className="py-3 text-sm text-text-muted">No times listed</p>:<div className="space-y-1.5" role="group" aria-label="Select minyan time">{times.map(o=><button key={o.key} type="button" aria-pressed={o.key===selected?.key} onClick={()=>p.onSelectMinyan?.(o)} className={cn("flex min-h-12 w-full items-center gap-2 rounded-lg border px-3 py-2 text-left",o.key===selected?.key?"border-brand bg-brand-soft text-brand":"border-line text-text",!canAddOccurrence(o,p.dateOffset)&&"text-text-muted")}>
       <span aria-hidden="true" className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",o.key===selected?.key?"border-brand":"border-slate-300")}>{o.key===selected?.key&&<span className="h-2.5 w-2.5 rounded-full bg-brand"/>}</span>
       <span className="min-w-0 flex-1"><span className="block text-base font-semibold tabular-nums">{formatTime(o.time,p.timeFormat)}</span>{times.some(other=>other.key!==o.key&&other.time===o.time)&&<span className="block text-xs">{nusach[o.nusach]??o.nusach}</span>}</span>
       <span className="text-xs text-text-muted">{p.addedKeys.has(o.key)?"Added":relative(o)}</span>
     </button>)}</div>}
   </div>
   <div className="mt-3 flex flex-wrap gap-2">
     <a href={"https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(p.group.address)+(nearby?"&travelmode=walking":p.travelMode==="driving"?"&travelmode=driving":"")} target="_blank" rel="noreferrer" aria-label={nearby?"Walking directions":"Directions to shul"} className="flex min-h-12 flex-[1_1_100px] items-center justify-center gap-1.5 rounded-lg border border-line px-2 text-sm font-semibold text-brand">{nearby?<Footprints className="h-4 w-4"/>:<Navigation className="h-4 w-4"/>}Directions</a>
     {selected&&<button type="button" disabled={!canAdd||added} onClick={()=>p.onAdd(selected)} className={cn("flex min-h-12 flex-[1.5_1_140px] items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-semibold",added?"bg-green-50 text-green-700":canAdd?"bg-brand text-white":"bg-slate-100 text-text-muted")}>{added?<Check className="h-4 w-4"/>:<CalendarPlus className="h-4 w-4"/>}{added?"Added":canAdd?"Add "+formatTime(selected.time,p.timeFormat):"Unavailable"}</button>}
   </div>
   {showDrive&&route&&<p className="mt-1.5 text-xs text-slate-500">{route.durationMinutes} min drive{route.provider==="estimate"?" est.":""}</p>}
   <div className="mt-2 flex items-center gap-2 border-t border-line/60 pt-1">
     <p className={cn("min-w-0 flex-1 text-xs leading-snug text-slate-500","break-words")}>{p.group.address}</p>
     <button type="button" aria-expanded={showInfo} onClick={()=>setShowInfo(v=>!v)} className="min-h-11 shrink-0 text-xs font-semibold text-brand">{showInfo?"Less":"Details"}</button>
     {p.group.phone&&<a href={"tel:"+p.group.phone.replace(/\D/g,"")} aria-label="Call shul" className="flex h-11 w-11 shrink-0 items-center justify-center text-brand"><Phone className="h-4 w-4"/></a>}
     {p.onViewMap&&<button type="button" onClick={p.onViewMap} className="min-h-11 shrink-0 text-xs font-semibold text-brand lg:hidden">Map →</button>}
   </div>
   {p.group.sourceUrl&&<p className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500"><a className="inline-flex min-h-11 items-center font-semibold text-brand" href={p.group.sourceUrl} target="_blank" rel="noreferrer">View on ShulGo</a><span>Confirm times with the shul.</span></p>}
   {showInfo&&<div className="space-y-1 pb-1 text-xs text-slate-600">{p.group.rabbi&&<p>Rabbi {p.group.rabbi}</p>}{p.group.phone&&<a className="text-brand" href={"tel:"+p.group.phone.replace(/\D/g,"")}>{p.group.phone}</a>}<p>{getPrayerLabel(p.prayer)} · {p.dateOffset===0?"Today":p.dateOffset===1?"Tomorrow":"Selected date"}</p></div>}
 </section>;
}
