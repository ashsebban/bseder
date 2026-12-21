"use client";

import { useEffect, useState } from "react";
import type { GeocodedLocation } from "../lib/geocode";

export function useShulLocation(enabled: boolean, manual: GeocodedLocation | null, fallback?: GeocodedLocation) {
  const [gps, setGps] = useState<GeocodedLocation | null | undefined>(undefined);
  const locate = enabled && !manual;
  useEffect(() => {
    setGps(undefined);
    if (!locate) return;
    let active = true;
    const controller = new AbortController();
    const unavailable = () => { if (active) setGps(null); };
    try {
      if (!navigator.geolocation) unavailable();
      else navigator.geolocation.getCurrentPosition(({ coords }) => {
        if (!active) return;
        const lat = coords.latitude, lng = coords.longitude;
        setGps({ lat, lng, label: "Current location" });
        const params = new URLSearchParams({ lat: String(lat), lng: String(lng) });
        fetch("/api/shuls/reverse-geocode?" + params, { signal: controller.signal })
          .then(res => res.ok ? res.json() : null)
          .then(data => {
            if (active && data?.label) setGps({ lat, lng, label: data.label });
          }).catch(() => {});
      }, unavailable, { timeout: 5000 });
    } catch { unavailable(); }
    return () => { active = false; controller.abort(); };
  }, [locate]);

  return {
    location: enabled ? manual ?? (gps === null ? fallback : gps) : undefined,
    source: manual ? "manual" as const : gps === null ? "saved" as const : "gps" as const,
    locating: locate && gps === undefined,
  };
}
