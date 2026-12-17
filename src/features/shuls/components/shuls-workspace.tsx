"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Circle, Clock, MapPin, Search, Star, X, Map, List, RefreshCw, Loader2, AlertCircle } from "lucide-react";
import { defaultDevicePreferences,loadDevicePreferences } from "@/features/settings/lib/device-preferences";
import { defaultCalendarPreferences, loadCalendarPreferencesFromStorage } from "@/features/settings/lib/calendar-preferences";
import type { CalendarPreferences } from "@/features/settings/types/calendar-preferences";
import { calendarLocationOptions, resolveLocation } from "@/features/calendar/lib/locations";
import { computeDayZmanim } from "@/features/calendar/lib/zmanim";
import { addMinyanToCalendar } from "@/features/shuls/lib/add-minyan-to-calendar";
import { pickMinyan,isSelectableMinyan } from "@/features/shuls/lib/minyan-selection";
import { isSavedShul, shulIds } from "@/features/shuls/lib/consolidate-shuls";
import { addFavorite, getFavoriteIds, removeFavorite } from "@/features/shuls/lib/favorites";
import { useShulSchedules } from "@/features/shuls/hooks/use-shul-schedules";
import { checkAlreadyDavened } from "@/features/shuls/lib/prayer-completion";
import { getCurrentPrayer, getPrayerLabel } from "@/features/shuls/lib/prayer-detector";
import { sectionize } from "@/features/shuls/lib/sectionize";
import type { ShulFilters } from "@/features/shuls/components/filter-popover";
import { LocationSearch } from "@/features/shuls/components/location-search";
import { SectionHeader } from "@/features/shuls/components/section-header";
import { ShulCard } from "@/features/shuls/components/shul-card";
import { SelectedMapShul } from "@/features/shuls/components/selected-map-shul";
import { SmartBar } from "@/features/shuls/components/smart-bar";
import { useToast } from "@/features/shuls/components/toast-stack";
import type { GeocodedLocation } from "@/features/shuls/lib/geocode";
import type { RouteInsight, ShulConditionsResponse, ShulConditionTarget } from "@/features/shuls/types/conditions";
import type { MinyanOccurrence, Prayer, ShulGroup } from "@/features/shuls/types/minyan";
import type { MapShul } from "@/features/shuls/components/shuls-map";
import { addDays, toIsoDate } from "@/lib/date";
import { cn } from "@/lib/cn";

const ShulsMap = dynamic(
  () => import("@/features/shuls/components/shuls-map").then((module) => module.ShulsMap),
  { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-slate-100" /> },
);

const PRAYER_ORDER: Prayer[] = ["shacharit", "mincha", "maariv"];
const SHULS_SETTINGS_STORAGE_KEY = "beseder.shuls.settings.v1";
type MapMode = "next" | "all" | "saved";
type LocationSource = "gps" | "manual" | "saved";
const CLOSEST_LIMIT_OPTIONS = [5, 10, 15, 20] as const;
type ClosestLimit = typeof CLOSEST_LIMIT_OPTIONS[number];
const DEFAULT_CLOSEST_LIMIT: ClosestLimit = 5;

const NUSACH_LABELS: Record<string, string> = {
  ashkenaz: "Ashkenaz",
  sfard: "Sfard",
  sephardi: "Sephardi",
  chabad: "Chabad",
  temanim: "Temanim",
  custom: "Other / unspecified",
};

const DEFAULT_SHUL_FILTERS: ShulFilters = {
  prayer: "maariv",
  nusach: "all",
  distanceMi: 5,
  showShulsWithoutTimes: true,
};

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

function isPrayer(value: unknown): value is Prayer {
  return value === "shacharit" || value === "mincha" || value === "maariv";
}

function isNusachFilter(value: unknown): value is ShulFilters["nusach"] {
  return value === "all" || value === "ashkenaz" || value === "sfard";
}

function isDistanceFilter(value: unknown): value is ShulFilters["distanceMi"] {
  return value === 0.5 || value === 1 || value === 2 || value === 5;
}

function isClosestLimit(value: unknown): value is ClosestLimit {
  return typeof value === "number" && CLOSEST_LIMIT_OPTIONS.some((option) => option === value);
}

function getSettingsStorageKey(storageScope: string): string {
  return `${SHULS_SETTINGS_STORAGE_KEY}::${storageScope}`;
}

function loadPersistedShulsSettings(storageScope: string): {
  filters?: ShulFilters;
  manualLocation?: GeocodedLocation | null;
  closestLimit?: ClosestLimit;
} | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(getSettingsStorageKey(storageScope));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      filters?: Partial<ShulFilters>;
      manualLocation?: Partial<GeocodedLocation> | null;
      closestLimit?: unknown;
    };
    const filters = parsed.filters;
    const nextFilters = filters &&
      isPrayer(filters.prayer) &&
      isNusachFilter(filters.nusach) &&
      isDistanceFilter(filters.distanceMi) &&
      typeof filters.showShulsWithoutTimes === "boolean"
        ? {
            prayer: filters.prayer,
            nusach: filters.nusach,
            distanceMi: filters.distanceMi,
            showShulsWithoutTimes: filters.showShulsWithoutTimes,
          }
        : undefined;
    const location = parsed.manualLocation;
    const nextManualLocation = location &&
      typeof location.lat === "number" &&
      typeof location.lng === "number" &&
      typeof location.label === "string"
        ? { lat: location.lat, lng: location.lng, label: location.label }
        : null;
    const nextClosestLimit = isClosestLimit(parsed.closestLimit) ? parsed.closestLimit : undefined;
    return { filters: nextFilters, manualLocation: nextManualLocation, closestLimit: nextClosestLimit };
  } catch {
    return null;
  }
}

