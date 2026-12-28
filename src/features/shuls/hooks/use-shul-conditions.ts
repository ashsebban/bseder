import { useEffect, useState } from "react";
import type { ShulConditionsResponse, ShulConditionTarget } from "../types/conditions";

interface Search { lat: number | null; lng: number | null; targetDate: string; prayerLabel: string; targets: ShulConditionTarget[] }

/** Driving times and weather. Asks again only when the question itself changes, not each time the page redraws. */
export function useShulConditions({ lat, lng, targetDate, prayerLabel, targets }: Search): ShulConditionsResponse | null {
  const [conditions, setConditions] = useState<ShulConditionsResponse | null>(null);
  const question = lat === null || lng === null || !targets.length ? null
    : JSON.stringify({ origin: { lat, lng }, targetDate, prayerLabel, targets: [...targets].sort((a, b) => a.shulId.localeCompare(b.shulId)) });
  useEffect(() => {
    setConditions(null);
    if (!question) return;
    const stop = new AbortController();
    fetch("/api/shuls/conditions", { method: "POST", headers: { "Content-Type": "application/json" }, body: question, signal: stop.signal })
      .then(response => response.ok ? response.json() as Promise<ShulConditionsResponse> : null)
      .then(answer => { if (!stop.signal.aborted) setConditions(answer); })
      .catch(() => { /* The page works without them. */ });
    return () => stop.abort();
  }, [question]);
  return conditions;
}
