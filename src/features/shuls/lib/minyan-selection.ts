import type { MinyanOccurrence } from "../types/minyan";

/** Keep overnight Maariv in actual service order rather than sorting clock text. */
export function sortMinyanim(occurrences: readonly MinyanOccurrence[], dateOffset: number): MinyanOccurrence[] {
  return [...occurrences].sort((a,b)=>(dateOffset===0?a.minutesUntil-b.minutesUntil:a.time.localeCompare(b.time))||a.key.localeCompare(b.key));
}
export function isSelectableMinyan(occurrence: MinyanOccurrence,dateOffset:number):boolean {
  return dateOffset>=0&&(dateOffset!==0||occurrence.minutesUntil>=-5);
}
export function pickMinyan(occurrences: readonly MinyanOccurrence[],dateOffset:number,selectedKey?:string|null):MinyanOccurrence|undefined {
  const sorted=sortMinyanim(occurrences,dateOffset);
  return sorted.find(o=>o.key===selectedKey)??sorted.find(o=>isSelectableMinyan(o,dateOffset))??(dateOffset===0?sorted[sorted.length-1]:sorted[0]);
}
