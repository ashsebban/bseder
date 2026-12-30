import { USER_AGENT } from "../../../lib/user-agent";
export interface GeocodedLocation {
  lat: number;
  lng: number;
  label: string;
}

interface NominatimResult {
  lat: string;
  lon: string;
  display_name: string;
}

function shortLabel(displayName: string, parts: number): string {
  return displayName.split(",").slice(0, parts).join(",").trim();
}

export async function autocompleteAddress(query: string): Promise<GeocodedLocation[]> {
  if (query.trim().length < 3) return [];
  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5`;
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    const data: NominatimResult[] = await res.json();
    return data.map((result) => ({
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
      label: shortLabel(result.display_name, 3),
    }));
  } catch {
    return [];
  }
}
