"use client";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {CalendarDays,ChevronDown,ChevronLeft,ChevronRight,MapPin,SlidersHorizontal,RotateCcw,X,Sunrise,Sun,Moon,CloudRain,CheckCircle2} from "lucide-react";
import type {Prayer} from "@/features/shuls/types/minyan";
import type {CurrentWeather,WeatherInsight} from "@/features/shuls/types/conditions";
import {getPrayerLabel} from "@/features/shuls/lib/prayer-detector";
import {cn} from "@/lib/cn";
type DistanceMi=0.5|1|2|5;
type NusachFilter="all"|"ashkenaz"|"sfard";
const DISTANCE_OPTIONS=[0.5,1,2,5] as const;
const CLOSEST_LIMIT_OPTIONS=[5,10,15,20] as const;
const NUSACH_LABELS:Record<NusachFilter,string>={all:"All nusach",ashkenaz:"Ashkenaz",sfard:"Sfard"};
const PRAYER_ICONS={shacharit:Sunrise,mincha:Sun,maariv:Moon};
function getDateLabel(offset:number){
 if(offset===0)return "Today";
 if(offset===1)return "Tomorrow";
 if(offset===-1)return "Yesterday";
 const d=new Date();d.setDate(d.getDate()+offset);
 return d.toLocaleDateString("en-US",{month:"short",day:"numeric"});
}
interface SmartBarProps {
  detectedPrayer: Prayer;
  activePrayer: Prayer;
  davenedToday: Record<Prayer, boolean>;
  upcomingCount: number;
  totalShuls: number;
  loading: boolean;
  travelNudge?: string | null;
  travelProvider?: "traffic" | "estimate";
  currentWeather?: CurrentWeather | null;
  weatherInsight?: WeatherInsight | null;
  locationLabel: string;
  locationSource: "gps" | "manual" | "saved";
  distanceMi: DistanceMi;
  nusach: NusachFilter;
  showShulsWithoutTimes: boolean;
  closestLimit: number;
  dateOffset: number;
  calendarHref: string;
  onOpenLocation: () => void;
  onPrayerChange: (prayer: Prayer) => void;
  onDistanceChange: (distance: DistanceMi) => void;
  onNusachChange: (nusach: NusachFilter) => void;
  onShowShulsWithoutTimesChange: (show: boolean) => void;
  onClosestLimitChange: (limit: number) => void;
  onResetSmartDefaults: () => void;
  onTravelNudgeClick?: () => void;
  onPrevDate: () => void;
  onNextDate: () => void;
  onToday: () => void;
}


