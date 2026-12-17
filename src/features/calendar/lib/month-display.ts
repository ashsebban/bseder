import type {CalendarDay,CalendarMonth} from "../types/calendar";
export function monthHolidayFamily(label:string):string {
 if (/^(?:Chanukah|Hanukkah|Hanukah)(?::|\s|$)/i.test(label)) return "Chanukah";
 if (/^(?:Pesach|Passover)(?:\s+(?:[IVX]+|[1-8])(?:\s.*)?|$)/i.test(label)) return "Pesach";
 if (/^(?:Sukkot|Sukkos)(?:\s+(?:[IVX]+|[1-7])(?:\s.*)?|$)/i.test(label)) return "Sukkot";
 if (/^Shavu(?:ot|os)(?:\s+[IVX]+|$)/i.test(label)) return "Shavuot";
 if (/^Rosh Hashanah?(?:\s+[IVX]+|$)/i.test(label)) return "Rosh Hashanah";
 return label;
}
export function isMajorMonthHoliday(label:string):boolean {
 return /^(Chanukah|Pesach|Sukkot|Shavuot|Rosh Hashanah|Yom Kippur|Purim|Shemini Atzeret|Simchat Torah)$/.test(label);
}
export function monthWeekEvents(days:CalendarDay[],showOutside:boolean):{label:string;start:number;end:number}[]{
 const result:{label:string;start:number;end:number}[]=[];
 const active=new Map<string,{label:string;start:number;end:number}>();
 for(let i=0;i<days.length;i++){
  const day=days[i]!;
  const labels=day.inCurrentPeriod||showOutside?[...new Set((day.metadata?.holidays??[]).map(monthHolidayFamily))]:[];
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

export type MonthEvent=ReturnType<typeof monthWeekEvents>[number];
export function monthEventLanes(events:MonthEvent[]):MonthEvent[][]{
 const lanes:MonthEvent[][]=[];
 for(const event of [...events].sort((a,b)=>a.start-b.start||b.end-a.end||a.label.localeCompare(b.label))){
  const lane=lanes.find(row=>row.every(item=>item.end<event.start||item.start>event.end));
  if(lane)lane.push(event);else lanes.push([event]);
 }
 return lanes;
}
export function monthEventShortLabel(label:string):string{
 if(/^Rosh Chodesh\b/i.test(label))return "Rosh Chodesh";
 if(/^(Asara B[’'ʼ]Tevet|Tzom Gedaliah|Ta[’'ʼ]anit Esther|Tzom Tammuz|Shiv[’'ʼ]a Asar B[’'ʼ]Tammuz)/i.test(label))return "Fast";
 return label;
}
export function monthCellHebrewLabel(days:CalendarDay[],index:number,showOutside:boolean):string|undefined{
 const day=days[index];const label=day?.metadata?.hebrewDateLabel;
 if(!day||!label||(!day.inCurrentPeriod&&!showOutside))return undefined;
 const prior=days.slice(0,index).filter(d=>showOutside||d.inCurrentPeriod);
 const previous=prior[prior.length-1]?.metadata?.hebrewDateLabel;
 const month=(value:string)=>value.trim().split(/\s+/).slice(1).join(" ");
 return !previous||month(previous)!==month(label)?label:compactHebrewDate(label);
}

export function monthObservanceKind(label:string):"festival"|"rosh"|"fast"|"minor"|"omer"|"eve" {
 if(isMajorMonthHoliday(monthHolidayFamily(label)))return "festival";
 if(/^Rosh Chodesh/i.test(label))return "rosh";
 if(monthEventShortLabel(label)==="Fast"||/Tish.a B.Av|Tisha B.Av|Ta.anit Bechorot/i.test(label))return "fast";
 if(/omer/i.test(label))return "omer";
 if(/^Erev /i.test(label))return "eve";
 return "minor";
}
export function monthFestivalLane(events:MonthEvent[]):MonthEvent[]{
 const chosen:MonthEvent[]=[];
 for(const event of events.filter(e=>isMajorMonthHoliday(e.label)).sort((a,b)=>(b.end-b.start)-(a.end-a.start)||a.start-b.start)){
 if(chosen.every(e=>e.end<event.start||e.start>event.end))chosen.push(event);
 }
 return chosen.sort((a,b)=>a.start-b.start);
}
