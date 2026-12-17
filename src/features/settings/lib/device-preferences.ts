import {buildScopedStorageKey} from "../../../lib/user-scoped-browser-storage";
export interface DevicePreferences {
  monthCompactHebrew:boolean;
  monthHighlightShabbos:boolean;
  monthHolidayLabels:boolean;
  monthGoalProgress:boolean;
  checklistInitiallyOpen:boolean;
  timelineStart:"now"|"morning"|"first-task";
  completedInitiallyOpen:boolean;
  showNextZman:boolean;
  showZmanimStripe:boolean;
  showStreaks:boolean;
  showGroupProgress:boolean;
  shulsMapZoom:"nearby"|"neighborhood"|"wide";
  shulsTravelMode:"auto"|"walking"|"driving";
  shulsTravelHints:boolean;
  shulsArrivalBuffer:0|2|5|10|15;
  showNotes:boolean;
  showInspiration:boolean;
  goalsStartView:"goals"|"progress";
  collapseLongTermGoals:boolean;
  shulsStartView:"map"|"list";
  shulsSort:"nearest"|"soonest";
  shulsPrayer:"remember"|"auto";
  rememberShulFilters:boolean;
  shulsRadius:0.5|1|2|5;
  shulsNusach:"all"|"ashkenaz"|"sfard";
  shulsWithoutTimes:boolean;
}
export const DEVICE_PREFERENCES_KEY="beseder.device-preferences.v1";
export const defaultDevicePreferences:DevicePreferences={monthCompactHebrew:true,monthHighlightShabbos:true,monthHolidayLabels:true,monthGoalProgress:true,checklistInitiallyOpen:false,timelineStart:"now",completedInitiallyOpen:true,showNextZman:true,showZmanimStripe:true,showStreaks:true,showGroupProgress:true,shulsMapZoom:"neighborhood",shulsTravelMode:"auto",shulsTravelHints:true,shulsArrivalBuffer:2,showNotes:true,showInspiration:true,goalsStartView:"goals",collapseLongTermGoals:false,shulsStartView:"map",shulsSort:"nearest",shulsPrayer:"remember",rememberShulFilters:true,shulsRadius:5,shulsNusach:"all",shulsWithoutTimes:true};
export function normalizeDevicePreferences(raw:unknown):DevicePreferences {
 const p=raw&&typeof raw==="object"?raw as Partial<DevicePreferences>:{};
 const d=defaultDevicePreferences;
 const bool=(v:unknown,fallback:boolean)=>typeof v==="boolean"?v:fallback;
 return {monthCompactHebrew:bool(p.monthCompactHebrew,d.monthCompactHebrew),monthHighlightShabbos:bool(p.monthHighlightShabbos,d.monthHighlightShabbos),monthHolidayLabels:bool(p.monthHolidayLabels,d.monthHolidayLabels),monthGoalProgress:bool(p.monthGoalProgress,d.monthGoalProgress),timelineStart:p.timelineStart==="morning"||p.timelineStart==="first-task"?p.timelineStart:"now",completedInitiallyOpen:bool(p.completedInitiallyOpen,true),showNextZman:bool(p.showNextZman,true),showZmanimStripe:bool(p.showZmanimStripe,true),showStreaks:bool(p.showStreaks,true),showGroupProgress:bool(p.showGroupProgress,true),shulsMapZoom:p.shulsMapZoom==="nearby"||p.shulsMapZoom==="wide"?p.shulsMapZoom:"neighborhood",shulsTravelMode:p.shulsTravelMode==="walking"||p.shulsTravelMode==="driving"?p.shulsTravelMode:"auto",shulsTravelHints:bool(p.shulsTravelHints,true),shulsArrivalBuffer:p.shulsArrivalBuffer===0||p.shulsArrivalBuffer===5||p.shulsArrivalBuffer===10||p.shulsArrivalBuffer===15?p.shulsArrivalBuffer:2,checklistInitiallyOpen:bool(p.checklistInitiallyOpen,d.checklistInitiallyOpen),showNotes:bool(p.showNotes,d.showNotes),showInspiration:bool(p.showInspiration,d.showInspiration),goalsStartView:p.goalsStartView==="progress"?"progress":"goals",collapseLongTermGoals:bool(p.collapseLongTermGoals,d.collapseLongTermGoals),shulsStartView:p.shulsStartView==="list"?"list":"map",shulsSort:p.shulsSort==="soonest"?"soonest":"nearest",shulsPrayer:p.shulsPrayer==="auto"?"auto":"remember",rememberShulFilters:bool(p.rememberShulFilters,d.rememberShulFilters),shulsRadius:p.shulsRadius===0.5||p.shulsRadius===1||p.shulsRadius===2||p.shulsRadius===5?p.shulsRadius:d.shulsRadius,shulsNusach:p.shulsNusach==="ashkenaz"||p.shulsNusach==="sfard"?p.shulsNusach:"all",shulsWithoutTimes:bool(p.shulsWithoutTimes,d.shulsWithoutTimes)};
}
export function loadDevicePreferences(scope:string):DevicePreferences {
 if(typeof window==="undefined")return defaultDevicePreferences;
 try{return normalizeDevicePreferences(JSON.parse(window.localStorage.getItem(buildScopedStorageKey(DEVICE_PREFERENCES_KEY,scope))??"null"));}catch{return defaultDevicePreferences;}
}
export function saveDevicePreferences(scope:string,p:DevicePreferences):boolean{
 try{window.localStorage.setItem(buildScopedStorageKey(DEVICE_PREFERENCES_KEY,scope),JSON.stringify(normalizeDevicePreferences(p)));return true;}catch{return false;}
}
