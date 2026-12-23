"use client";

import { useEffect, useState } from "react";
import { MapPin, SlidersHorizontal, Star, Search, ChevronDown, Footprints, Car } from "lucide-react";
import { toIsoDate } from "@/lib/date";
import { cn } from "@/lib/cn";
import { useShulSchedules } from "@/features/shuls/hooks/use-shul-schedules";
import { useShulLocation } from "@/features/shuls/hooks/use-shul-location";
import { readShulSearch } from "@/features/shuls/lib/search-settings";
import { isSavedShul, shulIds, normalizeShulAddress, normalizeShulName } from "@/features/shuls/lib/consolidate-shuls";
import { addFavorite, removeFavorite, loadFavorites } from "@/features/shuls/lib/favorites";
import type { Prayer, ShulGroup } from "@/features/shuls/types/minyan";

export type SearchOrigin = { lat: number; lng: number; label: string };
export type Busy = { id: string; time: string; duration: number };
function minutes(time: string) {
  const [h,m] = time.split(":").map(Number);
  return h * 60 + m;
}
export function overlaps(busy: Busy[], start: string, duration: number) {
  const at = minutes(start);
  return busy.some(b => at < minutes(b.time) + b.duration && minutes(b.time) < at + duration);
}
const field = "block min-h-11 mt-1 w-full min-w-0 rounded-lg border border-line bg-white px-2 text-base text-text";
const tabs = ["Upcoming", "By time", "My shuls"] as const;
export function NearbyMinyanim({ storageScope, prayer, date, origin: fallback, busy, duration, onPick }: {
  storageScope: string;
  prayer: Prayer;
  date: Date;
  origin?: SearchOrigin;
  busy: Busy[];
  duration: number;
  onPick: (time: string, venue: string) => void;
}) {
  const [settings] = useState(() => readShulSearch(storageScope));
  const [saved, setSaved] = useState(loadFavorites);
  const [saveError, setSaveError] = useState(false);
  const [tab, setTab] = useState<typeof tabs[number]>("Upcoming");
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [until, setUntil] = useState("");
  const [free, setFree] = useState(false);
  const [filters, setFilters] = useState(false);
  const [distance, setDistance] = useState<number>(settings.filters.distanceMi);
  const [nusach, setNusach] = useState<string>(settings.filters.nusach);
  const [limit, setLimit] = useState(8);
  const [expanded, setExpanded] = useState("");
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  const dateKey = toIsoDate(date);
  const dateOffset = (Date.parse(dateKey) - Date.parse(toIsoDate(now))) / 86400000;
  const supported = dateOffset >= 0 && dateOffset <= 366;
  const overnight = dateOffset === 0 && now.getHours() < 6;
  const { location: origin, source, locating } = useShulLocation(supported, settings.manualLocation, fallback);
  const { groups, loading, warning, retry, refetching } = useShulSchedules({
    lat: origin?.lat ?? null, lng: origin?.lng ?? null, distance, nusach,
    dateOffset, dateKey, maarivWindow: dateOffset ? "day" : overnight ? "overnight" : "evening",
    activePrayer: prayer, enabled: supported && !!origin,
  });
  const ids = new Set(saved.map(f => f.id));
  const term = query.trim().toLowerCase();
  const byTime = tab === "By time";
  const invalid = byTime && !!until && from > until;
  const current = now.getHours()*60 + now.getMinutes();
  const device = settings.device;
  const matches = groups.filter(g => {
    if (tab === "My shuls" && !isSavedShul(g, ids)) return false;
    if (!term) return true;
    const name = normalizeShulName(term), address = normalizeShulAddress(term);
    return (g.shulName+" "+g.address).toLowerCase().includes(term) ||
      (!!name && normalizeShulName(g.shulName).includes(name)) ||
      (!!address && normalizeShulAddress(g.address).includes(address));
  }).map(group => {
    const walking = device.shulsTravelMode === "walking" ||
      (device.shulsTravelMode === "auto" && group.distanceMiles < 0.25);
    // Approximate travel using straight-line distance, never claim a live ETA.
    const travel = Math.ceil(group.distanceMiles * (walking ? 20 : 4)) + (walking ? 0 : 4);
    const times = group.occurrences.filter(o => o.prayer === prayer &&
      (dateOffset > 0 || (minutes(o.time) >= current && !(overnight && prayer === "maariv" && minutes(o.time) >= 360)))
    ).sort((a,b) => a.time.localeCompare(b.time)).map(o => {
      const tight = !dateOffset && minutes(o.time) - current < travel + device.shulsArrivalBuffer;
      const conflict = overlaps(busy, o.time, duration);
      const fits = !byTime || (o.time >= from && (!until || o.time <= until) && (!free || !conflict));
      return { o, tight, conflict, fits };
    });
    return { group, times, travel, walking };
  });
  const rows = matches.flatMap(item => item.times.filter(t => t.fits).map(t => ({ ...item, ...t })))
    .sort((a,b) => (!byTime ? Number(a.tight) - Number(b.tight) : 0) ||
      a.o.time.localeCompare(b.o.time) || a.group.distanceMiles - b.group.distanceMiles);
  const grouped = tab === "My shuls" || (!!term && !byTime);
  const ordered = matches.sort((a,b) => Number(!a.times.length) - Number(!b.times.length) ||
    a.group.distanceMiles - b.group.distanceMiles);
  const results = grouped ? ordered.map(item => ({...item, first: item.times[0]}))
    : rows.map(row => ({...row, first: row}));
  const missing = tab === "My shuls" ? saved.filter(f =>
    !groups.some(g => shulIds(g).includes(f.id)) && (f.shulName+" "+f.address).toLowerCase().includes(term)) : [];
  function star(group: ShulGroup) {
    try {
      if (isSavedShul(group, ids)) shulIds(group).forEach(removeFavorite);
      else addFavorite(group);
      setSaved(loadFavorites());
      setSaveError(false);
    } catch { setSaveError(true); }
  }
  const label = (time: string) => new Date(dateKey+"T"+time).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"});
  function choose(o: ShulGroup["occurrences"][number]) {
    onPick(o.time, [o.shulName, o.address].filter(Boolean).join(" · "));
  }
  return <section className="space-y-2">
    <div className="flex items-center gap-2 text-xs text-text-muted">
      <MapPin className="h-4 w-4 shrink-0" aria-hidden="true"/>
      <span className="min-w-0 flex-1 truncate">{locating ? "Finding your location…" : origin ?
        (source === "saved" ? "Saved location · " : "") + origin.label : "No location"}</span>
      <button type="button" aria-expanded={filters} onClick={()=>setFilters(!filters)}
        className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-brand/10 px-3 font-semibold text-brand">
        <SlidersHorizontal className="h-4 w-4"/>{distance} mi · {nusach === "all" ? "Filters" : nusach}
      </button>
    </div>
    {filters && <div className="grid grid-cols-2 gap-2 text-xs">
      <label>Distance<select className={field} value={distance} onChange={e=>setDistance(Number(e.target.value))}>
        {[0.5,1,2,5].map(n=><option key={n} value={n}>{n} mi</option>)}</select></label>
      <label>Nusach<select className={field} value={nusach} onChange={e=>setNusach(e.target.value)}>
        <option value="all">All</option><option value="ashkenaz">Ashkenaz</option><option value="sfard">Sfard</option>
      </select></label>
    </div>}
    <label className="flex min-h-11 items-center gap-2 rounded-xl border border-line px-3 focus-within:border-brand">
      <Search className="h-4 w-4 shrink-0 text-text-muted"/>
      <input type="search" aria-label="Search shuls" placeholder="Shul name or address" value={query}
        onChange={e=>{setQuery(e.target.value);setLimit(8);}} className="min-w-0 flex-1 bg-transparent text-base text-text outline-none"/>
    </label>
    <div className="grid grid-cols-3 rounded-xl bg-brand/10 p-1">
      {tabs.map(t=><button type="button" key={t} aria-pressed={tab===t}
        onClick={()=>{setTab(t);setLimit(8);setExpanded("");}}
        className={cn("min-h-11 rounded-lg text-sm font-semibold",tab===t?"bg-brand text-white":"text-text-muted")}>{t}</button>)}
    </div>
    {byTime && <div className="grid grid-cols-2 gap-x-2 text-xs">
      <label className="min-w-0">From<input type="time" className={field} value={from} onChange={e=>setFrom(e.target.value)}/></label>
      <label className="min-w-0">Until<input type="time" className={field} value={until} onChange={e=>setUntil(e.target.value)}/></label>
      <label className="col-span-2 flex min-h-11 items-center gap-2"><input type="checkbox" checked={free} onChange={e=>setFree(e.target.checked)}/>Hide calendar conflicts</label>
    </div>}
    {saveError && <p role="alert">Couldn’t save favorites on this device.</p>}
    <div aria-live="polite" className="text-sm text-text-muted">
      {!supported ? "Schedules unavailable for this date." : locating ? "Locating…" : !origin ? "Allow location access or choose a place in Shuls." :
        loading ? "Finding minyanim…" : invalid ? "Choose an end time after the start." : <>
        {warning && <button type="button" onClick={retry} className="min-h-11 text-left text-brand">{warning} · Retry</button>}
        {refetching && <p>Refreshing times…</p>}
        {!warning && !results.length && !missing.length && <p className="py-3">{tab==="My shuls" && !saved.length ?
          "Star a shul in Upcoming to see its times here." : "No matching times. Try a wider search or set your own time."}</p>}
        {results.slice(0,limit).map(({group,first,times,travel,walking})=>{
          const key = grouped ? group.shulId : first?.o.key ?? group.shulId;
          const favorite = isSavedShul(group,ids);
          const show = grouped || expanded===key;
          return <div key={key} className="border-b border-line py-3 last:border-0">
            <div className="flex items-center gap-2">
              {!grouped && first && <button type="button" onClick={()=>choose(first.o)}
                aria-label={label(first.o.time)+" at "+group.shulName}
                className="flex min-h-14 w-[72px] shrink-0 flex-col items-center justify-center rounded-xl bg-brand/10 font-bold tabular-nums text-brand active:scale-95"><span className="text-lg leading-5">{label(first.o.time).split(" ")[0]}</span><span className="text-[11px] tracking-wide">{label(first.o.time).split(" ")[1]}</span></button>}
              <button type="button" disabled={grouped} aria-expanded={show} onClick={()=>setExpanded(show?"":key)}
                className="min-h-11 min-w-0 flex-1 text-left">
                <strong className={cn("block break-words leading-snug text-text",!show && "line-clamp-2")}>{group.shulName}{!grouped && times.length>1 && <ChevronDown className={cn("ml-1 inline h-4 w-4 text-brand",show && "rotate-180")}/>}</strong>
                <span className="mt-0.5 flex items-center gap-1 text-xs">{group.distanceMiles.toFixed(1)} mi · {walking?<Footprints className="h-3.5 w-3.5"/>:<Car className="h-3.5 w-3.5"/>}<span className="sr-only">{walking?"Walk":"Drive"}</span> ~{travel} min</span>
                <span className={cn("block text-xs",!show&&"truncate")}>{show ? group.address : group.address.split(",")[0]}</span>
              </button>
              <button type="button" aria-label={(favorite?"Unstar ":"Star ")+group.shulName} aria-pressed={favorite}
                className={cn("flex h-11 w-11 shrink-0 items-center justify-center",favorite ? "text-brand":"text-text-muted")} onClick={()=>star(group)}>
                <Star className="h-5 w-5" fill={favorite?"currentColor":"none"}/>
              </button>
            </div>
            {!grouped && first && (first.tight || first.conflict) && <p className="mt-1.5 inline-block rounded-lg bg-brand/10 px-2 py-1 text-xs font-semibold text-text">{[first.tight&&"Travel time is tight",first.conflict&&"Calendar conflict"].filter(Boolean).join(" · ")}</p>}
            {show && <div className="mt-2 flex flex-wrap gap-1.5">
              {!times.length && <span className="text-xs">No upcoming times listed.</span>}
              {times.map(({o,conflict,tight,fits})=>fits && <button type="button" key={o.key} onClick={()=>choose(o)}
                className="min-h-11 rounded-lg bg-brand/10 px-3 text-xs font-semibold text-brand">{label(o.time)}{conflict?" · Conflict":""}{tight?" · Tight":""}</button>)}
              {group.sourceUrl && <a href={group.sourceUrl} target="_blank" rel="noreferrer" className="flex min-h-11 items-center px-2 text-xs font-semibold text-brand">View on ShulGo</a>}
            </div>}
          </div>;
        })}
        {results.length>limit && <button type="button" className="min-h-11 text-brand" onClick={()=>setLimit(limit+10)}>More results</button>}
        {missing.map(f=><p key={f.id} className="py-2">{f.shulName} · Outside these results. Check filters or change location in Shuls.</p>)}
        {!!results.length && <p className="py-3 text-xs">Travel times are estimates. Times from {groups.some(g=>g.sourceUrl) ? <a className="font-semibold text-brand" href="https://shulgo.com" target="_blank" rel="noreferrer">ShulGo</a> : "GoDaven"}. Confirm with the shul.</p>}
      </>}
    </div>
  </section>;
}