function savePersistedShulsSettings(
  storageScope: string,
  filters: ShulFilters,
  manualLocation: GeocodedLocation | null,
  closestLimit: ClosestLimit,
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      getSettingsStorageKey(storageScope),
      JSON.stringify({ filters, manualLocation, closestLimit }),
    );
  } catch {
    // Ignore localStorage quota or privacy-mode failures.
  }
}

function formatTime(hhmm: string, timeFormat: "12h" | "24h"): string {
  const [hour, minute] = hhmm.split(":").map(Number);
  if (timeFormat === "12h") {
    const period = (hour ?? 0) >= 12 ? "PM" : "AM";
    const h12 = (hour ?? 0) % 12 || 12;
    return `${h12}:${(minute ?? 0).toString().padStart(2, "0")} ${period}`;
  }
  return hhmm;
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
  return group.occurrences.some((occurrence) => occurrence.minutesUntil >= -5);
}

function formatDriveMinutes(minutes: number): string {
  return minutes <= 1 ? "1 min drive" : `${minutes} min drive`;
}

function formatDistance(distance: number): string {
  return distance < 0.1 ? "< 0.1 mi" : `${distance.toFixed(2)} mi`;
}

function formatLeaveHint(minutesUntil: number, route: RouteInsight,bufferMins=2): string {
  const leaveIn = minutesUntil - route.durationMinutes - bufferMins;
  const arrivalMargin = minutesUntil - route.durationMinutes;

  if (arrivalMargin < -2) return "too tight";
  if (leaveIn <= 0) return "leave now";
  if (leaveIn < 60) return `leave in ${leaveIn} min`;
  const hours = Math.floor(leaveIn / 60);
  const mins = leaveIn % 60;
  return mins === 0 ? `leave in ${hours}h` : `leave in ${hours}h ${mins}m`;
}