export function SmartBar(p:SmartBarProps){
 const [open,setOpen]=useState(false);
 const [draft,setDraft]=useState({distance:p.distanceMi,nusach:p.nusach,show:p.showShulsWithoutTimes,limit:p.closestLimit});
 function toggleFilters(){if(open){setOpen(false);return;}setDraft({distance:p.distanceMi,nusach:p.nusach,show:p.showShulsWithoutTimes,limit:p.closestLimit});setOpen(true);}
 function applyFilters(){p.onDistanceChange(draft.distance);p.onNusachChange(draft.nusach);p.onShowShulsWithoutTimesChange(draft.show);p.onClosestLimitChange(draft.limit);setOpen(false);}
 const rootRef=useRef<HTMLDivElement>(null);
 useEffect(()=>{
   if(!open)return;
   const close=(e:KeyboardEvent)=>{if(e.key==="Escape")setOpen(false);};
   const outside=(e:MouseEvent)=>{if(!rootRef.current?.contains(e.target as Node))setOpen(false);};
   window.addEventListener("keydown",close);document.addEventListener("mousedown",outside);
   return()=>{window.removeEventListener("keydown",close);document.removeEventListener("mousedown",outside);};
 },[open]);
 const filterChanged=p.distanceMi!==5||p.nusach!=="all"||!p.showShulsWithoutTimes||p.closestLimit!==5;
 const done=p.dateOffset===0&&p.davenedToday[p.activePrayer];
 return <div ref={rootRef} className="relative z-[5] space-y-1.5 rounded-xl border border-line bg-white p-2 lg:space-y-2 lg:p-3">
   <div className="flex min-w-0 items-center justify-between gap-1.5 lg:gap-4">
     <button type="button" onClick={p.onOpenLocation} className="flex min-h-11 min-w-0 flex-1 items-center gap-1.5 rounded-lg px-1 text-left" title="Change search location">
       <MapPin className="h-4 w-4 shrink-0 text-brand"/><span className="min-w-0"><span className="block truncate text-sm font-bold text-slate-900 lg:text-base">{p.locationLabel}</span><span className="block truncate text-[10px] font-medium text-slate-500">{p.locationSource==="gps"?"Current location":p.locationSource==="manual"?"Search location":"Saved location"}</span></span><ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400"/>
     </button>
     {!p.loading&&p.totalShuls>0&&<span className="hidden shrink-0 text-xs text-slate-500 lg:inline">{p.totalShuls} nearby</span>}
     <div className="flex shrink-0 items-center rounded-lg bg-slate-100">
       <button type="button" onClick={p.onPrevDate} aria-label="Previous day" className="flex h-11 w-9 items-center justify-center text-slate-500 lg:w-11"><ChevronLeft className="h-4 w-4"/></button>
       <button type="button" onClick={p.onToday} aria-label={getDateLabel(p.dateOffset)+", reset to today"} className="min-h-11 whitespace-nowrap px-1 text-xs font-semibold text-slate-700">{getDateLabel(p.dateOffset)}</button>
       <button type="button" onClick={p.onNextDate} aria-label="Next day" className="flex h-11 w-9 items-center justify-center text-slate-500 lg:w-11"><ChevronRight className="h-4 w-4"/></button>
     </div>
     <Link href={p.calendarHref} title="Open calendar" className="hidden min-h-11 items-center gap-1.5 px-2 text-sm font-semibold text-brand lg:flex"><CalendarDays className="h-4 w-4"/> Calendar</Link>
   </div>
   <div className="flex items-center gap-1.5">
     <div className="grid min-w-0 flex-1 grid-cols-3 gap-0.5 rounded-lg bg-slate-100 p-0.5 lg:max-w-md">
       {(["shacharit","mincha","maariv"] as Prayer[]).map(prayer=>{
        const Icon=PRAYER_ICONS[prayer];return <button key={prayer} type="button" aria-pressed={p.activePrayer===prayer} onClick={()=>p.onPrayerChange(prayer)} className={cn("flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-md px-1 text-xs font-semibold sm:text-sm",p.activePrayer===prayer?"bg-brand text-white shadow-sm":"text-slate-600 hover:text-brand")}><Icon className="hidden h-4 w-4 shrink-0 lg:block"/>{getPrayerLabel(prayer)}</button>;
       })}
     </div>
     <button type="button" onClick={toggleFilters} aria-expanded={open} aria-label="Filters" title={p.distanceMi+" mi · "+NUSACH_LABELS[p.nusach]} className={cn("relative flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-line px-2.5 text-sm font-semibold text-slate-600",open&&"bg-brand/10 text-brand")}><SlidersHorizontal className="h-[18px] w-[18px] text-brand"/><span className="hidden lg:inline">Filters</span>{filterChanged&&<span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-brand"/>}</button>
     <span className="hidden text-xs text-slate-500 lg:inline">{p.distanceMi} mi · {NUSACH_LABELS[p.nusach]}</span>
   </div>
   {(done||p.weatherInsight?.tone==="alert"||p.upcomingCount>0)&&<div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-xs text-slate-600">{done&&<span className="inline-flex items-center gap-1 text-green-700"><CheckCircle2 className="h-3.5 w-3.5"/> Already davened</span>}{p.upcomingCount>0&&!p.loading&&<span>{p.upcomingCount} minyanim within 90 min</span>}{p.weatherInsight?.tone==="alert"&&<span title={p.weatherInsight.detail} className="inline-flex items-center gap-1 text-amber-800"><CloudRain className="h-3.5 w-3.5"/>{p.weatherInsight.label}</span>}</div>}
   {(p.travelNudge||p.currentWeather)&&<div className="hidden flex-wrap items-center gap-3 px-1 text-xs text-slate-500 lg:flex">{p.travelNudge&&<button type="button" onClick={p.onTravelNudgeClick} className="max-w-full truncate text-left hover:text-brand">{p.travelNudge}{p.travelProvider==="estimate"?" (estimate)":""}</button>}{p.currentWeather&&<span>{p.currentWeather.label}</span>}</div>}
   {open&&<><div className="fixed inset-0 z-[1190] bg-black/15 lg:bg-transparent" onClick={()=>setOpen(false)} aria-hidden="true"/><div role="dialog" aria-label="Minyan filters" className="fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[1200] max-h-[65dvh] overflow-y-auto rounded-2xl border border-line bg-white p-4 shadow-xl lg:absolute lg:inset-x-auto lg:bottom-auto lg:right-0 lg:top-full lg:w-80">
     <div className="flex items-center justify-between"><h2 className="text-base font-bold">Filters</h2><button type="button" aria-label="Close filters" onClick={()=>setOpen(false)} className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-500"><X className="h-5 w-5"/></button></div>
     <p className="mb-1 text-xs font-semibold text-slate-500">Search radius</p><div className="grid grid-cols-4 gap-1.5">{DISTANCE_OPTIONS.map(d=><button type="button" key={d} aria-pressed={draft.distance===d} onClick={()=>setDraft(v=>({...v,distance:d}))} className={cn("min-h-11 rounded-lg border px-1 text-sm font-semibold",draft.distance===d?"border-brand bg-brand/10 text-brand":"border-line text-slate-600")}>{d} mi</button>)}</div>
     <label className="mt-3 flex items-center justify-between gap-3 text-sm font-semibold">Nusach<select value={draft.nusach} onChange={e=>setDraft(v=>({...v,nusach:e.target.value as NusachFilter}))} className="min-h-11 rounded-lg border border-line bg-white px-2 text-base font-normal">{Object.entries(NUSACH_LABELS).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
     <label className="mt-2 flex min-h-11 items-center justify-between gap-2 border-y border-line/60 py-2 text-sm">Include shuls without listed times<input type="checkbox" checked={draft.show} onChange={e=>setDraft(v=>({...v,show:e.target.checked}))} className="h-5 w-5 accent-brand"/></label>
     <label className="mt-2 flex items-center justify-between text-sm">Results in first section<select value={draft.limit} onChange={e=>setDraft(v=>({...v,limit:Number(e.target.value)}))} className="min-h-11 rounded-lg border border-line bg-white px-2 text-base">{CLOSEST_LIMIT_OPTIONS.map(n=><option key={n}>{n}</option>)}</select></label>
     <div className="mt-3 flex gap-2"><button type="button" onClick={()=>{p.onResetSmartDefaults();setOpen(false);}} className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-lg border border-line text-sm font-semibold"><RotateCcw className="h-4 w-4"/> Reset</button><button type="button" onClick={applyFilters} className="min-h-11 flex-1 rounded-lg bg-brand text-sm font-semibold text-white">Done</button></div>
   </div></>}
 </div>;
}
