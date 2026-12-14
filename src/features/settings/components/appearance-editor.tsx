"use client";
import { useEffect, useState } from "react";

export const themes = [
  [
    "Techelet",
    "#195AA6",
    "#92C9F4",
    "#EDF5FC",
    "#142333"
  ],
  [
    "Onyx",
    "#34363C",
    "#E0E3EA",
    "#F5F5F6",
    "#111214"
  ],
  [
    "Rose",
    "#A03E73",
    "#F3A6D0",
    "#FFF1F6",
    "#291B26"
  ],
  [
    "Lavender",
    "#8054B3",
    "#C3A1F2",
    "#F7F2FC",
    "#21192E"
  ],
  [
    "Eden",
    "#296449",
    "#A8D4A1",
    "#F0F6E8",
    "#17291F"
  ],
  [
    "Jerusalem",
    "#806024",
    "#E5C47E",
    "#FBF7ED",
    "#211F1B"
  ],
  [
    "Kiddush",
    "#702D43",
    "#E3A5B6",
    "#FAF0F3",
    "#21151F"
  ],
  [
    "Havdalah",
    "#60418C",
    "#FFC857",
    "#F6F0FA",
    "#1A0F2E"
  ],
  [
    "Opal",
    "#716487",
    "#E5D7F5",
    "#F5F4FA",
    "#292B37"
  ],
  [
    "Champagne",
    "#806342",
    "#E5C9A4",
    "#FCF5EA",
    "#30281F"
  ],
  [
    "Avatiach",
    "#B82D50",
    "#FF829C",
    "#FFF0F3",
    "#19271F"
  ],
  [
    "Sukkos",
    "#226044",
    "#BD994D",
    "#F0F4E8",
    "#0D241B"
  ],
  [
    "Apple & Honey",
    "#B52D3D",
    "#FFCA60",
    "#FFF8E9",
    "#211518"
  ],
  [
    "Sababa",
    "#126F79",
    "#FFD477",
    "#FFF7D6",
    "#183038"
  ],
  [
    "Galaxy",
    "#4C53A8",
    "#8DDEFF",
    "#EEF0FF",
    "#0D1025"
  ]
] as const;
const layeredPalettes = [["#203D59","#54B6C6","#398BC4"],["#292C33","#8494AC","#A7B0C2"],["#51263E","#D98D9D","#B9A2D8"],["#3C2D58","#A4B9E9","#E1B4DF"],["#294535","#D6C27E","#85B776"],["#453B2C","#91A9C5","#DDBB69"],["#512337","#C9A46C","#A77C99"],["#3A1E62","#5B2E86","#24325B"],["#424055","#C0E1DB","#EAC3D9"],["#514333","#BBA18C","#E5C9A4"],["#285B3B","#80B95B","#C93C56"],["#40552B","#E9D45E","#A47C4B"],["#382024","#B93440","#FFCA60"],["#126F79","#8ED7D7","#EF9953"],["#292D65","#D098F5","#55E1ED"]] as const;
const rolePalettes = [["#195AA6","#218D9C","#398BC4","#92C9F4","#54B6C6","#398BC4"],["#34363C","#64748B","#858992","#E0E3EA","#8494AC","#A7B0C2"],["#A03E73","#B65B77","#9865A8","#F3A6D0","#D98D9D","#B9A2D8"],["#8054B3","#718BC5","#8054B3","#C3A1F2","#A4B9E9","#C3A1F2"],["#296449","#568044","#B59A50","#A8D4A1","#85B776","#D6C27E"],["#A17C35","#597A9E","#A17C35","#E5C47E","#91A9C5","#E5C47E"],["#702D43","#963F59","#B18A49","#E3A5B6","#963F59","#C9A46C"],["#D9A63D","#60418C","#344A80","#FFC857","#5B2E86","#91A9E5"],["#716487","#9AC8BC","#D9A9C4","#E5D7F5","#C0E1DB","#EAC3D9"],["#B18A55","#806342","#B18A55","#E5C9A4","#BBA18C","#E5C9A4"],["#C93C56","#458C50","#C93C56","#FF829C","#80B95B","#FF829C"],["#D9BE36","#566D27","#718C36","#E9D45E","#40552B","#A8D477"],["#F5C451","#B52D3D","#F5C451","#FFCA60","#B93440","#FFCA60"],["#FFD477","#126F79","#D77B38","#FFD477","#126F79","#EF9953"],["#36B8D8","#4C53A8","#36B8D8","#8DDEFF","#D098F5","#55E1ED"]] as const;
const refinedPalettes = [["#F0F5FA","#151F2B","#195AA6","#A5CFF0"],["#F5F5F6","#17181C","#414650","#D3D7E0"],["#FCF2F6","#251C25","#963C69","#E9A4C7"],["#F7F3FC","#211B2C","#7650A3","#C7A9EB"],["#F3F6ED","#19241D","#34664B","#A9CDA8"],["#FAF6ED","#25221D","#806024","#E5C58A"],["#FAF1F3","#281B22","#823A50","#E7A9B9"],["#F7F2FB","#21182E","#684596","#C6A5EA"],["#F5F3F8","#292833","#716487","#D6C7EB"],["#FBF5EC","#2B251F","#806342","#E5C9A4"],["#F9DDE4","#192D23","#B94B70","#D96B92"],["#F0F4E8","#0D241B","#226044","#BD994D"],["#FFF3DB","#25171C","#B5444D","#C44E59"],["#F8EBD2","#152C43","#3D789F","#F1C36C"],["#E5E9FA","#101126","#6654B5","#B69AF4"]] as const;
const textPalettes = [["#20384D","#536D80","#EDF6FF","#B9D3E6"],["#25262B","#555B65","#F1F2F5","#BBC1CC"],["#49273B","#80546C","#FCEBF4","#DDB8CB"],["#392B50","#6D5A85","#F4EDFF","#D0C1E5"],["#243C2C","#526A50","#F0F5E8","#B7CBB4"],["#403426","#78664D","#FAF0DC","#D4C4A9"],["#482634","#795465","#FBEAF0","#DDB9C9"],["#38284E","#6C5A83","#F7EEDD","#C9C1D5"],["#393348","#6D637D","#F5EFFB","#D4C9E2"],["#48382B","#79644F","#FAEBD8","#D9C4AC"],["#633044","#89606D","#F8DCE6","#C7B4BC"],["#153D2B","#526B50","#F3E9CF","#B7CDB7"],["#743039","#88613B","#FFF0D8","#CBB0A2"],["#294D69","#687B80","#FFF0D1","#B5CDE0"],["#35366B","#69688D","#F2EEFF","#ACA9CB"]] as const;
const collections = ["Essentials", "Signature", "Imagination"] as const;
const legacy: Record<string,string> = {Blue:"Techelet",Blossom:"Rose",Evergreen:"Eden",Ocean:"Techelet","Arba Minim":"Sukkos",Pomegranate:"Apple & Honey",Sefarim:"Kiddush"};
type Mode = "light" | "dark" | "system";
type Preference = { theme: string; mode: Mode };
const key = "beseder.appearance.v1";
const defaults: Preference = {theme:"Techelet",mode:"light"};
function read(): Preference {
 try { const p=JSON.parse(localStorage.getItem(key)||"null"); const theme=typeof p?.theme==="string"?(Object.prototype.hasOwnProperty.call(legacy,p.theme)?legacy[p.theme]:p.theme):""; return {theme:themes.some(t=>t[0]===theme)?theme:"Techelet",mode:["light","dark","system"].includes(p?.mode)?p.mode:"light"}; } catch {return defaults;}
}
const rgb=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const mix=(a:string,b:string,w:number)=>rgb(a).map((v,i)=>Math.round(v*(1-w)+rgb(b)[i]*w)).join(" ");
const luminance=(v:number[])=>v.map(n=>{const x=n/255;return x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4);}).reduce((sum,n,i)=>sum+n*[.2126,.7152,.0722][i],0);
const contrast=(a:number[],b:number[])=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
function readable(hex:string,bg:string,dark:boolean){let v=rgb(hex);const b=bg.split(" ").map(Number);const target=dark?255:0;for(let i=0;i<30&&contrast(v,b)<4.5;i++)v=v.map(n=>Math.round(n+(target-n)*.12));return v.join(" ");}
function apply(p:Preference){
 const t=themes.find(t=>t[0]===p.theme)||themes[0];
 const dark=p.mode==="dark"||(p.mode==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);
 const root=document.documentElement;
 root.dataset.appearance=dark?"dark":"light";
 root.dataset.theme=t[0].toLowerCase();
 const accent=dark?t[2]:t[1], canvas=dark?t[4]:t[3];
 const values:Record<string,string>={canvas:rgb(canvas).join(" "),surface:dark?mix(canvas,"#FFFFFF",.055):"255 255 255","surface-muted":mix(canvas,accent,dark?.13:.08),line:mix(canvas,dark?"#FFFFFF":"#000000",dark?.19:.13),text:dark?"241 243 247":"26 37 58","text-muted":dark?"190 199 212":"83 98 121","text-subtle":dark?"167 178 195":"96 110 132",brand:rgb(accent).join(" "),"brand-strong":mix(accent,dark?"#FFFFFF":"#000000",.15),"brand-soft":mix(canvas,accent,dark?.20:.10),"brand-foreground":dark?rgb(canvas).join(" "):"255 255 255"};
 const layer=layeredPalettes[themes.indexOf(t)]||layeredPalettes[0];
 const pair=[layer[1],layer[2]];
 values.surface=dark?mix(canvas,layer[0],.55):mix("#FFFFFF",canvas,.45);
 values["surface-muted"]=dark?rgb(layer[0]).join(" "):mix(canvas,layer[0],.08);
 values["secondary-solid"]=rgb(pair[0]).join(" ");
 values["secondary-foreground"]=contrast(rgb(pair[0]),[255,255,255])>=4.5?"255 255 255":"0 0 0";
 values["tertiary-solid"]=rgb(pair[1]).join(" ");
 for(const [i,name] of ["secondary","tertiary"].entries()){
   const soft=mix(canvas,pair[i],dark?.18:.12);
   values[name+"-soft"]=soft;
   values[name]=readable(pair[i],soft,dark);
   values[name+"-line"]=mix(canvas,pair[i],dark?.45:.35);
 }
 values["progress-track"]=mix(canvas,accent,dark?.22:.15);
 values["brand-foreground"]=contrast(rgb(accent),[255,255,255])>=4.5?"255 255 255":"0 0 0";
 if(dark && (t[0]==="Havdalah" || t[0]==="Apple & Honey")) {
   const hav=t[0]==="Havdalah";
   const palette=hav?{surface:"#29163F","surface-muted":"#3A1E62",line:"#695184",text:"#F5EBDD","text-muted":"#C9C1D5","text-subtle":"#ADA4BF","brand-soft":"#3A1E62", "secondary-soft":"#3A1E62",secondary:"#D0B5EF","secondary-line":"#695184", "tertiary-soft":"#24325B",tertiary:"#B6C8F2","tertiary-line":"#45577D"}:{surface:"#30221E","surface-muted":"#3B2923",line:"#594039",text:"#F5EBDD","text-muted":"#D4C3B8","text-subtle":"#BCA99F","brand-soft":"#493521","secondary-soft":"#52282A",secondary:"#FFA5A5","secondary-line":"#A83236","tertiary-soft":"#303C24",tertiary:"#B6D38A","tertiary-line":"#71864A"};
   for(const [k,v] of Object.entries(palette)) values[k]=rgb(v).join(" ");
 }
 if(t[0]==="Apple & Honey"){
 const palette=dark?{surface:"#382024","surface-muted":"#50252D",line:"#60343A",text:"#F9E8CF","text-muted":"#D9B9B2","text-subtle":"#D9B9B2",brand:"#FFCA60","brand-foreground":"#49272A","brand-soft":"#50252D","secondary-solid":"#B93440","secondary-foreground":"#FFFFFF",secondary:"#FFADB4","secondary-soft":"#50252D","secondary-line":"#B93440","tertiary-solid":"#FFCA60","progress-track":"#60343A"}:{surface:"#FFFCF5","surface-muted":"#FCE8C0",line:"#EBD4BA",text:"#49272A","text-muted":"#86605A","text-subtle":"#86605A",brand:"#B52D3D","brand-foreground":"#FFFFFF","brand-soft":"#FCE8C0","secondary-solid":"#B52D3D","secondary-foreground":"#FFFFFF",secondary:"#B52D3D","secondary-soft":"#FBE0DD","secondary-line":"#B52D3D","tertiary-solid":"#F5C451","progress-track":"#EBD4BA"};
 for(const [k,v] of Object.entries(palette)) values[k]=rgb(v).join(" ");
 }
 const role=rolePalettes[themes.indexOf(t)]||rolePalettes[0];
 for(const [i,name] of ["nav","selection","progress"].entries()){
 const color=rgb(role[i+(dark?3:0)]);
 values[name+"-solid"]=color.join(" ");
 values[name+"-foreground"]=contrast(color,[255,255,255])>=4.5?"255 255 255":"0 0 0";
 }
 const refined=refinedPalettes[themes.indexOf(t)]||refinedPalettes[0];
 const base=refined[dark?1:0], primary=refined[dark?3:2];
 const complementary=role[dark?5:2];
 values.canvas=rgb(base).join(" ");
 values.surface=dark?mix(base,"#FFFFFF",.045):mix("#FFFFFF",base,.18);
 values["surface-muted"]=dark?mix(base,"#FFFFFF",.085):mix(base,primary,.045);
 values.line=mix(base,dark?"#FFFFFF":"#000000",dark?.13:.10);
 values.brand=rgb(primary).join(" ");
 values["brand-soft"]=mix(base,primary,dark?.16:.09);
 values["brand-strong"]=mix(primary,dark?"#FFFFFF":"#000000",.12);
 const ink=dark?mix(base,"#000000",.20):"255 255 255";
 const fg=contrast(rgb(primary),ink.split(" ").map(Number))>=4.5?ink:contrast(rgb(primary),[255,255,255])>=4.5?"255 255 255":"0 0 0";
 values["brand-foreground"]=fg;
 for(const name of ["nav","selection"]){values[name+"-solid"]=values.brand;values[name+"-foreground"]=fg;}
 values["progress-solid"]=rgb(complementary).join(" ");
 values["progress-foreground"]=contrast(rgb(complementary),[255,255,255])>=4.5?"255 255 255":ink;
 values["progress-track"]=mix(base,primary,dark?.16:.10);
 if(t[0]==="Avatiach"){
 const fruit=dark?{surface:"#2D4035","surface-muted":"#533340",line:"#435448","brand-soft":"#533340","secondary-soft":"#36543C",secondary:"#C0DDAE","secondary-solid":"#A9CD94","secondary-foreground":"#192D23","progress-solid":"#A9CD94","progress-track":"#405B43","progress-foreground":"#192D23"}:{surface:"#FFF4F6","surface-muted":"#D5E8C9",line:"#EED8DF","brand-soft":"#F2C6D2","secondary-soft":"#DCEED5",secondary:"#42674A","secondary-solid":"#42674A","secondary-foreground":"#FFFFFF","progress-solid":"#91BC83","progress-track":"#E1ECD9","progress-foreground":"#FFFFFF"};
 for(const [k,v] of Object.entries(fruit))values[k]=rgb(v).join(" ");
 values["nav-solid"]=rgb("#E99BB0").join(" ");values["nav-foreground"]=rgb(dark?"#492333":"#633044").join(" ");
 values["brand-foreground"]=rgb(dark?"#351524":"#FFFFFF").join(" ");values["selection-foreground"]=values["brand-foreground"];
 }
 if(t[0]==="Apple & Honey"){
 const orchard=dark?{surface:"#3E222B","surface-muted":"#50323A",line:"#50323A","brand-soft":"#50323A",secondary:"#EBC477","secondary-soft":"#50323A","secondary-solid":"#EBC477","secondary-foreground":"#442B20","progress-solid":"#EBC477","progress-track":"#78583F","progress-foreground":"#442B20"}:{surface:"#FFFAEF","surface-muted":"#F7E7C8",line:"#E7D2B5","brand-soft":"#FBE0DD",secondary:"#70491E","secondary-soft":"#E8BA62","secondary-solid":"#E8BA62","secondary-foreground":"#70491E","progress-solid":"#D6A13F","progress-track":"#F5E2B8","progress-foreground":"#442B20"};
 for(const [k,v] of Object.entries(orchard))values[k]=rgb(v).join(" ");
 values["nav-solid"]=rgb(dark?"#EBC477":"#E8BA62").join(" ");
 values["nav-foreground"]=rgb("#442B20").join(" ");
 values["secondary-soft"]=values["secondary-solid"];
 values.secondary=values["secondary-foreground"];
 values["secondary-line"]=values["secondary-solid"];
 }
 if(t[0]==="Sukkos"){
 const garden=dark?{surface:"#153D2B","surface-muted":"#226044",line:"#315A43","brand-soft":"#226044","secondary-soft":"#226044",secondary:"#E7CB89","secondary-solid":"#226044","secondary-foreground":"#F3E9CF","progress-solid":"#E7CB89","progress-track":"#226044","nav-solid":"#BD994D","nav-foreground":"#0D241B","selection-foreground":"#0D241B","brand-foreground":"#0D241B"}:{surface:"#FFFCF3","surface-muted":"#E1EAD7",line:"#D6DFCE","brand-soft":"#DCE8D6","secondary-soft":"#E7CB89",secondary:"#514226","secondary-solid":"#E7CB89","secondary-foreground":"#514226","progress-solid":"#BD994D","progress-track":"#E9E4D1","nav-solid":"#E7CB89","nav-foreground":"#153D2B","selection-foreground":"#FFFFFF","brand-foreground":"#FFFFFF"};
 for(const [k,v] of Object.entries(garden))values[k]=rgb(v).join(" ");
 }
 if(t[0]==="Sababa"){
 const beach=dark?{surface:"#223E58","surface-muted":"#345570",line:"#36536D","brand-soft":"#345570","secondary-solid":"#F1C36C","secondary-foreground":"#20394D","secondary-soft":"#F1C36C",secondary:"#20394D","nav-solid":"#F1C36C","nav-foreground":"#20394D","progress-solid":"#F1C36C","progress-track":"#3D5C75","brand-foreground":"#20394D","selection-foreground":"#20394D"}:{surface:"#FFFAEE","surface-muted":"#D4E5EE",line:"#EAE4D8","brand-soft":"#D4E5EE","secondary-solid":"#F3D38D","secondary-foreground":"#795922","secondary-soft":"#F3D38D",secondary:"#795922","nav-solid":"#F3D38D","nav-foreground":"#294D69","progress-solid":"#DDB050","progress-track":"#F0E3C7","brand-foreground":"#FFFFFF","selection-foreground":"#FFFFFF"};
 for(const [k,v] of Object.entries(beach))values[k]=rgb(v).join(" ");
 }
 if(t[0]==="Galaxy"){
 const galaxy=dark?{surface:"#20213B","surface-muted":"#292744",line:"#343451","brand-soft":"#292744","secondary-solid":"#8EDDF0","secondary-soft":"#8EDDF0","secondary-foreground":"#18374B",secondary:"#18374B","secondary-line":"#8EDDF0","nav-solid":"#E5A5DB","nav-foreground":"#42264F","progress-solid":"#8EDDF0","progress-track":"#383653","brand-foreground":"#24183F","selection-foreground":"#24183F"}:{surface:"#F3F8FF","surface-muted":"#EAD5F2",line:"#DCE0F0","brand-soft":"#EAD5F2","secondary-solid":"#B5E6F3","secondary-soft":"#B5E6F3","secondary-foreground":"#285A79",secondary:"#285A79","secondary-line":"#B5E6F3","nav-solid":"#EABCE8","nav-foreground":"#713D78","progress-solid":"#50BCD9","progress-track":"#DCE5F4","brand-foreground":"#FFFFFF","selection-foreground":"#FFFFFF"};
 for(const [k,v] of Object.entries(galaxy))values[k]=rgb(v).join(" ");
 }
 const typography=textPalettes[themes.indexOf(t)]||textPalettes[0];
 const backgrounds=[values.canvas,values.surface,values["surface-muted"],values["brand-soft"]];
 const safeText=(hex:string,bgs:string[])=>{
 let v=rgb(hex);const target=dark?255:0;
 for(let i=0;i<40&&bgs.some(bg=>contrast(v,bg.split(" ").map(Number))<4.5);i++)v=v.map(n=>Math.round(n+(target-n)*.16));
 return v.join(" ");
 };
 values.text=safeText(typography[dark?2:0],backgrounds);
 values["text-muted"]=safeText(typography[dark?3:1],backgrounds);
 values["text-subtle"]=safeText(typography[dark?3:1],backgrounds);
 values["brand-text"]=safeText(t[0]==="Apple & Honey"?(dark?"#EBC477":"#86551E"):primary,backgrounds);
 for(const [k,v] of Object.entries(values))root.style.setProperty("--color-"+k,v);
}
export function AppearanceInitializer(){
 useEffect(()=>{const media=matchMedia("(prefers-color-scheme: dark)");const sync=()=>apply(read());sync();media.addEventListener("change",sync);window.addEventListener("storage",sync);return()=>{media.removeEventListener("change",sync);window.removeEventListener("storage",sync);};},[]);
 return null;
}
export function AppearanceEditor(){
 const [p,setP]=useState<Preference>(defaults);
 const [status,setStatus]=useState("");
 useEffect(()=>setP(read()),[]);
 function update(next:Preference){setP(next);apply(next);try{localStorage.setItem(key,JSON.stringify(next));setStatus("Saved on this device");}catch{setStatus("Applied for this session only");}}
 return <div className="space-y-4">
 <section className="rounded-xl border border-line bg-surface p-4" data-setting-label="Display mode"><h3 className="font-semibold">Display mode</h3><div className="mt-3 grid grid-cols-3 gap-2">{(["light","dark","system"] as const).map(mode=><button key={mode} type="button" aria-pressed={p.mode===mode} onClick={()=>update({...p,mode})} className={"min-h-11 rounded-lg border border-line capitalize "+(p.mode===mode?"bg-brand-soft text-brand font-semibold":"bg-surface text-text")}>{mode}</button>)}</div></section>
 {[0,5,10].map(start=><section key={start} className="rounded-xl border border-line bg-surface p-4" data-setting-label={start?"Premium themes":"Color theme"}><h3 className="font-semibold">{collections[start/5]}</h3>{start>0&&<p className="mt-1 text-xs text-text-muted">Premium collection · Unlocked during beta</p>}<div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">{themes.slice(start,start+5).map(t=><button key={t[0]} type="button" aria-pressed={p.theme===t[0]} onClick={()=>update({...p,theme:t[0]})} className={"min-w-0 rounded-xl border p-2 text-left "+(p.theme===t[0]?"border-brand ring-2 ring-brand":"border-line")}><span className="flex h-14 overflow-hidden rounded-lg" aria-hidden="true">{[false,true].map(d=><span key={String(d)} className="flex flex-1 flex-col justify-center gap-1 p-1.5" style={{background:refinedPalettes[themes.indexOf(t)][d?1:0]}}>{[refinedPalettes[themes.indexOf(t)][d?3:2],rolePalettes[themes.indexOf(t)][d?5:2]].map((color,i)=><span key={i} className="block h-2 rounded" style={{background:color}}/>)}</span>)}</span><span className="mt-2 block text-sm font-medium">{t[0]}{p.theme===t[0]?" ✓":""}</span></button>)}</div></section>)}
 <button type="button" className="min-h-11 text-sm font-medium text-brand" onClick={()=>update(defaults)}>Reset appearance</button><p role="status" className="text-xs text-text-muted">{status}</p></div>;
}
