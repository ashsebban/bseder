/** A guess from distance alone, for when there is no live traffic. Always say "about". */
export function estimateDriveMinutes(distanceMiles: number): number {
  const minutes = Math.ceil((distanceMiles / 22) * 60 + 3);
  return Math.max(3, minutes);
}
