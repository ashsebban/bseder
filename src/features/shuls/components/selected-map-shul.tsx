"use client";
import {useEffect,useState} from "react";
import {CalendarPlus,Check,Navigation,Star,X,Phone,Footprints} from "lucide-react";
import type {MinyanOccurrence,Prayer,ShulGroup} from "@/features/shuls/types/minyan";
import type {RouteInsight} from "@/features/shuls/types/conditions";
import {getPrayerLabel} from "@/features/shuls/lib/prayer-detector";
import {canAddOccurrence,formatTime} from "@/features/shuls/components/shul-card";
import {cn} from "@/lib/cn";

interface Props{
 group:ShulGroup;markerTime?:string;prayer:Prayer;timeFormat:"12h"|"24h";dateOffset:number;
 pending:boolean;isFavorite:boolean;addedKeys:Set<string>;travelMode?:"auto"|"walking"|"driving";
 onClose:()=>void;onAdd:(o:MinyanOccurrence)=>void;onToggleFavorite:()=>void;onViewMap?:()=>void;routeInsight?:RouteInsight;
}
export function SelectedMapShul(p:Props){
 const [choice,setChoice]=useState<string|null>(null);
 const times=[...p.group.occurrences].filter(o=>o.prayer===p.prayer).sort((a,b)=>a.minutesUntil-b.minutesUntil);
 const selected=times.find(o=>o.key===choice)??times.find(o=>o.time===p.markerTime)??times.find(o=>canAddOccurrence(o,p.dateOffset))??times[0];
 const added=selected? p.addedKeys.has(selected.key):false;
 const nusach:Record<string,string>={ashkenaz:"Ashkenaz",sfard:"Sfard",sephardi:"Sephardi",chabad:"Chabad",temanim:"Temanim",custom:"Nusach not specified"};
 const until=selected&&p.dateOffset===0&&selected.minutesUntil>=0?(selected.minutesUntil<60?"in "+selected.minutesUntil+" min":"in "+Math.floor(selected.minutesUntil/60)+"h "+selected.minutesUntil%60+"m"):"";
 const canAdd=!!selected&&canAddOccurrence(selected,p.dateOffset)&&!p.pending;
 const nearby=p.travelMode==="walking"||(p.travelMode!=="driving"&&p.group.distanceMiles<0.25);
 const route=p.routeInsight;
 const showDrive=!!(route&&!nearby&&selected&&p.dateOffset===0&&selected.minutesUntil>=0&&selected.minutesUntil<=90);
 const [showInfo,setShowInfo]=useState(false);
 useEffect(()=>{const handle=(e:KeyboardEvent)=>{if(e.key==="Escape")p.onClose();};window.addEventListener("keydown",handle);return()=>window.removeEventListener("keydown",handle);},[p.onClose]);
 return <section aria-label="Selected shul" className="shrink-0 border-t border-line bg-white px-3 py-2.5">
   <div className="flex items-start gap-0.5">
     <div className="min-w-0 flex-1">
       <h2 className="break-words text-base font-semibold leading-tight text-slate-900">{p.group.shulName}</h2>
       <p className="mt-0.5 text-xs text-slate-500">{p.group.distanceMiles<0.1?"Under 0.1 mi":p.group.distanceMiles.toFixed(2)+" mi"} · {nusach[p.group.nusach]??p.group.nusach}</p>
     </div>
     <button type="button" aria-label={p.isFavorite?"Remove saved shul":"Save shul"} aria-pressed={p.isFavorite} onClick={p.onToggleFavorite} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500"><Star className={cn("h-5 w-5",p.isFavorite&&"fill-amber-400 text-amber-500")}/></button>
     <button type="button" aria-label="Close shul details" onClick={p.onClose} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500"><X className="h-5 w-5"/></button>
   </div>
   <div className="mt-1.5 flex flex-wrap items-center gap-2">
     <div className="min-w-[86px] flex-1">
       {p.pending?<p className="text-sm text-slate-500">Checking times…</p>:selected?<><p className="text-[22px] font-bold leading-tight tabular-nums text-brand">{formatTime(selected.time,p.timeFormat)}</p><p className="text-xs text-slate-500">{until||getPrayerLabel(p.prayer)}</p></>:<p className="text-sm text-slate-500">No times listed</p>}
     </div>
     <a href={"https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(p.group.address)+(nearby?"&travelmode=walking":p.travelMode==="driving"?"&travelmode=driving":"")} target="_blank" rel="noreferrer" aria-label={nearby?"Walking directions":"Directions to shul"} title={nearby?"Walking directions":"Directions"} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line text-brand">{nearby?<Footprints className="h-5 w-5"/>:<Navigation className="h-5 w-5"/>}</a>
     {selected&&<button type="button" disabled={!canAdd||added} onClick={()=>p.onAdd(selected)} className={cn("flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-semibold sm:text-sm",added?"bg-green-50 text-green-700":canAdd?"bg-brand text-white":"bg-slate-100 text-slate-500")}>{added?<Check className="h-4 w-4"/>:<CalendarPlus className="h-4 w-4"/>}{added?"Added":canAdd?"Add to calendar":"Unavailable"}</button>}
   </div>
   {times.length>1&&!p.pending&&<div className="mt-2 flex items-center gap-1.5 overflow-x-auto pb-0.5" aria-label="Select minyan time">{times.map(o=><button key={o.key} type="button" aria-pressed={o.key===selected?.key} onClick={()=>setChoice(o.key)} className={cn("min-h-10 shrink-0 rounded-lg border px-2.5 text-xs font-semibold",o.key===selected?.key?"border-brand bg-brand/10 text-brand":"border-line text-slate-600",!canAddOccurrence(o,p.dateOffset)&&"text-slate-400")}>{formatTime(o.time,p.timeFormat)}{p.addedKeys.has(o.key)?" · Added":""}</button>)}</div>}
   {showDrive&&route&&<p className="mt-1.5 text-xs text-slate-500">{route.durationMinutes} min drive{route.provider==="estimate"?" est.":""}</p>}
   <div className="mt-2 flex items-center gap-2 border-t border-line/60 pt-1">
     <p className={cn("min-w-0 flex-1 text-xs leading-snug text-slate-500",!showInfo&&"line-clamp-1")}>{p.group.address}</p>
     <button type="button" aria-expanded={showInfo} onClick={()=>setShowInfo(v=>!v)} className="min-h-11 shrink-0 text-xs font-semibold text-brand">{showInfo?"Less":"Details"}</button>
     {p.group.phone&&<a href={"tel:"+p.group.phone.replace(/\D/g,"")} aria-label="Call shul" className="flex h-11 w-11 shrink-0 items-center justify-center text-brand"><Phone className="h-4 w-4"/></a>}
     {p.onViewMap&&<button type="button" onClick={p.onViewMap} className="min-h-11 shrink-0 text-xs font-semibold text-brand lg:hidden">Map →</button>}
   </div>
   {showInfo&&<div className="space-y-1 pb-1 text-xs text-slate-600">{p.group.rabbi&&<p>Rabbi {p.group.rabbi}</p>}{p.group.phone&&<a className="text-brand" href={"tel:"+p.group.phone.replace(/\D/g,"")}>{p.group.phone}</a>}<p>{getPrayerLabel(p.prayer)} · {p.dateOffset===0?"Today":p.dateOffset===1?"Tomorrow":"Selected date"}</p></div>}
 </section>;
}
