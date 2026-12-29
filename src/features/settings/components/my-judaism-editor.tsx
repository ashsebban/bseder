"use client";
import {SettingsGroup,SettingsChoice} from "./settings-fields";
import {VersionSwitcher} from "./version-switcher";
import {HAVDALAH_OPINIONS,NUSACH_HAVDALAH} from "@/features/settings/lib/calendar-preferences";
import type {CalendarPreferences,HavdalahOpinion,HavdalahMode,Nusach} from "@/features/settings/types/calendar-preferences";
interface Props {preferences:CalendarPreferences;onPreferenceChange:<K extends keyof CalendarPreferences>(key:K,value:CalendarPreferences[K])=>void;section?:"tradition"|"zmanim"}
export const nusachOptions:{value:Nusach;label:string}[]=[
 {value:"ashkenaz",label:"Ashkenaz"},
 {value:"sfard",label:"Sfard / Chassidish"},
 {value:"sephardi",label:"Sephardi / Mizrachi"},
 {value:"chabad",label:"Chabad"},{value:"temanim",label:"Temanim / Yemenite"},{value:"custom",label:"Other / custom"}
];
export function MyJudaismEditor({preferences:p,onPreferenceChange:update,section="tradition"}:Props){
 if(section==="tradition")return <><VersionSwitcher gender={p.gender}/><SettingsGroup title="Prayer tradition"><SettingsChoice label="Nusach" value={p.nusach} options={nusachOptions} onChange={v=>update("nusach",v as Nusach)}/></SettingsGroup></>;
 const suggested=HAVDALAH_OPINIONS.find(o=>o.value===NUSACH_HAVDALAH[p.nusach])?.label;
 const manual=p.havdalahMode==="custom";
 return <SettingsGroup title="Shabbos ends" description={(manual?"":`Now: ${suggested}. This is an app default, not a rule for your tradition. `)+"Follow your rav or community luach. Customs differ even within a nusach."}>
  <SettingsChoice label="Calculation method" value={p.havdalahMode} options={[{value:"nusach",label:"Suggested default"},{value:"custom",label:"Choose manually"}]} onChange={v=>update("havdalahMode",v as HavdalahMode)}/>
  {manual&&<SettingsChoice label="End of Shabbos" value={p.havdalahOpinion} options={HAVDALAH_OPINIONS} onChange={v=>update("havdalahOpinion",v as HavdalahOpinion)}/>}
 </SettingsGroup>;
}
