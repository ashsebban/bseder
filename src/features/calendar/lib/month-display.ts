import type {CalendarDay,CalendarMonth} from "../types/calendar";
export function monthWeekEvents(days:CalendarDay[],showOutside:boolean):{label:string;start:number;end:number}[]{
 const result:{label:string;start:number;end:number}[]=[];
 const active=new Map<string,{label:string;start:number;end:number}>();
 for(let i=0;i<days.length;i++){
  const day=days[i]!;
  const labels=day.inCurrentPeriod||showOutside?[...new Set((day.metadata?.holidays??[]).map(label=>/^(?:Chanukah|Hanukkah|Hanukah)(?::|\s|$)/i.test(label)?"Chanukah":label))]:[];
  for(const label of labels){
   const previous=active.get(label);
   if(previous&&previous.end===i-1){previous.end=i;continue;}
   const item={label,start:i,end:i};result.push(item);active.set(label,item);
  }
 }
 return result;
}
export function compactHebrewDate(label:string):string{return label.trim().split(/\s+/)[0]??label;}
export function monthHebrewMonths(month:CalendarMonth):string{
 return [...new Set(month.weeks.flatMap(w=>w.days).filter(d=>d.inCurrentPeriod).map(d=>d.metadata?.hebrewDateLabel?.trim().split(/\s+/).slice(1).join(" ")).filter(Boolean))].join(" – ");
}
