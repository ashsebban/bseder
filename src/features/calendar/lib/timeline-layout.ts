export interface TimelineInterval { id: string; startMins: number; endMins: number }
export interface EventLayout { colIdx: number; totalCols: number }
/** Pack connected overlap groups into consistent non-overlapping columns. */
export function layoutEvents(events: TimelineInterval[]): Map<string, EventLayout> {
  const sorted = [...events].sort((a,b) => a.startMins - b.startMins || b.endMins - a.endMins || a.id.localeCompare(b.id));
  const result = new Map<string, EventLayout>();
  let group: {id:string;colIdx:number}[] = [];
  let colEnds: number[] = [];
  let groupEnd = -Infinity;
  function finish() {
    for (const item of group) result.set(item.id,{colIdx:item.colIdx,totalCols:colEnds.length});
    group = []; colEnds = []; groupEnd = -Infinity;
  }
  for (const ev of sorted) {
    if (ev.startMins >= groupEnd && group.length) finish();
    let col = colEnds.findIndex(end => end <= ev.startMins);
    if (col < 0) col = colEnds.length;
    colEnds[col] = ev.endMins;
    groupEnd = Math.max(groupEnd, ev.endMins);
    group.push({id:ev.id,colIdx:col});
  }
  finish();
  return result;
}
