"use client";
import type {ReactNode} from "react";
import {Switch} from "@/components/ui/switch";
import {cn} from "@/lib/cn";
export function SettingsGroup({title,description,children}:{title:string;description?:string;children:ReactNode}){
 return <section className="space-y-1.5"><div className="px-1"><h3 className="text-xs font-semibold text-text-muted">{title}</h3>{description&&<p className="mt-0.5 text-xs leading-relaxed text-text-muted">{description}</p>}</div><div className="divide-y divide-line/60 rounded-xl border border-line bg-white px-3 md:px-4">{children}</div></section>;
}
export function SettingsToggle({label,description,value,onChange}:{label:string;description?:string;value:boolean;onChange:(v:boolean)=>void}){
 return <div className="flex min-h-[58px] items-center justify-between gap-4 py-2.5"><div className="min-w-0"><p className="text-sm font-medium text-text">{label}</p>{description&&<p className="mt-0.5 text-xs leading-relaxed text-text-muted">{description}</p>}</div><Switch aria-label={label} className="shrink-0" checked={value} onCheckedChange={onChange}/></div>;
}
export function SettingsChoice({label,description,value,options,onChange}:{label:string;description?:string;value:string;options:{value:string;label:string}[];onChange:(v:string)=>void}){
 return <div className="space-y-2 py-3"><div><p className="text-sm font-medium text-text">{label}</p>{description&&<p className="mt-0.5 text-xs leading-relaxed text-text-muted">{description}</p>}</div><div role="group" aria-label={label} className="flex flex-wrap gap-1.5">{options.map(o=><button key={o.value} type="button" aria-pressed={value===o.value} onClick={()=>onChange(o.value)} className={cn("min-h-11 flex-1 rounded-lg border px-2.5 py-2 text-center text-xs font-semibold leading-snug sm:text-sm",value===o.value?"border-brand/40 bg-brand-soft text-brand":"border-line bg-white text-text-muted hover:bg-surface-muted")}>{o.label}</button>)}</div></div>;
}
