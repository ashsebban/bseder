"use client";

import { useEffect, useState } from "react";
import { Clock3, Home, LocateFixed, MapPin, Search } from "lucide-react";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { autocompleteAddress, type GeocodedLocation } from "@/features/shuls/lib/geocode";
import { loadRecentLocations, pushRecentLocation, type RecentLocation } from "@/features/shuls/lib/recent-locations";

interface LocationSearchProps {
  open: boolean;
  onClose: () => void;
  currentLocationLabel: string;
  isUsingGps: boolean;
  onSelectLocation: (location: GeocodedLocation) => void;
  onUseGps: () => void;
  savedLocation?: { lat: number; lng: number; label: string };
  /** False on private pages: don't keep or show recent searches. */
  remember?: boolean;
}

export function LocationSearch({
  open,
  onClose,
  currentLocationLabel,
  isUsingGps,
  onSelectLocation,
  onUseGps,
  savedLocation,
  remember = true,
}: LocationSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodedLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [recents, setRecents] = useState<RecentLocation[]>([]);

  useEffect(() => {
    if (open && remember) setRecents(loadRecentLocations());
  }, [open, remember]);

  useEffect(() => {
    setSearchError(false);
    if (!open || query.trim().length < 3) {
      setResults([]);
      setSearching(false);
      return;
    }

    setResults([]);
    setSearching(true);
    let cancelled = false;
    const handle = window.setTimeout(async () => {
      try {
        const nextResults = await autocompleteAddress(query);
        if (!cancelled) setResults(nextResults);
      } catch {
        if (!cancelled) { setResults([]); setSearchError(true); }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);
    return () => { cancelled = true; window.clearTimeout(handle); };
  }, [query, open]);

  function pick(location: GeocodedLocation) {
    if (remember) { pushRecentLocation(location); setRecents(loadRecentLocations()); }
    onSelectLocation(location);
    setQuery("");
    setResults([]);
    onClose();
  }

  if (!open) return null;

  return (
    <ResponsiveDialog open={open} onClose={onClose} title="Search a different location">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" aria-hidden="true" />
          <input
            aria-label="Address or city"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Address or city, e.g. Edison, NJ"
            className="min-h-12 w-full rounded-lg border border-line-strong bg-surface text-text py-2 pl-9 pr-3 text-base focus:border-brand/40 focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </label>

        <div role="status" className="mt-2 text-sm text-text-muted">{searching ? "Searching…" : searchError ? "Location search failed. Try again." : query.trim().length >= 3 && results.length === 0 ? "No matching locations. Try another city or address." : null}</div>

        {results.length > 0 && (
          <div className="mt-3 flex flex-col gap-1">
            {results.map((result) => (
              <button
                key={`${result.lat}-${result.lng}-${result.label}`}
                type="button"
                onClick={() => pick(result)}
                className="flex min-w-0 items-center gap-2 min-h-11 rounded-lg px-3 py-2 text-left text-sm text-text transition hover:bg-surfaceMuted"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 text-text-muted" aria-hidden="true" />
                <span className="min-w-0 break-words">{result.label}</span>
              </button>
            ))}
          </div>
        )}

        {recents.length > 0 && query.length === 0 && (
          <div className="mt-4">
            <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-text-muted">Recent</p>
            <div className="flex flex-col gap-1">
              {recents.map((recent) => (
                <button
                  key={`${recent.lat}-${recent.lng}-${recent.label}`}
                  type="button"
                  onClick={() => pick(recent)}
                  className="flex min-w-0 items-center gap-2 min-h-11 rounded-lg px-3 py-2 text-left text-sm text-text transition hover:bg-surfaceMuted"
                >
                  <Clock3 className="h-3.5 w-3.5 shrink-0 text-text-muted" aria-hidden="true" />
                  <span className="min-w-0 break-words">{recent.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {savedLocation && (
          <div className="mt-4 border-t border-line pt-3">
            <button
              type="button"
              onClick={() => pick(savedLocation)}
              className="flex w-full min-w-0 items-center gap-2 min-h-11 rounded-lg px-3 py-2 text-left text-sm text-text transition hover:bg-surfaceMuted"
            >
              <Home className="h-3.5 w-3.5 shrink-0 text-text-muted" aria-hidden="true" />
              <span className="min-w-0 break-words">{savedLocation.label}</span>
              <span className="ml-auto text-xs text-text-muted">Saved</span>
            </button>
          </div>
        )}

        {!isUsingGps && (
          <button
            type="button"
            onClick={() => {
              onUseGps();
              onClose();
            }}
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand min-h-12 px-3 py-2 text-base font-semibold text-onBrand transition hover:bg-brand-strong"
          >
            <LocateFixed className="h-4 w-4" aria-hidden="true" />
            Use my current location
          </button>
        )}

        <p className="mt-3 text-center text-xs text-text-muted">Currently: {currentLocationLabel}</p>
    </ResponsiveDialog>
  );
}
