"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { AlertCircle, ChevronRight, Loader2, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { useCalendarToast } from "@/components/ui/toast";
import { calendarLocationOptions, resolveLocation } from "@/features/calendar/lib/locations";
import { formatClockTime, formatDayAndTime } from "@/features/calendar/lib/time-format";
import { computeDayZmanim } from "@/features/calendar/lib/zmanim";
import { useGoalsSync } from "@/features/goals/hooks/use-goals-sync";
import { defaultCalendarPreferences, loadCalendarPreferencesFromStorage } from "@/features/settings/lib/calendar-preferences";
import { defaultDevicePreferences } from "@/features/settings/lib/device-preferences";
import type { CalendarPreferences } from "@/features/settings/types/calendar-preferences";
import { cn } from "@/lib/cn";
import { addDays, toIsoDate } from "@/lib/date";
import { milesText } from "@/lib/distance";
import { useShulConditions } from "../hooks/use-shul-conditions";
import { useShulLocation } from "../hooks/use-shul-location";
import { useShulSchedules } from "../hooks/use-shul-schedules";
import { addMinyanToCalendar } from "../lib/add-minyan-to-calendar";
import { isSavedShul, shulIds } from "../lib/consolidate-shuls";
import { addFavorite, getFavoriteIds, removeFavorite } from "../lib/favorites";
import { driveText, hasPassed, leaveText } from "../lib/format";
import type { GeocodedLocation } from "../lib/geocode";
import { isSelectableMinyan, pickMinyan } from "../lib/minyan-selection";
import { checkAlreadyDavened } from "../lib/prayer-completion";
import { getCurrentPrayer, getPrayerLabel } from "../lib/prayer-detector";
import { DEFAULT_CLOSEST_LIMIT, DEFAULT_SHUL_FILTERS, orderShuls, readShulSearch, savePersistedShulsSettings, type ShulFilters } from "../lib/search-settings";
import { sectionize, type ShulSections } from "../lib/sectionize";
import type { ShulConditionTarget } from "../types/conditions";
import type { MinyanOccurrence, Prayer, ShulGroup } from "../types/minyan";
import { LocationSearch } from "./location-search";
import { ShulCard } from "./shul-card";
import { ShulDetails } from "./shul-details";
import { ShulsBar, ShulsStatus, ShulsTools } from "./shuls-controls";
import type { MapShul } from "./shuls-map";