export function ShulsWorkspace({ storageScope }: { storageScope: string }) {
  const toast = useToast();
  const listRef = useRef<HTMLDivElement>(null);
  const [clusterIds,setClusterIds]=useState<string[]>([]);

  const [prefs, setPrefs] = useState<CalendarPreferences>(defaultCalendarPreferences);
  const [device,setDevice]=useState(defaultDevicePreferences);

  const [gpsLat, setGpsLat] = useState<number | null>(null);
  const [gpsLng, setGpsLng] = useState<number | null>(null);
  const [gpsLabel, setGpsLabel] = useState("Finding your location");
  const [gpsSource, setGpsSource] = useState<Exclude<LocationSource, "manual">>("gps");
  const [manualLocation, setManualLocation] = useState<GeocodedLocation | null>(null);

  const searchLat = manualLocation?.lat ?? gpsLat;
  const searchLng = manualLocation?.lng ?? gpsLng;
  const locationLabel = manualLocation?.label ?? gpsLabel;
  const locationSource: LocationSource = manualLocation ? "manual" : gpsSource;
  const isUsingGps = manualLocation === null;

  const [detectedPrayer, setDetectedPrayer] = useState<Prayer>("maariv");
  const [davenedToday, setDavenedToday] = useState<Record<Prayer, boolean>>({
    shacharit: false,
    mincha: false,
    maariv: false,
  });

  const [filters, setFilters] = useState<ShulFilters>(DEFAULT_SHUL_FILTERS);
  const [closestLimit, setClosestLimit] = useState<ClosestLimit>(DEFAULT_CLOSEST_LIMIT);


  const [dateOffset, setDateOffset] = useState(0);

  const [storedFavoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [locationOpen, setLocationOpen] = useState(false);
  const [expandedShulId, setExpandedShulId] = useState<string | null>(null);
  const [selectedShulId, setSelectedShulId] = useState<string | null>(null);
  const [addedKeys, setAddedKeys] = useState<Set<string>>(new Set());
  const [selectedMinyan,setSelectedMinyan]=useState<{shulId:string;key:string}|null>(null);
  const [discoverCollapsed, setDiscoverCollapsed] = useState(true);
  const [expiredCollapsed, setExpiredCollapsed] = useState(false);
  const [noTimesCollapsed, setNoTimesCollapsed] = useState(true);
  const [shulSearch, setShulSearch] = useState("");
  const [mapMode, setMapMode] = useState<MapMode>("next");
  const [mobileView,setMobileView]=useState<"map"|"list">("map");
  const [sortMode,setSortMode]=useState<"nearest"|"soonest">("nearest");
  const [conditions, setConditions] = useState<ShulConditionsResponse | null>(null);

  const hasPersistedFiltersRef = useRef(false);
  const [settingsHydratedScope, setSettingsHydratedScope] = useState<string | null>(null);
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
    const stored = loadPersistedShulsSettings(storageScope);
    const device=loadDevicePreferences(storageScope);setDevice(device);
    setMobileView(device.shulsStartView);setSortMode(device.shulsSort);
    hasPersistedFiltersRef.current=!!stored?.filters&&device.shulsPrayer==="remember";
    const base=device.rememberShulFilters&&stored?.filters?stored.filters:{...DEFAULT_SHUL_FILTERS,distanceMi:device.shulsRadius,nusach:device.shulsNusach,showShulsWithoutTimes:device.shulsWithoutTimes};
    setFilters({...base,prayer:hasPersistedFiltersRef.current?stored!.filters!.prayer:base.prayer});
    setClosestLimit(DEFAULT_CLOSEST_LIMIT);
    setManualLocation(stored?.manualLocation ?? null);
    setSettingsHydratedScope(storageScope);
  }, [storageScope]);

  useEffect(() => {
    if (settingsHydratedScope !== storageScope) return;
    savePersistedShulsSettings(storageScope, filters, manualLocation, closestLimit);
  }, [storageScope, filters, manualLocation, closestLimit, settingsHydratedScope]);

  const refreshFavorites = useCallback(() => {
    setFavoriteIds(getFavoriteIds());
  }, []);

  useEffect(() => {
    refreshFavorites();
  }, [refreshFavorites]);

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

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      fallbackToPreferences();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsLat(position.coords.latitude);
        setGpsLng(position.coords.longitude);
        setGpsSource("gps");
        setGpsLabel("Finding address");
      },
      fallbackToPreferences,
      { timeout: 5000 },
    );

    function fallbackToPreferences() {
      const location = getPreferenceLocation(prefs);
      if (!location) return;
      setGpsLat(location.lat);
      setGpsLng(location.lng);
      setGpsLabel(location.label);
      setGpsSource("saved");
    }
  }, [prefs]);

  useEffect(() => {
    if (gpsSource !== "gps" || gpsLat === null || gpsLng === null) return;

    const controller = new AbortController();
    let cancelled = false;
    const params = new URLSearchParams({
      lat: String(gpsLat),
      lng: String(gpsLng),
    });

    fetch(`/api/shuls/reverse-geocode?${params.toString()}`, { signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((data: { label?: string | null } | null) => {
        if (cancelled) return;
        setGpsLabel(data?.label || "Current location");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        setGpsLabel("Current location");
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [gpsLat, gpsLng, gpsSource]);

  useEffect(()=>{
    setExpandedShulId(null);setSelectedShulId(null);setClusterIds([]);setSelectedMinyan(null);
    setAddedKeys(new Set());
  },[searchLat,searchLng,filters.distanceMi,filters.nusach,filters.prayer,dateOffset]);

  const filteredGroups = useMemo<ShulGroup[]>(() => {
    const nowMins = minutesSinceMidnight(new Date());
    const isOvernightMaariv = dateOffset === 0 && filters.prayer === "maariv" && nowMins < 6 * 60;
    return shulGroups.map((group) => ({
      ...group,
      occurrences: group.occurrences.filter((occurrence) => {
        if (occurrence.prayer !== filters.prayer) return false;
        if (isOvernightMaariv && occurrence.minutesUntil > 6 * 60) return false;
        return true;
      }),
    }));
  }, [shulGroups, filters.prayer, dateOffset]);

  const searchQuery = normalizeSearchValue(shulSearch);
  const searchedGroups = useMemo(() => {
    return filteredGroups.filter((group) => shulMatchesSearch(group, searchQuery)).sort((a,b)=>{
      if(sortMode==="soonest"){const next=(g:ShulGroup)=>Math.min(...g.occurrences.filter(o=>o.minutesUntil>=0).map(o=>o.minutesUntil),Infinity);return next(a)-next(b)||a.distanceMiles-b.distanceMiles;}
      return a.distanceMiles-b.distanceMiles;
    });
  }, [filteredGroups, searchQuery, sortMode]);

  const sections = useMemo(
    () => sectionize(
      searchedGroups,
      favoriteIds,
      (group) => hasUpcomingOccurrence(group, dateOffset),
      closestLimit,
    ),
    [searchedGroups, favoriteIds, dateOffset, closestLimit],
  );
  const forceNoTimesOpen =
    sections.favorites.length === 0 &&
    sections.closest.length === 0 &&
    sections.discover.length === 0 &&
    sections.expired.length === 0 &&
    sections.noTimes.length > 0;
  const shouldShowNoTimes = filters.showShulsWithoutTimes || forceNoTimesOpen || sections.noTimes.some(g=>g.shulId===selectedShulId);
  const expiredExpanded = !expiredCollapsed || searchQuery.length > 0;
  const noTimesExpanded = shouldShowNoTimes && (!noTimesCollapsed || forceNoTimesOpen || sections.noTimes.some(g=>g.shulId===selectedShulId));

  const flatList = useMemo<{ group: ShulGroup; position: number }[]>(() => {
    const visibleGroups = [
      ...sections.favorites,
      ...sections.closest,
      ...(discoverCollapsed ? [] : sections.discover),
      ...(expiredExpanded ? sections.expired : []),
      ...(noTimesExpanded ? sections.noTimes : []),
    ];
    return visibleGroups.map((group, index) => ({ group, position: index + 1 }));
  }, [sections, discoverCollapsed, expiredExpanded, noTimesExpanded]);

  useEffect(() => {
    if (!selectedShulId || !listRef.current || listRef.current.offsetParent===null) return;
    const list=listRef.current;
    const selected=Array.from(list.querySelectorAll<HTMLElement>("[data-shul]")).find(el=>el.dataset.shul===selectedShulId);
    if(!selected)return;
    if(window.innerWidth>=1024){const a=selected.getBoundingClientRect(),b=list.getBoundingClientRect();if(a.top<b.top||a.bottom>b.bottom)list.scrollTo({top:list.scrollTop+a.top-b.top,behavior:"smooth"});}
    else selected.scrollIntoView({block:"nearest",behavior:"smooth"});
  }, [selectedShulId, flatList, mobileView]);

  const upcomingCount = useMemo(() => {
    return filteredGroups
      .flatMap((group) => group.occurrences)
      .filter((occurrence) => occurrence.minutesUntil >= 0 && occurrence.minutesUntil <= 90).length;
  }, [filteredGroups]);

  const mapShuls = useMemo<MapShul[]>(() => {
    const source=loading?knownDirectory.filter(g=>shulMatchesSearch(g,searchQuery)):searchedGroups;
    return source.map((group, index)=>({group,position:index+1})).filter(({ group }) => {
      if (group.shulId===selectedShulId) return true;
      if (mapMode === "saved") return favoriteIds.has(group.shulId);
      if(!loading&&!filters.showShulsWithoutTimes&&!group.occurrences.length)return false;
      if (mapMode === "next") return loading||hasUpcomingOccurrence(group, dateOffset);
      return true;
    }).map(({ group, position }) => {
      const next = pickMinyan(group.occurrences,dateOffset,selectedMinyan?.shulId===group.shulId?selectedMinyan.key:null);
      return {
        shulId: group.shulId,
        shulName: group.shulName,
        address: group.address,
        lat: group.lat,
        lng: group.lng,
        distanceMiles: group.distanceMiles,
        nusach: NUSACH_LABELS[group.nusach] ?? group.nusach,
        phone: group.phone,
        rabbi: group.rabbi,
        position,
        schedulePending:loading,
        nextTime: next?.time,
        prayer: next?.prayer,
        minutesUntil: next?.minutesUntil,
      };
    });
  }, [searchedGroups, mapMode, favoriteIds, dateOffset, loading,knownDirectory,searchQuery,filters.showShulsWithoutTimes,selectedMinyan,selectedShulId]);

  const conditionTargets = useMemo<ShulConditionTarget[]>(() => {
    const selectedGroup = selectedShulId
      ? searchedGroups.find(group => group.shulId === selectedShulId)
      : undefined;
    const groups = [
      ...(selectedGroup ? [selectedGroup] : []),
      ...flatList.map(({ group }) => group),
    ];
    const seen = new Set<string>();
    const targets: ShulConditionTarget[] = [];

    for (const group of groups) {
      if (targets.length >= 8) break;
      if (seen.has(group.shulId)) continue;
      seen.add(group.shulId);

      const next = pickMinyan(group.occurrences,dateOffset,selectedMinyan?.shulId===group.shulId?selectedMinyan.key:null);
      if (!next || !isSelectableMinyan(next,dateOffset)) continue;
      targets.push({
        shulId: group.shulId,
        shulName: group.shulName,
        lat: group.lat,
        lng: group.lng,
        distanceMiles: group.distanceMiles,
        time: next.time,
        minutesUntil: next.minutesUntil,
      });
    }

    return targets;
  }, [flatList, selectedShulId, searchedGroups,dateOffset,selectedMinyan]);

  const conditionTargetKey = useMemo(() => {
    return conditionTargets
      .map((target) => `${target.shulId}:${target.time}:${target.minutesUntil}:${target.lat.toFixed(4)},${target.lng.toFixed(4)}`)
      .join("|");
  }, [conditionTargets]);
  const targetIsoDate = getTargetIsoDate(dateOffset);

  useEffect(() => {
    if (searchLat === null || searchLng === null || conditionTargets.length === 0) {
      setConditions(null);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    setConditions(null);

    fetch("/api/shuls/conditions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        origin: { lat: searchLat, lng: searchLng },
        targetDate: targetIsoDate,
        prayerLabel: getPrayerLabel(filters.prayer),
        targets: conditionTargets,
      }),
      signal: controller.signal,
    })
      .then((response) => response.ok ? response.json() : null)
      .then((data: ShulConditionsResponse | null) => {
        if (cancelled) return;
        setConditions(data);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        setConditions(null);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [searchLat, searchLng, targetIsoDate, filters.prayer, conditionTargetKey, conditionTargets]);

  const selectedRouteTarget = selectedShulId
    ? conditionTargets.find((target) => target.shulId === selectedShulId && conditions?.routes[target.shulId])
    : undefined;
  const nearestRouteTarget = [...conditionTargets]
    .filter((target) => conditions?.routes[target.shulId])
    .sort((a, b) => a.distanceMiles - b.distanceMiles)[0];
  const summaryRouteTarget = selectedRouteTarget ?? nearestRouteTarget;
  const summaryRoute = summaryRouteTarget ? conditions?.routes[summaryRouteTarget.shulId] : undefined;
  const showDrivingHints=device.shulsTravelHints&&device.shulsTravelMode!=="walking";
  const travelNudge = showDrivingHints&&summaryRouteTarget && summaryRoute && (device.shulsTravelMode==="driving"||summaryRoute.distanceMiles>=0.25) && dateOffset===0 && summaryRouteTarget.minutesUntil<=90
    ? `${selectedRouteTarget ? "Selected shul" : "Nearest minyan"}: ${formatDistance(summaryRoute.distanceMiles)} · ${formatDriveMinutes(summaryRoute.durationMinutes)} · ${formatLeaveHint(summaryRouteTarget.minutesUntil, summaryRoute,device.shulsArrivalBuffer)}`
    : null;

  function handleExpand(shulId: string) {
    setClusterIds([]);
    setSelectedMinyan(current=>current?.shulId===shulId?current:null);
    if(sections.discover.some(g=>g.shulId===shulId))setDiscoverCollapsed(false);
    if(sections.expired.some(g=>g.shulId===shulId))setExpiredCollapsed(false);
    if(sections.noTimes.some(g=>g.shulId===shulId))setNoTimesCollapsed(false);
    setExpandedShulId(shulId);
    setSelectedShulId(shulId);
  }

  function handleTravelNudgeClick() {
    if (!summaryRouteTarget) return;
    const shulId = summaryRouteTarget.shulId;

    if (sections.discover.some((group) => group.shulId === shulId)) {
      setDiscoverCollapsed(false);
    }
    if (sections.expired.some((group) => group.shulId === shulId)) {
      setExpiredCollapsed(false);
    }
    if (sections.noTimes.some((group) => group.shulId === shulId)) {
      setNoTimesCollapsed(false);
    }

    setMapMode((current) => current === "saved" && !favoriteIds.has(shulId) ? "next" : current);
    handleExpand(shulId);
  }

  function handleCollapse(shulId: string) {
    setSelectedMinyan(current=>current?.shulId===shulId?null:current);
    setExpandedShulId((current) => current === shulId ? null : current);
    setSelectedShulId((current) => current === shulId ? null : current);
  }

  function handleAdd(occurrence: MinyanOccurrence) {
    if(addedKeys.has(occurrence.key)||!isSelectableMinyan(occurrence,dateOffset))return;
    const result = addMinyanToCalendar({
      storageScope,
      prayer: occurrence.prayer,
      shulName: occurrence.shulName,
      address: occurrence.address,
      time: occurrence.time,
      durationMins: 30,
      date: targetIsoDate,
    });

    setAddedKeys(new Set([occurrence.key]));

    const verb = result.kind === "replaced" ? "Switched" : "Added";
    toast.push({
      message: `${verb} ${result.goalTitle} at ${occurrence.shulName}`,
      subtext: `${formatTime(occurrence.time, prefs.timeFormat)} · ${new Date(targetIsoDate + "T00:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}`,
      href: `/planner?view=day&date=${encodeURIComponent(targetIsoDate)}&focus=${encodeURIComponent(result.assignmentId)}`,
      variant: "success",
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
    setFilters({
      prayer: getSmartPrayer(detectedPrayer, davenedToday),
      nusach: "all",
      distanceMi: 5,
      showShulsWithoutTimes: true,
    });
    setDiscoverCollapsed(true);
    setExpiredCollapsed(false);
    setNoTimesCollapsed(true);
    setShulSearch("");
    setMapMode("next");
    setClosestLimit(DEFAULT_CLOSEST_LIMIT);
  }

  function renderCard({ group, position }: { group: ShulGroup; position: number }) {
    if(expandedShulId===group.shulId)return <div key={group.shulId} data-shul={group.shulId} className="border-l-2 border-brand"><SelectedMapShul travelMode={device.shulsTravelMode} key={group.shulId+":"+filters.prayer+":"+targetIsoDate} group={group} onSelectMinyan={o=>setSelectedMinyan({shulId:group.shulId,key:o.key})} selectedKey={selectedMinyan?.shulId===group.shulId?selectedMinyan.key:null} prayer={filters.prayer} timeFormat={prefs.timeFormat} dateOffset={dateOffset} pending={loading} isFavorite={favoriteIds.has(group.shulId)} addedKeys={addedKeys} onClose={()=>handleCollapse(group.shulId)} onAdd={handleAdd} onToggleFavorite={()=>handleToggleFavorite(group)} onViewMap={()=>setMobileView("map")} routeInsight={showDrivingHints?conditions?.routes[group.shulId]:undefined}/></div>;
    return (
      <ShulCard
        key={group.shulId}
        group={group}
        position={position}
        activePrayer={filters.prayer}
        expanded={false}
        isFav={favoriteIds.has(group.shulId)}
        addedKeys={addedKeys}
        timeFormat={prefs.timeFormat}
        dateOffset={dateOffset}
        routeInsight={showDrivingHints?conditions?.routes[group.shulId]:undefined}
        arrivalBuffer={device.shulsArrivalBuffer}
        preferDriving={device.shulsTravelMode==="driving"}
        onExpand={() => handleExpand(group.shulId)}
        onCollapse={() => handleCollapse(group.shulId)}
        onAdd={handleAdd}
        onToggleFav={() => handleToggleFavorite(group)}
      />
    );
  }

  const favoriteItems = flatList.filter(({ group }) => sections.favorites.includes(group));
  const closestItems = flatList.filter(({ group }) => sections.closest.includes(group));
  const discoverItems = flatList.filter(({ group }) => sections.discover.includes(group));
  const expiredItems = flatList.filter(({ group }) => sections.expired.includes(group));
  const noTimesItems = flatList.filter(({ group }) => sections.noTimes.includes(group));
  const selectedGroup=searchedGroups.find(g=>g.shulId===selectedShulId)??(loading?knownDirectory.find(g=>g.shulId===selectedShulId):undefined);
  const clusterGroups=clusterIds.map(id=>mapShuls.find(s=>s.shulId===id)).filter((s):s is MapShul=>!!s);
  const hasMapDetails=!!selectedGroup||clusterGroups.length>0;
  useEffect(()=>{if(loading||!selectedShulId||selectedGroup)return;setSelectedShulId(null);setExpandedShulId(null);setSelectedMinyan(null);},[loading,selectedShulId,selectedGroup]);

  const noTimesTitle = scheduleWarning ? "Times not available" : forceNoTimesOpen
    ? "Nearby Shuls"
    : dateOffset === 0
      ? "No times listed today"
      : dateOffset === 1
        ? "No times listed tomorrow"
        : "No times listed";
  const savedLocationFromPrefs = getPreferenceLocation(prefs);

  return (
    <div className="flex min-w-0 flex-col gap-1.5 lg:gap-3">
      <SmartBar
        mobileSearch={<div className="flex min-w-0 flex-1 lg:hidden items-center gap-2 rounded-lg bg-canvas pl-3 pr-1"><Search className="h-4 w-4 shrink-0 text-slate-400"/><input aria-label="Search shuls" value={shulSearch} onChange={e=>setShulSearch(e.target.value)} placeholder="Find a shul" className="h-11 min-w-0 w-full bg-transparent text-base outline-none"/>{shulSearch&&<button type="button" aria-label="Clear search" onClick={()=>setShulSearch("")} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text-muted"><X className="h-4 w-4"/></button>}</div>}
        detectedPrayer={detectedPrayer}
        activePrayer={filters.prayer}
        davenedToday={davenedToday}
        upcomingCount={upcomingCount}
        totalShuls={shulGroups.length}
        loading={loading}
        travelNudge={travelNudge}
        travelProvider={summaryRoute?.provider}
        currentWeather={conditions?.currentWeather ?? null}
        weatherInsight={conditions?.weather ?? null}
        locationLabel={locationLabel}
        locationSource={locationSource}
        distanceMi={filters.distanceMi}
        nusach={filters.nusach}
        showShulsWithoutTimes={filters.showShulsWithoutTimes}
        dateOffset={dateOffset}
        calendarHref={`/planner?view=day&date=${targetIsoDate}`}
        onOpenLocation={() => setLocationOpen(true)}
        onPrayerChange={(prayer) => setFilters((current) => ({ ...current, prayer }))}
        onDistanceChange={(distanceMi) => setFilters((current) => ({ ...current, distanceMi }))}
        onNusachChange={(nusach) => setFilters((current) => ({ ...current, nusach }))}
        onShowShulsWithoutTimesChange={(showShulsWithoutTimes) => setFilters((current) => ({ ...current, showShulsWithoutTimes }))}
        onTravelNudgeClick={summaryRouteTarget ? handleTravelNudgeClick : undefined}
        onPrevDate={() => setDateOffset((d) => d - 1)}
        onNextDate={() => setDateOffset((d) => d + 1)}
        onToday={() => setDateOffset(0)}
      />

      {(scheduleWarning||refetching)&&<div role="status" className="flex min-w-0 items-center gap-1.5 px-1 text-xs text-slate-600">{scheduleWarning?<><AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-600"/><span className="flex-1">{scheduleWarning}</span><button type="button" onClick={retrySchedules} className="flex min-h-11 shrink-0 items-center gap-1 font-semibold text-brand"><RefreshCw className="h-3.5 w-3.5"/> Retry</button></>:<><Loader2 className="h-3.5 w-3.5 animate-spin text-brand"/> Updating times…</>}</div>}

      <div className="flex justify-end lg:hidden"><div className="flex shrink-0 rounded-lg bg-surface-muted p-0.5">{(["map","list"] as const).map(v=><button key={v} type="button" aria-label={v==="map"?"Map view":"List view"} aria-pressed={mobileView===v} onClick={()=>setMobileView(v)} className={cn("shuls-primary flex h-11 min-w-11 items-center justify-center rounded-lg px-2 text-xs font-semibold",mobileView===v?"bg-white text-brand shadow-sm":"text-slate-500")}>{v==="map"?<Map className="h-4 w-4"/>:<List className="h-4 w-4"/>}</button>)}</div></div>
      <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm lg:min-h-[520px] lg:h-[calc(100dvh-14rem)] lg:flex-row">
        <div ref={listRef} className={cn("w-full min-w-0 shrink-0 flex-col border-slate-100 lg:flex lg:w-[390px] lg:overflow-y-auto lg:border-r xl:w-[440px]",mobileView==="list"?"flex":"hidden")}>
          <div className="sticky top-0 z-[3] border-b border-slate-100 bg-white/95 p-2 backdrop-blur lg:block hidden">
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              <input
                value={shulSearch}
                onChange={(event) => setShulSearch(event.target.value)}
                placeholder="Search shuls"
                aria-label="Search shuls" className="min-w-0 flex-1 bg-transparent text-base md:text-[13px] font-medium text-slate-700 outline-none placeholder:text-slate-400"
              />
              {shulSearch && (
                <button
                  type="button"
                  onClick={() => setShulSearch("")}
                  className="rounded p-0.5 text-slate-400 transition hover:bg-white hover:text-slate-600"
                  aria-label="Clear shul search"
                  title="Clear search"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-2 text-xs"><span className="font-semibold text-slate-600">{loading?"Minyanim":searchedGroups.filter(g=>hasUpcomingOccurrence(g,dateOffset)).length+" shuls with times"}</span><select aria-label="Sort minyan results" value={sortMode} onChange={e=>setSortMode(e.target.value==="soonest"?"soonest":"nearest")} className="min-h-11 rounded-lg border-0 bg-slate-100 px-2 text-sm font-semibold text-slate-600"><option value="nearest">Nearest</option><option value="soonest">Soonest</option></select></div>
          {loading||waitingForLocation ? (
            <LoadingMinyan prayer={filters.prayer} locating={waitingForLocation} onMap={()=>setMobileView("map")} />
          ) : flatList.length === 0 && !refetching ? (
            <EmptyState onReset={resetSmartDefaults} />
          ) : flatList.length === 0 ? (
            <LoadingMinyan prayer={filters.prayer} onMap={()=>setMobileView("map")}/>
          ) : (
            <>
              {sections.favorites.length > 0 && (
                <>
                  <SectionHeader icon={Star} title="My shuls" count={sections.favorites.length} />
                  {favoriteItems.map(renderCard)}
                </>
              )}

              {sections.closest.length > 0 && (
                <>
                  <SectionHeader
                    icon={MapPin}
                    title={sortMode==="soonest"?"Soonest minyanim":"Nearest with minyan"}
                    count={sections.closest.length}
                  />
                  {closestItems.map(renderCard)}
                </>
              )}

              {sections.discover.length > 0 && (
                <>
                  <SectionHeader
                    icon={Search}
                    title="More nearby minyanim"
                    count={sections.discover.length}
                    collapsed={discoverCollapsed}
                    onToggle={() => setDiscoverCollapsed((current) => !current)}
                  />
                  {!discoverCollapsed && discoverItems.map(renderCard)}
                </>
              )}

              {sections.expired.length > 0 && (
                <>
                  <SectionHeader
                    icon={Clock}
                    title={dateOffset === 0 ? "Missed Today" : "Earlier Times"}
                    count={sections.expired.length}
                    collapsed={!expiredExpanded}
                    onToggle={() => setExpiredCollapsed((current) => !current)}
                  />
                  {expiredExpanded && expiredItems.map(renderCard)}
                </>
              )}

              {shouldShowNoTimes && sections.noTimes.length > 0 && (
                <>
                  <SectionHeader
                    icon={Circle}
                    title={noTimesTitle}
                    count={sections.noTimes.length}
                    collapsed={!noTimesExpanded}
                    onToggle={() => setNoTimesCollapsed((current) => !current)}
                  />
                  {noTimesExpanded && noTimesItems.map(renderCard)}
                </>
              )}
            </>
          )}
        </div>

        <div className={cn("min-w-0 flex-col bg-white lg:flex lg:flex-1",mobileView==="map"?"flex":"hidden")}>
          <div className="flex shrink-0 items-center gap-1 border-b border-line bg-white px-2">
            {([
              ["next", "Upcoming"],
              ["all", "All"],
              ["saved", "Saved"],
            ] as const).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => {setMapMode(mode);setSelectedShulId(null);setExpandedShulId(null);setClusterIds([]);setSelectedMinyan(null);}}
                aria-pressed={mapMode === mode}
                className={cn(
                  "min-h-11 flex-1 border-b-2 px-2.5 text-sm font-semibold transition",
                  mapMode === mode
                    ? "border-brand text-brand"
                    : "border-transparent text-text-muted hover:text-text",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className={cn("relative isolate min-h-0 shrink-0 overflow-hidden bg-slate-100 lg:h-auto lg:flex-1","h-[clamp(240px,37dvh,360px)]")}>
          {(loading||waitingForLocation)&&<div role="status" className="pointer-events-none absolute bottom-8 left-3 z-[1200] flex max-w-[calc(100%-5rem)] items-center gap-2 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-2 text-xs font-semibold text-slate-700 shadow-sm"><Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand"/>{waitingForLocation?"Finding location…":"Loading "+getPrayerLabel(filters.prayer)+" times…"}</div>}
          {searchLat !== null && searchLng !== null ? (
            <ShulsMap
              zoomPreference={device.shulsMapZoom}
              shuls={mapShuls}
              selectedShulId={selectedShulId}
              onSelect={(shulId) => handleExpand(shulId)}
              onCluster={ids=>{setSelectedShulId(null);setExpandedShulId(null);setSelectedMinyan(null);setClusterIds(ids);}}
              userLat={searchLat}
              userLng={searchLng}
              distanceMi={filters.distanceMi}
              locationSource={locationSource}
              favoriteIds={favoriteIds}
              timeFormat={prefs.timeFormat}
            />
          ) : (
            <div className="h-full w-full bg-slate-100" />
          )}
          </div>
          {clusterGroups.length>0&&<section aria-label="Nearby shuls in this group" className="shrink-0 border-t border-line bg-white p-3"><div className="flex items-center justify-between"><h2 className="text-sm font-bold">{clusterGroups.length} nearby shuls</h2><button type="button" aria-label="Close nearby shuls" onClick={()=>setClusterIds([])} className="flex h-11 w-11 items-center justify-center text-slate-500"><X className="h-5 w-5"/></button></div><div className="divide-y divide-line lg:max-h-[190px] lg:overflow-y-auto">{clusterGroups.map(g=><button key={g.shulId} type="button" onClick={()=>handleExpand(g.shulId)} className="flex min-h-11 w-full items-center justify-between gap-3 py-2 text-left"><span className="min-w-0 flex-1 text-sm font-semibold">{g.shulName}</span><span className="shrink-0 text-sm font-semibold text-brand">{g.nextTime?formatTime(g.nextTime,prefs.timeFormat):"No time listed"}</span></button>)}</div></section>}
          {selectedGroup&&selectedShulId&&!locationOpen&&<div className="lg:hidden"><SelectedMapShul travelMode={device.shulsTravelMode} key={selectedShulId+":"+filters.prayer+":"+targetIsoDate} group={selectedGroup} onSelectMinyan={o=>setSelectedMinyan({shulId:selectedGroup.shulId,key:o.key})} selectedKey={selectedMinyan?.shulId===selectedGroup.shulId?selectedMinyan.key:null} prayer={filters.prayer} timeFormat={prefs.timeFormat} dateOffset={dateOffset} pending={loading} isFavorite={favoriteIds.has(selectedShulId)} addedKeys={addedKeys} onClose={()=>handleCollapse(selectedShulId)} onAdd={handleAdd} onToggleFavorite={()=>handleToggleFavorite(selectedGroup)} routeInsight={showDrivingHints?conditions?.routes[selectedGroup.shulId]:undefined}/></div>}
        </div>
      </div>

      {mobileView==="map"&&!hasMapDetails&&<div className="rounded-xl border border-line bg-white lg:hidden"><div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2"><span className="text-sm font-semibold">Nearby minyanim</span><button type="button" onClick={()=>setMobileView("list")} className="min-h-11 text-sm font-semibold text-brand">See list →</button></div>{loading||waitingForLocation?<LoadingMinyan prayer={filters.prayer} locating={waitingForLocation}/>:searchedGroups.filter(g=>hasUpcomingOccurrence(g,dateOffset)).slice(0,3).map((group,index)=>renderCard({group,position:index+1}))}{!loading&&!waitingForLocation&&!searchedGroups.some(g=>hasUpcomingOccurrence(g,dateOffset))&&<p className="p-3 text-sm text-slate-500">No upcoming times shown. Try another prayer, date or wider area.</p>}</div>}
      <details className="px-1 text-xs leading-snug text-slate-500"><summary className="cursor-pointer py-1">Schedules from GoDaven · Confirm times with shul</summary>{directoryLimited&&<p>Directory results are limited to the nearest listings; minyan search covers more.</p>}<p>Times can change. Check with the shul before traveling.</p></details>
      <LocationSearch
        open={locationOpen}
        onClose={() => setLocationOpen(false)}
        currentLocationLabel={locationLabel}
        isUsingGps={isUsingGps}
        onSelectLocation={(location) => {
          setManualLocation(location);
          setExpandedShulId(null);
          setSelectedShulId(null);
        }}
        onUseGps={() => {
          setManualLocation(null);
          setExpandedShulId(null);
          setSelectedShulId(null);
        }}
        savedLocation={savedLocationFromPrefs}
      />
    </div>
  );
}

function LoadingMinyan({prayer,locating=false,onMap}:{prayer:Prayer;locating?:boolean;onMap?:()=>void}){
 return <div role="status" className="flex items-center gap-3 px-3 py-5"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/10"><Loader2 className="h-5 w-5 animate-spin text-brand"/></div><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-800">{locating?"Finding your location":"Finding "+getPrayerLabel(prayer)+" minyanim"}</p><p className="mt-0.5 text-xs text-slate-500">{locating?"You can also choose a location above.":"You can switch prayers or explore the map."}</p></div>{onMap&&<button type="button" onClick={onMap} className="min-h-11 shrink-0 text-xs font-semibold text-brand lg:hidden">Map →</button>}</div>;
}

function EmptyState({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
      <p className="text-[13px] font-semibold text-slate-600">No shuls match your filters</p>
      <p className="text-[11px] text-slate-400">Try widening the distance or changing nusach.</p>
      <button
        type="button"
        onClick={onReset}
        className="mt-2 rounded-md bg-brand px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-strong"
      >
        Reset to smart defaults
      </button>
    </div>
  );
}
