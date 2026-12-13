"use client";
import {useEffect,useState} from "react";
import {createPortal} from "react-dom";
import {CalendarPlus,Check,MapPin,Navigation,Star,X} from "lucide-react";
import type {MinyanOccurrence,Prayer,ShulGroup} from "@/features/shuls/types/minyan";
import {getPrayerLabel} from "@/features/shuls/lib/prayer-detector";
import {canAddOccurrence,formatTime} from "@/features/shuls/components/shul-card";
import {cn} from "@/lib/cn";

interface Props{
 group:ShulGroup;markerTime?:string;prayer:Prayer;timeFormat:"12h"|"24h";dateOffset:number;
 pending:boolean;isFavorite:boolean;addedKeys:Set<string>;
 onClose:()=>void;onAdd:(o:MinyanOccurrence)=>void;onToggleFavorite:()=>void;onViewList:()=>void;
}
export function SelectedMapShul(p:Props){
 const [choice,setChoice]=useState<string|null>(null);
 const times=[...p.group.occurrences].filter(o=>o.prayer===p.prayer).sort((a,b)=>a.minutesUntil-b.minutesUntil);
 const selected=times.find(o=>o.key===choice)??times.find(o=>o.time===p.markerTime)??times.find(o=>canAddOccurrence(o,p.dateOffset))??times[0];
 const added=selected? p.addedKeys.has(selected.key):false;
 const canAdd=!!selected&&canAddOccurrence(selected,p.dateOffset)&&!p.pending;
 useEffect(()=>{const handle=(e:KeyboardEvent)=>{if(e.key==="Escape"&&window.innerWidth<1024)p.onClose();};window.addEventListener("keydown",handle);return()=>window.removeEventListener("keydown",handle);},[p.onClose]);
 return createPortal(
  <section aria-label="Selected shul" className="fixed inset-x-2 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-[45] max-h-[min(44dvh,22rem)] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-3 shadow-[0_8px_35px_rgba(15,23,42,0.22)] md:bottom-3 lg:hidden">
   <div className="flex items-start gap-1.5">
    <div className="min-w-0 flex-1">
     <div className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 shrink-0 text-brand"/><p className="text-xs font-medium text-slate-500">{getPrayerLabel(p.prayer)} · {p.group.distanceMiles<0.1?"Under 0.1 mi":p.group.distanceMiles.toFixed(2)+" mi"}</p></div>
     <h2 className="mt-1 break-words text-base font-bold leading-tight text-slate-900">{p.group.shulName}</h2>
     <p className="mt-1 break-words text-xs leading-snug text-slate-600">{p.group.address}</p>
    </div>
    <button type="button" aria-label={p.isFavorite?"Remove saved shul":"Save shul"} aria-pressed={p.isFavorite} onClick={p.onToggleFavorite} className="flex h-11 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500"><Star className={cn("h-5 w-5",p.isFavorite&&"fill-amber-400 text-amber-500")}/></button>
    <button type="button" aria-label="Close shul details" onClick={p.onClose} className="flex h-11 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500"><X className="h-5 w-5"/></button>
   </div>
   <div className="mt-2 flex items-center gap-2">
    <div className="min-w-0 flex-1">
     {p.pending?<p className="text-sm text-slate-500">Checking times…</p>:selected?<p className="text-xl font-bold tabular-nums text-brand">{formatTime(selected.time,p.timeFormat)}</p>:<p className="text-sm text-slate-500">No times listed</p>}
    </div>
    <a href={"https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(p.group.address)} target="_blank" rel="noreferrer" aria-label="Directions to shul" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line text-brand"><Navigation className="h-5 w-5"/></a>
    {selected&&<button type="button" disabled={!canAdd||added} onClick={()=>p.onAdd(selected)} className={cn("flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold",added?"bg-green-50 text-green-700":canAdd?"bg-brand text-white":"bg-slate-100 text-slate-500")}>{added?<Check className="h-4 w-4"/>:<CalendarPlus className="h-4 w-4"/>}{added?"Added":canAdd?"Add to calendar":"Unavailable"}</button>}
   </div>
   <div className="mt-1 flex items-center justify-between gap-2">
    {times.length>1&&!p.pending?<details className="min-w-0 flex-1"><summary className="flex min-h-10 cursor-pointer items-center text-xs font-semibold text-brand">Other times ({times.length-1})</summary><div className="flex flex-wrap gap-1.5 pb-1">{times.filter(o=>o.key!==selected?.key).map(o=><button key={o.key} type="button" onClick={()=>setChoice(o.key)} className="min-h-10 rounded-lg border border-line px-2 text-sm font-medium text-slate-700">{formatTime(o.time,p.timeFormat)}</button>)}</div></details>:<span/>}
    <button type="button" onClick={p.onViewList} className="min-h-10 shrink-0 text-xs font-semibold text-brand">Full details →</button>
   </div>
  </section>,document.body);
}