const ShulsMap = dynamic(
  () => import("@/features/shuls/components/shuls-map").then((module) => module.ShulsMap),
  { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-surfaceMuted" /> },
);

const PRAYER_ORDER: Prayer[] = ["shacharit", "mincha", "maariv"];
type MapMode = "next" | "all" | "saved";
type SectionId = keyof ShulSections;
/** Closed until someone opens them, so the list starts with what's near and soon. */
const START_CLOSED: SectionId[] = ["discover", "noTimes"];

function getSmartPrayer(detectedPrayer: Prayer, davenedToday: Record<Prayer, boolean>): Prayer {
  const startIndex = Math.max(0, PRAYER_ORDER.indexOf(detectedPrayer));
  for (let index = startIndex; index < PRAYER_ORDER.length; index += 1) {
    const prayer = PRAYER_ORDER[index]!;
    if (!davenedToday[prayer]) return prayer;
  }
  return detectedPrayer;
}

function getPreferenceLocation(prefs: CalendarPreferences): GeocodedLocation | undefined {
  if ((prefs.locationKey==="zip"||prefs.locationKey==="my-location")&&prefs.customLocation) {
    return {
      lat: prefs.customLocation.lat,
      lng: prefs.customLocation.lng,
      label: prefs.customLocation.label,
    };
  }

  const option = calendarLocationOptions.find((location) => location.key === prefs.locationKey);
  return option ? { lat: option.lat, lng: option.lng, label: option.label } : undefined;
}

function minutesSinceMidnight(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

function getTargetIsoDate(dateOffset: number): string {
  return toIsoDate(addDays(new Date(), dateOffset));
}

function getMaarivWindowKey(prayer: Prayer, dateOffset: number): string {
  if (prayer !== "maariv" || dateOffset !== 0) return "day";
  return minutesSinceMidnight(new Date()) < 6 * 60 ? "overnight" : "evening";
}

function normalizeSearchValue(value: string): string {
  return value.trim().toLowerCase();
}

function shulMatchesSearch(group: ShulGroup, query: string): boolean {
  if (!query) return true;
  return [
    group.shulName,
    group.address,
    group.rabbi ?? "",
    group.nusach,
  ].some((value) => value.toLowerCase().includes(query));
}

function hasUpcomingOccurrence(group: ShulGroup, dateOffset: number): boolean {
  if (dateOffset !== 0) return group.occurrences.length > 0;
  return group.occurrences.some((occurrence) => !hasPassed(occurrence, dateOffset));
}

export function ShulsWorkspace({ storageScope }: { storageScope: string }) {
  // Adding a minyan saves through the same sync as the planner, so it reaches the server now.
  const { goals: calendarGoals, setGoals: setCalendarGoals, dayAssignments: calendarAssignments, setDayAssignments: setCalendarAssignments, storageLoaded: calendarLoaded } = useGoalsSync(storageScope);
  const showAdded = useCalendarToast();
  const listRef = useRef<HTMLDivElement>(null);

  const [prefs, setPrefs] = useState<CalendarPreferences>(defaultCalendarPreferences);
  const [device,setDevice]=useState(defaultDevicePreferences);

  const [manualLocation, setManualLocation] = useState<GeocodedLocation | null>(null);

  const isUsingGps = manualLocation === null;

  const [detectedPrayer, setDetectedPrayer] = useState<Prayer>("maariv");
  const [davenedToday, setDavenedToday] = useState<Record<Prayer, boolean>>({
    shacharit: false,
    mincha: false,
    maariv: false,
  });

  const [filters, setFilters] = useState<ShulFilters>(DEFAULT_SHUL_FILTERS);
  const [dateOffset, setDateOffset] = useState(0);
  const [storedFavoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [locationOpen, setLocationOpen] = useState(false);
  const [shulSearch, setShulSearch] = useState("");
  const [mapMode, setMapMode] = useState<MapMode>("next");
  const [mobileView, setMobileView] = useState<"map" | "list">("map");
  const [sortMode, setSortMode] = useState<"nearest" | "soonest">("nearest");
  const [closed, setClosed] = useState<Set<SectionId>>(new Set(START_CLOSED));
  const [addedKey, setAddedKey] = useState<string | null>(null);
  // What is open: one shul (and maybe one of its times), or a bunch of pins that sit on top of each other.
  const [selectedShulId, setSelectedShulId] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [clusterIds, setClusterIds] = useState<string[]>([]);
  function clearSelection() { setSelectedShulId(null); setSelectedKey(null); setClusterIds([]); }

  const hasPersistedFiltersRef = useRef(false);
  const [settingsHydratedScope, setSettingsHydratedScope] = useState<string | null>(null);
  const { location, source: locationSource } = useShulLocation(
    settingsHydratedScope === storageScope, manualLocation, getPreferenceLocation(prefs),
  );
  const searchLat = location?.lat ?? null;
  const searchLng = location?.lng ?? null;
  const locationLabel = location?.label ?? "Finding your location";
  const {groups:shulGroups,knownDirectory,loading,refetching,warning:scheduleWarning,directoryLimited,retry:retrySchedules}=useShulSchedules({lat:searchLat,lng:searchLng,distance:filters.distanceMi,nusach:filters.nusach,dateOffset,dateKey:getTargetIsoDate(dateOffset),maarivWindow:getMaarivWindowKey("maariv",dateOffset),activePrayer:filters.prayer,enabled:settingsHydratedScope===storageScope});
  const favoriteIds=useMemo(()=>new Set([...storedFavoriteIds,...[...shulGroups,...knownDirectory].filter(g=>isSavedShul(g,storedFavoriteIds)).map(g=>g.shulId)]),[storedFavoriteIds,shulGroups,knownDirectory]);
  const waitingForLocation=searchLat===null||searchLng===null;

  useEffect(() => {
    const stored = loadCalendarPreferencesFromStorage(storageScope);
    const merged = { ...defaultCalendarPreferences, ...(stored ?? {}) };
    setPrefs(merged);
  }, [storageScope]);

  useEffect(() => {
    setSettingsHydratedScope(null);
    const search = readShulSearch(storageScope);
    setDevice(search.device);
    setMobileView(search.device.shulsStartView);
    setSortMode(search.device.shulsSort);
    hasPersistedFiltersRef.current = search.rememberPrayer;
    setFilters(search.filters);
    setManualLocation(search.manualLocation);
    setSettingsHydratedScope(storageScope);
  }, [storageScope]);

  useEffect(() => {
    if (settingsHydratedScope !== storageScope) return;
    savePersistedShulsSettings(storageScope, filters, manualLocation, DEFAULT_CLOSEST_LIMIT);
  }, [storageScope, filters, manualLocation, settingsHydratedScope]);

  const refreshFavorites = () => setFavoriteIds(getFavoriteIds());
  useEffect(refreshFavorites, []);

  useEffect(() => {
    const location = resolveLocation(prefs);
    if (!location) return;

    const zmanim = computeDayZmanim(new Date(), location, prefs.timeFormat);
    if (!zmanim) return;

    const nextDetectedPrayer = getCurrentPrayer(zmanim) ?? "maariv";
    const nextDavenedToday = {
      shacharit: checkAlreadyDavened(storageScope, "shacharit"),
      mincha: checkAlreadyDavened(storageScope, "mincha"),
      maariv: checkAlreadyDavened(storageScope, "maariv"),
    };

    setDetectedPrayer(nextDetectedPrayer);
    setDavenedToday(nextDavenedToday);
    if (!hasPersistedFiltersRef.current) {
      setFilters((current) => ({
        ...current,
        prayer: getSmartPrayer(nextDetectedPrayer, nextDavenedToday),
      }));
    }
  }, [prefs, storageScope]);

  useEffect(() => { clearSelection(); setAddedKey(null); }, [searchLat, searchLng, filters.distanceMi, filters.nusach, filters.prayer, dateOffset]);

  const query = normalizeSearchValue(shulSearch);
  const groups = useMemo(() => orderShuls(
    shulGroups.map(group => ({ ...group, occurrences: group.occurrences.filter(o => o.prayer === filters.prayer) })).filter(group => shulMatchesSearch(group, query)),
    sortMode), [shulGroups, filters.prayer, query, sortMode]);
  const available = groups.filter(group => hasUpcomingOccurrence(group, dateOffset));
  const inNext90 = dateOffset === 0 ? groups.flatMap(group => group.occurrences).filter(o => o.minutesUntil >= 0 && o.minutesUntil <= 90).length : 0;
  const pickFor = (group: ShulGroup) => pickMinyan(group.occurrences, dateOffset, group.shulId === selectedShulId ? selectedKey : null);

  // The list, in sections. Each is one line here, so a new one is too.
  const found = useMemo(() => sectionize(groups, favoriteIds, group => hasUpcomingOccurrence(group, dateOffset)), [groups, favoriteIds, dateOffset]);
  const onlyNoTimes = found.noTimes.length === groups.length;
  const noTimesTitle = scheduleWarning ? "Times not available" : onlyNoTimes ? "Nearby shuls" : dateOffset === 0 ? "No times listed today" : dateOffset === 1 ? "No times listed tomorrow" : "No times listed";
  const hasSelected = (id: SectionId) => found[id].some(group => group.shulId === selectedShulId);
  const sections = ([
    { id: "favorites", title: "My shuls" },
    { id: "closest", title: sortMode === "soonest" ? "Soonest minyanim" : "Nearest with minyan" },
    { id: "discover", title: "More nearby minyanim", canClose: true },
    { id: "expired", title: dateOffset === 0 ? "Missed today" : "Earlier times", canClose: true, forceOpen: !!query },
    { id: "noTimes", title: noTimesTitle, canClose: !onlyNoTimes, hide: !filters.showShulsWithoutTimes && !onlyNoTimes && !hasSelected("noTimes") },
  ] as { id: SectionId; title: string; canClose?: boolean; forceOpen?: boolean; hide?: boolean }[])
    .filter(section => found[section.id].length && !section.hide)
    .map(section => ({ ...section, groups: found[section.id], open: !section.canClose || section.forceOpen || !closed.has(section.id) || hasSelected(section.id) }));
  const listed = sections.flatMap(section => section.open ? section.groups : []);
  const listedKey = listed.map(group => group.shulId).join();

  useEffect(() => {
    const list = listRef.current;
    if (!selectedShulId || !list || list.offsetParent === null) return;
    const selected = Array.from(list.querySelectorAll<HTMLElement>("[data-shul]")).find(el => el.dataset.shul === selectedShulId);
    if (!selected) return;
    if (window.innerWidth < 1024) { selected.scrollIntoView({ block: "nearest", behavior: "smooth" }); return; }
    const box = selected.getBoundingClientRect(), view = list.getBoundingClientRect();
    if (box.top < view.top || box.bottom > view.bottom) list.scrollTo({ top: list.scrollTop + box.top - view.top, behavior: "smooth" });
  }, [selectedShulId, listedKey, mobileView]);

  const mapShuls = useMemo<MapShul[]>(() => {
    const source = loading ? knownDirectory.filter(group => shulMatchesSearch(group, query)) : groups;
    return source.filter(group => {
      if (group.shulId === selectedShulId) return true;
      if (mapMode === "saved") return favoriteIds.has(group.shulId);
      if (loading) return true;
      if (!filters.showShulsWithoutTimes && !group.occurrences.length) return false;
      return mapMode === "all" || hasUpcomingOccurrence(group, dateOffset);
    }).map(group => {
      const next = pickMinyan(group.occurrences, dateOffset, group.shulId === selectedShulId ? selectedKey : null);
      return { shulId: group.shulId, shulName: group.shulName, lat: group.lat, lng: group.lng, distanceMiles: group.distanceMiles, nextTime: next?.time, minutesUntil: next?.minutesUntil };
    });
  }, [groups, mapMode, favoriteIds, dateOffset, loading, knownDirectory, query, filters.showShulsWithoutTimes, selectedKey, selectedShulId]);

  // Driving times for the open shul and the first few on the list.
  const selectedGroup = groups.find(group => group.shulId === selectedShulId) ?? (loading ? knownDirectory.find(group => group.shulId === selectedShulId) : undefined);
  const targetIsoDate = getTargetIsoDate(dateOffset);
  const targets: ShulConditionTarget[] = [...new Set([...(selectedGroup ? [selectedGroup] : []), ...listed])].flatMap(group => {
    const next = pickFor(group);
    return next && isSelectableMinyan(next, dateOffset) ? [{ shulId: group.shulId, shulName: group.shulName, lat: group.lat, lng: group.lng, distanceMiles: group.distanceMiles, time: next.time, minutesUntil: next.minutesUntil }] : [];
  }).slice(0, 8);
  const conditions = useShulConditions({ lat: searchLat, lng: searchLng, targetDate: targetIsoDate, prayerLabel: getPrayerLabel(filters.prayer), targets });
  const showDriving = device.shulsTravelHints && device.shulsTravelMode !== "walking";
  const routeTo = (shulId: string) => showDriving ? conditions?.routes[shulId] : undefined;

  const withRoute = targets.filter(target => routeTo(target.shulId));
  const nudgeTo = withRoute.find(target => target.shulId === selectedShulId) ?? [...withRoute].sort((a, b) => a.distanceMiles - b.distanceMiles)[0];
  const nudgeRoute = nudgeTo && routeTo(nudgeTo.shulId);
  const nudge = nudgeTo && nudgeRoute && dateOffset === 0 && nudgeTo.minutesUntil <= 90 && (device.shulsTravelMode === "driving" || nudgeRoute.distanceMiles >= 0.25)
    ? `${nudgeTo.shulId === selectedShulId ? "Selected shul" : "Nearest minyan"}: ${milesText(nudgeRoute.distanceMiles)} · ${driveText(nudgeRoute)} · ${leaveText(nudgeTo.minutesUntil, nudgeRoute.durationMinutes, device.shulsArrivalBuffer)}` : null;

  function openShul(shulId: string) {
    setClusterIds([]);
    if (shulId !== selectedShulId) setSelectedKey(null);
    setSelectedShulId(shulId);
    // Keep its section open after it closes, so the list doesn't jump.
    setClosed(was => new Set([...was].filter(id => !found[id].some(group => group.shulId === shulId))));
  }
  useEffect(() => { if (!loading && selectedShulId && !selectedGroup) clearSelection(); }, [loading, selectedShulId, selectedGroup]);

  function handleAdd(occurrence: MinyanOccurrence) {
    if(!calendarLoaded||addedKey===occurrence.key||!isSelectableMinyan(occurrence,dateOffset))return;
    const planned = addMinyanToCalendar(calendarGoals, calendarAssignments, {
      prayer: occurrence.prayer,
      shulName: occurrence.shulName,
      address: occurrence.address,
      time: occurrence.time,
      date: targetIsoDate,
    });
    const { result } = planned;
    setCalendarGoals(planned.goals);
    setCalendarAssignments(planned.assignments);

    setAddedKey(occurrence.key);

    showAdded({
      // Without a goal for this prayer, the plan is already named after the shul.
      what: result.goalTitle.includes(occurrence.shulName) ? result.goalTitle : `${result.goalTitle} · ${occurrence.shulName}`,
      when: formatDayAndTime(targetIsoDate, occurrence.time, prefs.timeFormat),
      switched: result.kind === "replaced",
      date: targetIsoDate,
      assignmentId: result.assignmentId,
    });
  }

  function handleToggleFavorite(group: ShulGroup) {
    if (favoriteIds.has(group.shulId)) {
      for(const id of shulIds(group)) removeFavorite(id);
    } else {
      const sample: MinyanOccurrence = group.occurrences[0] ?? {
        key: group.shulId,
        shulId: group.shulId,
        shulName: group.shulName,
        address: group.address,
        lat: group.lat,
        lng: group.lng,
        nusach: group.nusach,
        phone: group.phone,
        rabbi: group.rabbi,
        prayer: filters.prayer,
        time: "00:00",
        distanceMiles: group.distanceMiles,
        minutesUntil: 0,
      };
      addFavorite({...sample,shulId:group.shulId,shulName:group.shulName,address:group.address});
    }
    refreshFavorites();
  }

  function resetSmartDefaults() {
    setDateOffset(0);
    setFilters({ ...DEFAULT_SHUL_FILTERS, prayer: getSmartPrayer(detectedPrayer, davenedToday) });
    setClosed(new Set(START_CLOSED));
    setShulSearch("");
    setMapMode("next");
  }

  const renderDetails = (group: ShulGroup, onViewMap?: () => void) => (
    <ShulDetails key={`${group.shulId}:${filters.prayer}:${targetIsoDate}`} group={group} selectedKey={selectedKey} prayer={filters.prayer} timeFormat={prefs.timeFormat} dateOffset={dateOffset} pending={loading}
      isFavorite={favoriteIds.has(group.shulId)} addedKey={addedKey} travelMode={device.shulsTravelMode} route={routeTo(group.shulId)}
      onSelectMinyan={minyan => setSelectedKey(minyan.key)} onClose={clearSelection} onAdd={handleAdd} onToggleFavorite={() => handleToggleFavorite(group)} onViewMap={onViewMap} />
  );
  const renderCard = (group: ShulGroup) => group.shulId === selectedShulId ? renderDetails(group, () => setMobileView("map")) : (
    <ShulCard key={group.shulId} group={group} prayer={filters.prayer} isFavorite={favoriteIds.has(group.shulId)} addedKey={addedKey} timeFormat={prefs.timeFormat} dateOffset={dateOffset}
      route={routeTo(group.shulId)} arrivalBuffer={device.shulsArrivalBuffer} preferDriving={device.shulsTravelMode === "driving"} onOpen={() => openShul(group.shulId)} onAdd={handleAdd} />
  );
  const searching = loading || waitingForLocation;
  const cluster = clusterIds.map(id => mapShuls.find(shul => shul.shulId === id)).filter((shul): shul is MapShul => !!shul);
  const listTitle = searching ? "Minyanim" : `${available.length} shuls with times`;
  const headSelect = "border-transparent bg-transparent text-right text-sm text-brand";
  const panel = "min-w-0 rounded-2xl border border-line bg-surface";

  return (
    <>
      <ShulsBar dateOffset={dateOffset} onDate={setDateOffset} prayer={filters.prayer} onPrayer={prayer => setFilters(was => ({ ...was, prayer }))} />
      <ShulsTools place={locationLabel} onPlace={() => setLocationOpen(true)} view={mobileView} onView={setMobileView} search={shulSearch} onSearch={setShulSearch} filters={filters} onFilters={change => setFilters(was => ({ ...was, ...change }))} />
      <ShulsStatus davened={dateOffset === 0 && davenedToday[filters.prayer]} conditions={conditions} nudge={nudge} onNudge={() => { if (nudgeTo) { if (mapMode === "saved") setMapMode("next"); openShul(nudgeTo.shulId); } }} />
      {(scheduleWarning || refetching) && <div role="status" className="flex items-center gap-1.5 px-1 text-xs text-text-muted">
        {scheduleWarning ? <><AlertCircle className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" /><span className="flex-1">{scheduleWarning}</span><button type="button" onClick={retrySchedules} className="flex min-h-11 shrink-0 items-center gap-1 font-semibold text-brand"><RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />Retry</button></>
          : <><Loader2 className="h-3.5 w-3.5 animate-spin text-brand" aria-hidden="true" />Updating times…</>}
      </div>}

      <div className={cn(panel, "flex flex-col overflow-hidden lg:h-[calc(100dvh-13rem)] lg:min-h-[520px] lg:flex-row")}>
        <div ref={listRef} className={cn("w-full min-w-0 shrink-0 flex-col border-line lg:flex lg:w-[390px] lg:overflow-y-auto lg:border-r xl:w-[440px]", mobileView === "list" ? "flex" : "hidden")}>
          <PanelHead title={listTitle}>
            <Select aria-label="Sort minyan results" className={headSelect} value={sortMode} onChange={e => setSortMode(e.target.value === "soonest" ? "soonest" : "nearest")}><option value="nearest">Nearest</option><option value="soonest">Soonest</option></Select>
          </PanelHead>
          {searching || (refetching && !sections.length) ? <LoadingMinyan prayer={filters.prayer} locating={waitingForLocation} onMap={() => setMobileView("map")} />
            : !sections.length ? <div className="space-y-3 p-8 text-center"><p className="text-sm font-semibold text-text">No shuls match</p><p className="text-sm text-text-muted">Try looking farther, or any nusach.</p><Button size="sm" variant="secondary" onClick={resetSmartDefaults}>Start over</Button></div>
            : sections.map(section => {
              const title = <><span className="flex-1 text-xs font-semibold text-text-muted">{section.title} · {section.groups.length}</span>{section.canClose && <ChevronRight className={cn("h-4 w-4 text-text-muted transition-transform", section.open && "rotate-90")} aria-hidden="true" />}</>;
              const head = "flex w-full items-center bg-surfaceMuted px-4 text-left";
              return (
                <section key={section.id} aria-label={section.title}>
                  {section.canClose ? <button type="button" aria-expanded={section.open} onClick={() => setClosed(was => { const next = new Set(was); if (!next.delete(section.id)) next.add(section.id); return next; })} className={cn(head, "min-h-11")}>{title}</button> : <h2 className={cn(head, "min-h-9")}>{title}</h2>}
                  {section.open && <div className="divide-y divide-line/60">{section.groups.map(renderCard)}</div>}
                </section>
              );
            })}
        </div>

        <div className={cn("min-w-0 flex-col lg:flex lg:flex-1", mobileView === "map" ? "flex" : "hidden")}>
          <PanelHead title="On the map">
            <Select aria-label="Show on the map" className={headSelect} value={mapMode} onChange={e => { setMapMode(e.target.value as MapMode); clearSelection(); }}><option value="next">Upcoming</option><option value="all">All shuls</option><option value="saved">My shuls</option></Select>
          </PanelHead>
          <div className="relative isolate h-[clamp(240px,37dvh,360px)] min-h-0 shrink-0 overflow-hidden bg-surfaceMuted lg:h-auto lg:flex-1">
            {searching && <div role="status" className="pointer-events-none absolute bottom-8 left-3 z-[1200] flex max-w-[calc(100%-5rem)] items-center gap-2 rounded-lg border border-line bg-surface px-2.5 py-2 text-xs font-semibold text-text"><Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand" aria-hidden="true" />{waitingForLocation ? "Finding location…" : `Loading ${getPrayerLabel(filters.prayer)} times…`}</div>}
            {searchLat !== null && searchLng !== null && <ShulsMap zoomPreference={device.shulsMapZoom} shuls={mapShuls} selectedShulId={selectedShulId} onSelect={openShul} onCluster={ids => { clearSelection(); setClusterIds(ids); }}
              userLat={searchLat} userLng={searchLng} distanceMi={filters.distanceMi} locationSource={locationSource} favoriteIds={favoriteIds} timeFormat={prefs.timeFormat} />}
          </div>
          {cluster.length > 0 && <section aria-label="Nearby shuls in this group" className="shrink-0 border-t border-line px-4 py-2">
            <div className="flex items-center justify-between"><h2 className="text-sm font-bold text-text">{cluster.length} nearby shuls</h2><button type="button" aria-label="Close nearby shuls" onClick={clearSelection} className="-mr-3 flex h-11 w-11 items-center justify-center text-text-muted"><X className="h-5 w-5" /></button></div>
            <div className="divide-y divide-line/60 lg:max-h-[190px] lg:overflow-y-auto">{cluster.map(shul => <button key={shul.shulId} type="button" onClick={() => openShul(shul.shulId)} className="flex min-h-11 w-full items-center justify-between gap-3 py-2 text-left text-sm font-semibold"><span className="min-w-0 flex-1 text-text">{shul.shulName}</span><span className="shrink-0 tabular-nums text-info">{formatClockTime(shul.nextTime, prefs.timeFormat) ?? "No time listed"}</span></button>)}</div>
          </section>}
          {selectedGroup && !locationOpen && <div className="border-t border-line lg:hidden">{renderDetails(selectedGroup)}</div>}
        </div>
      </div>

      {mobileView === "map" && !selectedGroup && !cluster.length && <div className={cn(panel, "lg:hidden")}>
        <div className="flex items-center justify-between gap-2 border-b border-line px-4"><h2 className="text-sm font-semibold text-text">Nearby minyanim{inNext90 > 0 && <span className="font-normal text-text-muted"> · {inNext90} in 90 min</span>}</h2><button type="button" onClick={() => setMobileView("list")} className="min-h-11 text-sm font-semibold text-brand">See list</button></div>
        {searching ? <LoadingMinyan prayer={filters.prayer} locating={waitingForLocation} /> : available.length ? <div className="divide-y divide-line/60">{available.slice(0, 3).map(renderCard)}</div>
          : <p className="p-4 text-sm text-text-muted">No upcoming times. Try another tefillah, day or a wider area.</p>}
      </div>}
      <p className="px-1 text-xs leading-relaxed text-text-muted">Times from {shulGroups.some(group => group.sourceUrl) ? <a className="font-semibold text-brand" href="https://shulgo.com" target="_blank" rel="noreferrer">ShulGo</a> : "GoDaven"}. They can change, so check with the shul before you go.{directoryLimited && " Only the nearest shuls are listed."}</p>
      <LocationSearch
        open={locationOpen}
        onClose={() => setLocationOpen(false)}
        currentLocationLabel={locationLabel}
        isUsingGps={isUsingGps}
        onSelectLocation={(location) => {
          setManualLocation(location);
          clearSelection();
        }}
        onUseGps={() => {
          setManualLocation(null);
          clearSelection();
        }}
        savedLocation={getPreferenceLocation(prefs)}
      />
    </>
  );
}

/** The same line on top of the list and the map: what this is, and one choice about it. */
function PanelHead({ title, children }: { title: string; children: ReactNode }) {
  return <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line pl-4 pr-1"><span className="text-sm font-semibold text-text">{title}</span>{children}</div>;
}

function LoadingMinyan({prayer,locating=false,onMap}:{prayer:Prayer;locating?:boolean;onMap?:()=>void}){
 return <div role="status" className="flex items-center gap-3 px-4 py-5"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft"><Loader2 className="h-5 w-5 animate-spin text-brand"/></div><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-text">{locating?"Finding your location":"Finding "+getPrayerLabel(prayer)+" minyanim"}</p><p className="mt-0.5 text-xs text-text-muted">{locating?"You can also choose a location above.":"You can switch prayers or explore the map."}</p></div>{onMap&&<button type="button" onClick={onMap} className="min-h-11 shrink-0 text-xs font-semibold text-brand lg:hidden">Map →</button>}</div>;
}
