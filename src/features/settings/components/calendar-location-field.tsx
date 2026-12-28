"use client";

import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { Select } from "@/components/ui/select";
import { calendarLocationGroups, calendarLocationOptions, getCalendarLocationByKey } from "@/features/calendar/lib/locations";
import type { CalendarLocationOption } from "@/features/calendar/lib/locations";
import type { CustomLocation } from "@/features/settings/types/calendar-preferences";

type LocationMode = "preset" | "my-location" | "zip";

export interface CalendarLocationFieldValue {
  locationKey: string;
  customLocation?: CustomLocation;
}

interface CalendarLocationFieldProps {
  value: CalendarLocationFieldValue;
  onChange: (next: CalendarLocationFieldValue) => void;
  label?: string;
  description?: React.ReactNode;
  variant?: "compact" | "comfortable";
  allowBlankPreset?: boolean;
  searchableCities?: boolean;
}

function deriveLocationMode(locationKey: string): LocationMode {
  if (locationKey === "my-location") return "my-location";
  if (locationKey === "zip") return "zip";
  return "preset";
}

/** Returns a human-readable label for whatever location is currently active. */
function getResolvedLabel(locationKey: string, customLocation?: CustomLocation): string | null {
  if (locationKey === "my-location" || locationKey === "zip") {
    return customLocation?.label ?? null;
  }
  return getCalendarLocationByKey(locationKey)?.label ?? null;
}

/**
 * Finds the nearest preset city to a lat/lng coordinate using Euclidean distance.
 * Used to label GPS coordinates with a real city name instead of "Current Location".
 */
function findNearestPreset(lat: number, lng: number): CalendarLocationOption | null {
  let nearest: CalendarLocationOption | null = null;
  let minDist = Infinity;
  for (const opt of calendarLocationOptions) {
    const d = Math.hypot(opt.lat - lat, opt.lng - lng);
    if (d < minDist) {
      minDist = d;
      nearest = opt;
    }
  }
  return nearest;
}

function stateFromIsoCode(value: string | undefined): string | null {
  if (!value) return null;
  const parts = value.split("-");
  return parts.length >= 2 ? parts[parts.length - 1] : null;
}

function regionFromFallbackLabel(label: string): string | null {
  const parts = label.split(",");
  if (parts.length < 2) return null;
  return parts[1].trim() || null;
}

