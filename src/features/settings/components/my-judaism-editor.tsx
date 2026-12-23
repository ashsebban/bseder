"use client";
import {SettingsGroup,SettingsChoice,SettingsRadioList} from "./settings-fields";
import {NUSACH_HAVDALAH} from "@/features/settings/lib/calendar-preferences";
import type {CalendarPreferences,Gender,HavdalahOpinion,HavdalahMode,Nusach} from "@/features/settings/types/calendar-preferences";
interface Props {preferences:CalendarPreferences;onPreferenceChange:<K extends keyof CalendarPreferences>(key:K,value:CalendarPreferences[K])=>void;section?:"tradition"|"zmanim"}
const nusachOptions:{value:Nusach;label:string;description?:string}[]=[
 {value:"ashkenaz",label:"Ashkenaz",description:"Ashkenazic prayer tradition"},
 {value:"sfard",label:"Sfard / Chassidish",description:"Chassidic Nusach Sfard"},
 {value:"sephardi",label:"Sephardi / Mizrachi",description:"Sephardic and Eastern traditions"},
 {value:"chabad",label:"Chabad"},{value:"temanim",label:"Temanim / Yemenite"},{value:"custom",label:"Other / custom"}
];
const havdalahOptions:{value:HavdalahOpinion;label:string}[]=[{value:"tzeit-8_5",label:"Nightfall (8.5° below horizon)"},{value:"42",label:"42 minutes after sunset"},{value:"50",label:"50 minutes after sunset"},{value:"72",label:"72 minutes after sunset"}];
export function MyJudaismEditor({preferences:p,onPreferenceChange:update,section="tradition"}:Props){
 if(section==="tradition")return <><SettingsGroup title="Goals for you" description="Hides ready-made goals that don’t apply, such as Tefillin for women. Goals you already have stay."><SettingsChoice label="I am a" value={p.gender} options={[{value:"male",label:"Man"},{value:"female",label:"Woman"}]} onChange={v=>update("gender",v as Gender)}/></SettingsGroup><SettingsGroup title="Prayer tradition" description="Choose your nusach. You can independently choose your Shabbos-end calculation."><SettingsRadioList label="Nusach" value={p.nusach} options={nusachOptions} onChange={v=>update("nusach",v as Nusach)}/></SettingsGroup></>;
 const suggested=havdalahOptions.find(o=>o.value===NUSACH_HAVDALAH[p.nusach])?.label;
 return <SettingsGroup title="Shabbos ends" description="Follow your rav or community luach. Customs differ even within a nusach."><SettingsChoice label="Calculation method" value={p.havdalahMode} options={[{value:"nusach",label:"Suggested default"},{value:"custom",label:"Choose manually"}]} onChange={v=>update("havdalahMode",v as HavdalahMode)}/>{p.havdalahMode==="nusach"?<p className="py-3 text-sm leading-relaxed text-text-muted">Current suggested calculation: <span className="font-semibold text-text">{suggested}</span>. This is an app default, not a universal rule for your tradition.</p>:<SettingsRadioList label="End of Shabbos" value={p.havdalahOpinion} options={havdalahOptions} onChange={v=>update("havdalahOpinion",v as HavdalahOpinion)}/>}</SettingsGroup>;
}
