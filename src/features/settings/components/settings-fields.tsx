"use client";
import type {ReactNode} from "react";
import {Switch} from "@/components/ui/switch";
import {cn} from "@/lib/cn";
export function SettingsGroup({title,description,children}:{title:string;description?:string;children:ReactNode}){
 return <section data-setting-label={title} tabIndex={-1} className="min-w-0 scroll-mt-24 space-y-2"><div className="px-1"><h3 className="text-xs font-semibold text-text-muted">{title}</h3>{description&&<p className="mt-0.5 text-xs leading-relaxed text-text-muted">{description}</p>}</div><div className="min-w-0 divide-y divide-line/60 rounded-xl border border-line bg-white px-3 md:px-4">{children}</div></section>;
}
export function SettingsToggle({label,description,value,onChange}:{label:string;description?:string;value:boolean;onChange:(v:boolean)=>void}){
 return <div data-setting-label={label} tabIndex={-1} className="scroll-mt-24 flex min-h-[56px] items-center justify-between gap-3 py-2"><div className="min-w-0"><p className="text-sm font-medium text-text">{label}</p>{description&&<p className="mt-0.5 text-xs leading-relaxed text-text-muted">{description}</p>}</div><Switch aria-label={label} className="shrink-0" checked={value} onCheckedChange={onChange}/></div>;
}
export function SettingsChoice({label,description,value,options,onChange}:{label:string;description?:string;value:string;options:{value:string;label:string}[];onChange:(v:string)=>void}){
 return <div data-setting-label={label} tabIndex={-1} className="scroll-mt-24 space-y-2 py-3"><div><p className="text-sm font-medium text-text">{label}</p>{description&&<p className="mt-0.5 text-xs leading-relaxed text-text-muted">{description}</p>}</div><div role="group" aria-label={label} className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,88px),1fr))] gap-1.5">{options.map(o=><button key={o.value} type="button" aria-pressed={value===o.value} onClick={()=>onChange(o.value)} className={cn("min-h-11 min-w-0 whitespace-normal break-words rounded-lg border px-2 py-2 text-center text-sm font-medium leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",value===o.value?"border-brand/40 bg-brand-soft text-brand":"border-line bg-white text-text-muted hover:bg-surface-muted")}>{o.label}</button>)}</div></div>;
}

export function SettingsRadioList({label,description,value,options,onChange}:{label:string;description?:string;value:string;options:{value:string;label:string;description?:string}[];onChange:(v:string)=>void}){
 return <fieldset data-setting-label={label} tabIndex={-1} className="scroll-mt-24 min-w-0 space-y-2 py-3"><legend className="pt-3 text-sm font-medium text-text">{label}</legend>{description&&<p className="text-xs leading-relaxed text-text-muted">{description}</p>}<div className="divide-y divide-line/60">{options.map(o=><label key={o.value} className="flex min-h-11 cursor-pointer items-center gap-3 py-2"><span className="min-w-0 flex-1"><span className="block break-words text-sm font-medium">{o.label}</span>{o.description&&<span className="mt-0.5 block text-xs leading-relaxed text-text-muted">{o.description}</span>}</span><input type="radio" checked={value===o.value} onChange={()=>onChange(o.value)} name={label} className="h-5 w-5 shrink-0 accent-brand"/></label>)}</div></fieldset>;
}