async function lookupPostalAwareLabel(
  lat: number,
  lng: number,
  fallbackLabel: string,
): Promise<string> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}&zoom=18&addressdetails=1`,
      {
        headers: {
          Accept: "application/json",
          "Accept-Language": "en",
        },
      },
    );
    if (!response.ok) return fallbackLabel;

    const data = await response.json() as {
      address?: {
        city?: string;
        town?: string;
        village?: string;
        hamlet?: string;
        municipality?: string;
        county?: string;
        state?: string;
        postcode?: string;
        ["ISO3166-2-lvl4"]?: string;
      };
    };

    const address = data.address;
    if (!address) return fallbackLabel;

    const city =
      address.city ||
      address.town ||
      address.village ||
      address.hamlet ||
      address.municipality ||
      address.county ||
      fallbackLabel.split(",")[0].trim();

    const region =
      stateFromIsoCode(address["ISO3166-2-lvl4"]) ||
      address.state ||
      regionFromFallbackLabel(fallbackLabel);

    const postcode = address.postcode?.trim();

    if (city && region && postcode) return `${city}, ${region} ${postcode}`;
    if (city && region) return `${city}, ${region}`;
    if (postcode) return `${fallbackLabel} ${postcode}`;
    return fallbackLabel;
  } catch {
    return fallbackLabel;
  }
}

export function CalendarLocationField({
  value,
  onChange,
  label = "Location",
  description,
  variant = "comfortable",
  allowBlankPreset = false,
  searchableCities = false,
}: CalendarLocationFieldProps) {
  const hasCustomSelection = value.locationKey === "my-location" || value.locationKey === "zip";
  const [locationMode, setLocationMode] = useState<LocationMode>(() => deriveLocationMode(value.locationKey));
  const [zipInput, setZipInput] = useState("");
  const [zipTimezone,setZipTimezone]=useState("");
  const [cityOpen,setCityOpen]=useState(false);
  const [cityQuery,setCityQuery]=useState("");
  const [locationStatus, setLocationStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [locationError, setLocationError] = useState("");

  useEffect(() => {
    setLocationMode(deriveLocationMode(value.locationKey));
  }, [value.locationKey]);

  const resolvedLabel = useMemo(
    () => getResolvedLabel(value.locationKey, value.customLocation),
    [value.locationKey, value.customLocation],
  );

  const sizing = useMemo(() => {
    if (variant === "compact") {
      return {
        tabClassName: "min-h-11 px-2 text-sm",
        selectClassName: "min-h-11 rounded-lg px-3 pr-9 text-base",
        inputClassName: "min-h-11 rounded-lg px-3 text-base",
        buttonClassName: "min-h-11 rounded-lg px-3 text-base",
        labelClassName: "mb-1.5 block text-[12.5px] font-medium text-text",
        descriptionClassName: "mb-2 text-[11px] text-text-subtle",
        helpClassName: "text-[11px]",
        usingClassName: "text-[10.5px]",
      };
    }
    return {
      tabClassName: "min-h-11 px-2 text-sm",
      selectClassName: "min-h-11 rounded-lg px-3 pr-9 text-base",
      inputClassName: "min-h-11 rounded-lg px-3 text-base",
      buttonClassName: "min-h-11 rounded-lg px-3 text-base",
      labelClassName: "mb-2 block text-sm font-medium text-text",
      descriptionClassName: "mb-3 text-xs text-text-subtle",
      helpClassName: "text-xs",
      usingClassName: "text-xs",
    };
  }, [variant]);

  function switchMode(mode: LocationMode) {
    setLocationMode(mode);
    setCityOpen(false);setCityQuery("");
    setLocationStatus("idle");
    setLocationError("");
    // Tabs are different ways to edit the same location.
    // Switching tabs should not change the selected value by itself.
  }

  function applyCustomLocation(key: "my-location" | "zip", customLocation: CustomLocation) {
    onChange({ locationKey: key, customLocation });
  }

  function handleDetectLocation() {
    if (!navigator.geolocation) {
      setLocationStatus("error");
      setLocationError("Geolocation not supported by this browser");
      return;
    }

    setLocationStatus("loading");
    setLocationError("");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const tzid = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        // Label with the nearest known city so it's human-readable and
        // cross-tab matching (GPS → City) works correctly.
        const nearest = findNearestPreset(lat, lng);
        const fallbackLabel = nearest ? nearest.label : "Current Location";
        const label = await lookupPostalAwareLabel(lat, lng, fallbackLabel);
        applyCustomLocation("my-location", { lat, lng, tzid, label });
        setLocationStatus("success");
      },
      (error) => {
        setLocationStatus("error");
        setLocationError(error.code === 1 ? "Location permission denied" : "Could not detect location");
      },
      { timeout: 10_000 },
    );
  }

  async function handleZipLookup() {
    const zip = zipInput.trim();
    if (!/^\d{5}$/.test(zip)) {
      setLocationStatus("error");
      setLocationError("Enter a valid 5-digit ZIP code");
      return;
    }

    if(!zipTimezone){setLocationStatus("error");setLocationError("Choose the time zone of the ZIP code.");return;}
    setLocationStatus("loading");
    setLocationError("");
    try {
      const res = await fetch(`https://api.zippopotam.us/us/${zip}`);
      if (!res.ok) throw new Error("not found");

      const data = await res.json() as {
        places: { latitude: string; longitude: string; "place name": string; "state abbreviation": string }[];
      };
      const place = data.places[0];
      if (!place) throw new Error("not found");

      const tzid = zipTimezone;
      applyCustomLocation("zip", {
        lat: parseFloat(place.latitude),
        lng: parseFloat(place.longitude),
        tzid,
        label: `${place["place name"]}, ${place["state abbreviation"]} ${zip}`,
      });
      setLocationStatus("success");
    } catch {
      setLocationStatus("error");
      setLocationError("ZIP code not found");
    }
  }

  return (
    <div>
      <label className={sizing.labelClassName}>{label}</label>
      {description ? <p className={sizing.descriptionClassName}>{description}</p> : null}

      {/* Tab bar */}
      <div className="mb-2 flex rounded-lg border border-line/60 bg-canvas p-0.5">
        {(["preset", "my-location", "zip"] as LocationMode[]).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => switchMode(mode)}
            aria-pressed={locationMode===mode}
            className={cn(
              "flex-1 min-w-0 rounded-lg font-medium transition-colors",
              sizing.tabClassName,
              locationMode === mode ? "bg-surface text-text shadow-sm" : "text-text-subtle hover:text-text",
            )}
          >
            {mode === "preset" ? "City" : mode === "my-location" ? "GPS" : "ZIP"}
          </button>
        ))}
      </div>

      {/* Currently-active location label — persists across tab switches */}
      {resolvedLabel ? (
        <div className={cn("mb-2 flex items-center gap-1.5 text-text-subtle", sizing.usingClassName)}>
          <span className="text-success">✓</span>
          <span>{resolvedLabel}</span>
        </div>
      ) : null}

      {/* Mode-specific input */}
      {locationMode==="preset"&&searchableCities&&<div className="min-w-0 space-y-2"><button type="button" aria-expanded={cityOpen} onClick={()=>{setCityOpen(v=>!v);setCityQuery("");}} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-left text-sm"><span className="min-w-0 break-words">{hasCustomSelection?"Choose a city":resolvedLabel||"Choose a city"}</span><span aria-hidden="true" className="shrink-0 text-text-muted">⌄</span></button>{cityOpen&&<div className="rounded-lg border border-line bg-surface p-2"><input type="search" aria-label="Search cities" placeholder="Search cities" value={cityQuery} onChange={e=>setCityQuery(e.target.value)} className="mb-2 min-h-11 w-full min-w-0 rounded-lg border border-line px-3 text-base"/><div className="max-h-64 overflow-y-auto overscroll-contain divide-y divide-line/60">{calendarLocationOptions.filter(o=>(o.label+" "+o.group).toLowerCase().includes(cityQuery.trim().toLowerCase())).map(o=><button type="button" key={o.key} aria-pressed={o.key===value.locationKey} onClick={()=>{onChange({locationKey:o.key});setCityOpen(false);}} className="flex min-h-11 w-full items-center justify-between gap-2 px-2 py-2 text-left text-sm"><span className="min-w-0 break-words">{o.label}</span>{o.key===value.locationKey&&<span className="shrink-0 text-brand">✓</span>}</button>)}{!calendarLocationOptions.some(o=>(o.label+" "+o.group).toLowerCase().includes(cityQuery.trim().toLowerCase()))&&<p className="p-2 text-sm text-text-muted">No matching cities. Try a ZIP code or GPS.</p>}</div></div>}</div>}
      {locationMode === "preset" && !searchableCities && (
        <Select
          className={sizing.selectClassName}
          value={hasCustomSelection ? "__current_custom__" : value.locationKey}
          onChange={(event) => onChange({ locationKey: event.target.value })}
        >
          {hasCustomSelection ? <option value="__current_custom__" disabled>Choose a city</option> : null}
          {allowBlankPreset ? <option value="">No location</option> : null}
          {calendarLocationGroups.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.options.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
      )}

      {locationMode === "my-location" && (
        <div className="space-y-2">
          <button
            type="button"
            onClick={handleDetectLocation}
            disabled={locationStatus === "loading"}
            className={cn(
              "w-full border border-line/60 bg-surface font-medium text-text transition-colors hover:bg-canvas disabled:opacity-50",
              sizing.buttonClassName,
            )}
          >
            {locationStatus === "loading" ? "Detecting…" : locationStatus === "success" ? "Update Location" : "Detect My Location"}
          </button>
          {locationStatus === "error" ? (
            <p className={cn("text-destructive", sizing.helpClassName)}>{locationError}</p>
          ) : null}
        </div>
      )}

      {locationMode === "zip" && (
        <div className="space-y-2"><label className="block text-sm font-medium">Destination time zone<Select aria-label="Destination time zone" className="mt-1 min-h-11 rounded-lg text-base" value={zipTimezone} onChange={e=>setZipTimezone(e.target.value)}><option value="">Select time zone</option>{[["America/New_York","Eastern"],["America/Chicago","Central"],["America/Denver","Mountain"],["America/Phoenix","Arizona (no DST)"],["America/Los_Angeles","Pacific"],["America/Anchorage","Alaska"],["America/Adak","Aleutian Islands"],["Pacific/Honolulu","Hawaii"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</Select></label><p className="text-xs text-text-muted">Select the ZIP code’s local time zone, not your current time zone.</p>
          <div className="flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={5}
              aria-label="ZIP code"
              placeholder="ZIP code"
              value={zipInput}
              onChange={(event) => setZipInput(event.target.value.replace(/\D/g, ""))}
              onKeyDown={(event) => {
                if (event.key === "Enter") void handleZipLookup();
              }}
              className={cn(
                "min-w-0 flex-1 border border-line/60 bg-surface text-text placeholder:text-text-subtle focus:outline-none focus:ring-1 focus:ring-brand",
                sizing.inputClassName,
              )}
            />
            <button
              type="button"
              onClick={() => void handleZipLookup()}
              disabled={locationStatus === "loading"||!zipTimezone}
              className={cn(
                "border border-line/60 bg-surface font-medium text-text transition-colors hover:bg-canvas disabled:opacity-50",
                sizing.buttonClassName,
              )}
            >
              {locationStatus === "loading" ? "…" : "Look up"}
            </button>
          </div>
          {locationStatus === "error" ? (
            <p className={cn("text-destructive", sizing.helpClassName)}>{locationError}</p>
          ) : null}
        </div>
      )}
    </div>
  );
}
