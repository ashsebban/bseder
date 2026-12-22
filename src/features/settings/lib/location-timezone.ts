import tzLookup from "tz-lookup";

export function timezoneForCoordinates(lat: number, lng: number): string {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    throw new Error("Invalid location coordinates");
  }
  return tzLookup(lat, lng);
}
