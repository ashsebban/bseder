/** How every distance is written: "0.3 mi", "12 mi". */
export const milesText = (miles: number) => `${miles < 0.1 ? "< 0.1" : miles.toFixed(miles < 10 ? 1 : 0)} mi`;

/** In a straight line. */
export function milesBetween(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const r = Math.PI / 180;
  const h = Math.sin((bLat - aLat) * r / 2) ** 2 +
    Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin((bLng - aLng) * r / 2) ** 2;
  return 7917.5 * Math.asin(Math.min(1, Math.sqrt(h)));
}
