"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Moon, Sun, Monitor } from "lucide-react";

const legacyThemes = [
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
    "Rose Garden",
    "#A03E73",
    "#F3A6D0",
    "#FFF1F6",
    "#291B26"
  ],
  [
    "Lavender Hills",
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
const legacy: Record<string,string> = {"Ohr & Choshech":"Day & Night",Daisy:"Cherry Blossom Lake",Rose:"Rose Garden",Lavender:"Lavender Hills","Grape & Olive":"Vineyard","Pomegranate & Date":"Orchard",Shoham:"Atzei Shittim","Heaven & Earth":"Earth & Heaven",Blue:"Default Blue",Green:"Default Green",Purple:"Default Purple",Onyx:"Default Black","Beseder Default":"Default Blue",Blossom:"Rose Garden",Evergreen:"Bareket",Eden:"Bareket",Ocean:"Techelet","Arba Minim":"Sukkos",Pomegranate:"Apple & Honey",Sefarim:"Kiddush",Champagne:"Matza","Shabbos Queen":"Shabbos Candles",Midnight:"Day & Night",Moonlight:"Day & Night","Sunrise, Sunset":"Sunrise & Sunset",Bougainvillea:"Choco B\'Sakit",Shuk:"Choco B\'Sakit","Cherry Blossom":"Cherry Blossom Lake",Opal:"Tulip Fields",Peony:"Tulip Fields",Wheat:"Wheat & Barley",Barley:"Wheat & Barley",Grape:"Vineyard",Olive:"Vineyard",Date:"Orchard","Grape & Pomegranate":"Vineyard","Olive & Date":"Orchard"};
type Mode = "light" | "dark" | "system";
type Preference = { theme: string; mode: Mode };
const key = "beseder.appearance.v1";
const defaults: Preference = {theme:"Default Blue",mode:"light"};
let sessionPreference: Preference | undefined;
function read(): Preference {
 if(sessionPreference) return sessionPreference;
 try { const p=JSON.parse(localStorage.getItem(key)||"null"); const theme=typeof p?.theme==="string"?(Object.prototype.hasOwnProperty.call(legacy,p.theme)?legacy[p.theme]:p.theme):""; return {theme:catalogThemes.some(t=>t.name===theme)?theme:theme==="Bareket"?"Default Green":theme==="Shesh"?"Malchus":"Default Blue",mode:["light","dark","system"].includes(p?.mode)?p.mode:"light"}; } catch {return defaults;}
}
const rgb=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const mix=(a:string,b:string,w:number)=>rgb(a).map((v,i)=>Math.round(v*(1-w)+rgb(b)[i]*w)).join(" ");
const luminance=(v:number[])=>v.map(n=>{const x=n/255;return x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4);}).reduce((sum,n,i)=>sum+n*[.2126,.7152,.0722][i],0);
const contrast=(a:number[],b:number[])=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
function readable(hex:string,bg:string,dark:boolean){let v=rgb(hex);const b=bg.split(" ").map(Number);const target=dark?255:0;for(let i=0;i<30&&contrast(v,b)<4.5;i++)v=v.map(n=>Math.round(n+(target-n)*.12));return v.join(" ");}
function applyLegacy(p:Preference){
 const t=legacyThemes.find(t=>t[0]===p.theme)||legacyThemes[0];
 const dark=p.mode==="dark"||(p.mode==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);
 const root=document.documentElement;
 root.dataset.appearance=dark?"dark":"light";
 root.dataset.theme=t[0].toLowerCase();
 const accent=dark?t[2]:t[1], canvas=dark?t[4]:t[3];
 const values:Record<string,string>={canvas:rgb(canvas).join(" "),surface:dark?mix(canvas,"#FFFFFF",.055):"255 255 255","surface-muted":mix(canvas,accent,dark?.13:.08),line:mix(canvas,dark?"#FFFFFF":"#000000",dark?.19:.13),text:dark?"241 243 247":"26 37 58","text-muted":dark?"190 199 212":"83 98 121","text-subtle":dark?"167 178 195":"96 110 132",brand:rgb(accent).join(" "),"brand-strong":mix(accent,dark?"#FFFFFF":"#000000",.15),"brand-soft":mix(canvas,accent,dark?.20:.10),"brand-foreground":dark?rgb(canvas).join(" "):"255 255 255"};
 const layer=layeredPalettes[legacyThemes.indexOf(t)]||layeredPalettes[0];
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
 const role=rolePalettes[legacyThemes.indexOf(t)]||rolePalettes[0];
 for(const [i,name] of ["nav","selection","progress"].entries()){
 const color=rgb(role[i+(dark?3:0)]);
 values[name+"-solid"]=color.join(" ");
 values[name+"-foreground"]=contrast(color,[255,255,255])>=4.5?"255 255 255":"0 0 0";
 }
 const refined=refinedPalettes[legacyThemes.indexOf(t)]||refinedPalettes[0];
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
 const typography=textPalettes[legacyThemes.indexOf(t)]||textPalettes[0];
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

type Palette = readonly [string,string,string,string,string,string];
type CatalogTheme = {name:string;description:string;light:Palette;dark:Palette;preserve:boolean};
type Collection = {name:string;description:string;themes:CatalogTheme[]};
const catalog: Collection[] = [
  {
    "name": "Essentials",
    "description": "Clean everyday design",
    "themes": [
      {
        "name": "Default Blue",
        "description": "Classic everyday appearance",
        "light": [
          "#F5F7FA",
          "#FFFFFF",
          "#2563EB",
          "#E8F0FE",
          "#172033",
          "#2563EB"
        ],
        "dark": [
          "#101827",
          "#1C293D",
          "#6198FF",
          "#263B59",
          "#EAF0FA",
          "#6198FF"
        ],
        "preserve": false
      },
      {
        "name": "Default Green",
        "description": "Classic everyday appearance",
        "light": [
          "#F5F8F6",
          "#FFFFFF",
          "#16834B",
          "#E5F3E9",
          "#192B22",
          "#16834B"
        ],
        "dark": [
          "#101D17",
          "#1C2C23",
          "#4BC982",
          "#264634",
          "#E8F3EC",
          "#4BC982"
        ],
        "preserve": false
      },
      {
        "name": "Default Purple",
        "description": "Classic everyday appearance",
        "light": [
          "#F7F5FA",
          "#FFFFFF",
          "#7C3AED",
          "#F0E8FC",
          "#292035",
          "#7C3AED"
        ],
        "dark": [
          "#191322",
          "#292036",
          "#AD85F5",
          "#3B2B53",
          "#F1EBFA",
          "#AD85F5"
        ],
        "preserve": false
      },
      {
        "name": "Default Black",
        "description": "Classic everyday appearance",
        "light": [
          "#F5F5F5",
          "#FFFFFF",
          "#222222",
          "#EAEAEA",
          "#171717",
          "#222222"
        ],
        "dark": [
          "#101010",
          "#202020",
          "#F0F0F0",
          "#353535",
          "#F5F5F5",
          "#F0F0F0"
        ],
        "preserve": false
      }
    ]
  },
  {
    "name": "Sacred Colors",
    "description": "Sacred dyes and royal splendor",
    "themes": [
      {
        "name": "Techelet",
        "description": "Celestial silk",
        "light": [
          "#E0EAFB",
          "#EFF4FF",
          "#4269B4",
          "#93B8EC",
          "#293E6C",
          "#8BB9E7"
        ],
        "dark": [
          "#111D38",
          "#202F50",
          "#91B6F4",
          "#6FA2E8",
          "#E8F0FF",
          "#C4DDFB"
        ],
        "preserve": false
      },
      {
        "name": "Argaman",
        "description": "Imperial amethyst and reddish royal purple",
        "light": [
          "#EEE2F5",
          "#F8EFFA",
          "#80457F",
          "#D6A6CE",
          "#4E305F",
          "#B6A0DE"
        ],
        "dark": [
          "#231329",
          "#39213F",
          "#C99DDB",
          "#C17EA9",
          "#F5E6F9",
          "#A89BDD"
        ],
        "preserve": false
      },
      {
        "name": "Tola'at Shani",
        "description": "Sacred scarlet silk",
        "light": [
          "#F7E5E3",
          "#FFF2EF",
          "#B43B43",
          "#EBA49C",
          "#652B35",
          "#D2A38B"
        ],
        "dark": [
          "#2A101A",
          "#401D28",
          "#E47779",
          "#C34A53",
          "#FCE7E5",
          "#E2B09B"
        ],
        "preserve": false
      },
      {
        "name": "Malchus",
        "description": "Imperial velvet and antique gold",
        "light": [
          "#E9E5F0",
          "#F6F1F7",
          "#62417F",
          "#D6B25A",
          "#392B4B",
          "#963E53"
        ],
        "dark": [
          "#171426",
          "#292039",
          "#9978C4",
          "#D9B866",
          "#F2E8F6",
          "#A94660"
        ],
        "preserve": false
      }
    ]
  },
  {
    "name": "Mishkan",
    "description": "Sacred craftsmanship and splendor",
    "themes": [
      {
        "name": "Precious Metals",
        "description": "Brushed gold, silver and copper",
        "light": [
          "#F5EAD3",
          "#FFF8EA",
          "#A77B32",
          "#D5DCE5",
          "#59452E",
          "#C58A68"
        ],
        "dark": [
          "#1D1C23",
          "#302D35",
          "#E8C77D",
          "#C7D1E0",
          "#FFF1D9",
          "#D19777"
        ],
        "preserve": false
      },
      {
        "name": "Atzei Shittim",
        "description": "Golden acacia and midnight woodwork",
        "light": [
          "#F0DFC4",
          "#FFF6E8",
          "#986333",
          "#DAB582",
          "#65432D",
          "#C68A49"
        ],
        "dark": [
          "#241710",
          "#40291E",
          "#E2B37B",
          "#B87950",
          "#F5E5CF",
          "#C58C55"
        ],
        "preserve": false
      },
      {
        "name": "Choshen",
        "description": "Opalescent and royal gemstones",
        "light": [
          "#EEE7F5",
          "#FFFAFD",
          "#7955A5",
          "#B6DFD9",
          "#48375F",
          "#E8B0CA"
        ],
        "dark": [
          "#17152C",
          "#29243E",
          "#B69AE9",
          "#55C4AC",
          "#F8EDF9",
          "#EAC17B"
        ],
        "preserve": false
      },
      {
        "name": "Bigdei Kehunah",
        "description": "White linen and the blue Me’il",
        "light": [
          "#F3F0E8",
          "#FFFFFF",
          "#285A98",
          "#E3C78C",
          "#34435B",
          "#A43D50"
        ],
        "dark": [
          "#142B55",
          "#203D6B",
          "#E6C581",
          "#80B1E8",
          "#FFF7E7",
          "#C45B79"
        ],
        "preserve": false
      }
    ]
  },
  {
    "name": "Shabbos",
    "description": "Warmth and holiness",
    "themes": [
      {
        "name": "Kiddush",
        "description": "Merlot velvet, polished silver and champagne gold",
        "light": [
          "#F6EEF3",
          "#FFF8FB",
          "#7C2F57",
          "#C9CFDA",
          "#45243F",
          "#DDBD81"
        ],
        "dark": [
          "#1E1223",
          "#322036",
          "#D08AAF",
          "#D4D9E6",
          "#F8EBF1",
          "#E4C483"
        ],
        "preserve": false
      },
      {
        "name": "Havdalah",
        "description": "Lavender besamim and sacred flame",
        "light": [
          "#EFE6F6",
          "#F5EDF9",
          "#79549D",
          "#D3AD91",
          "#50365F",
          "#D3AD91"
        ],
        "dark": [
          "#190D32",
          "#302047",
          "#B49AEF",
          "#F58B63",
          "#F5E9FF",
          "#F6D28C"
        ],
        "preserve": false
      },
      {
        "name": "Shabbos Candles",
        "description": "Sun-warmed silver and ivory by day, a home filled with candlelight by night",
        "light": [
          "#F9EEDB",
          "#FFFCF5",
          "#E1E1D9",
          "#F2E3C4",
          "#514A42",
          "#DCB969"
        ],
        "dark": [
          "#3F3440",
          "#352D39",
          "#FFE0A8",
          "#51434F",
          "#FFF5E6",
          "#FFD28B"
        ],
        "preserve": false
      },
      {
        "name": "Challah",
        "description": "Friday kitchen · golden braids, honey wood and blue tiles",
        "light": [
          "#F8EEDC",
          "#FFFAF1",
          "#8F5A26",
          "#E3A64F",
          "#4A3523",
          "#8EAFCD"
        ],
        "dark": [
          "#15223A",
          "#1E2F49",
          "#F1C789",
          "#E3A64F",
          "#FFF1DC",
          "#9DBBDA"
        ],
        "preserve": false
      }
    ]
  },
  {
    "name": "Chagim",
    "description": "The Jewish year",
    "themes": [
      {
        "name": "Apple & Honey",
        "description": "Apple red and honey",
        "light": [
          "#FFF2D5",
          "#FFFBEE",
          "#B83B42",
          "#E3AE42",
          "#62312A",
          "#E3AE42"
        ],
        "dark": [
          "#32151D",
          "#49222C",
          "#D56D72",
          "#EAC16B",
          "#FFF1D4",
          "#EAC16B"
        ],
        "preserve": true
      },
      {
        "name": "Sukkos",
        "description": "Forest green and gold",
        "light": [
          "#F3F1DF",
          "#FFFDF5",
          "#245740",
          "#C5A151",
          "#263D30",
          "#C5A151"
        ],
        "dark": [
          "#10291E",
          "#203D2D",
          "#79AA83",
          "#D5B367",
          "#F3EAD0",
          "#D5B367"
        ],
        "preserve": true
      },
      {
        "name": "Matza",
        "description": "Rustic toasted wheat",
        "light": [
          "#F1E4D4",
          "#FFF9EF",
          "#93633F",
          "#C3A17B",
          "#60432E",
          "#C3A17B"
        ],
        "dark": [
          "#241A15",
          "#3D2B21",
          "#BD8B60",
          "#D8B696",
          "#F3E0CA",
          "#D8B696"
        ],
        "preserve": false
      },
      {
        "name": "Chanukah",
        "description": "Royal sapphire and miraculous golden light",
        "light": [
          "#E2ECFC",
          "#F0F5FF",
          "#365CA8",
          "#F0CE7E",
          "#233E75",
          "#A9C4F0"
        ],
        "dark": [
          "#101B38",
          "#1D3056",
          "#8DB5F5",
          "#F4CE79",
          "#E9F1FF",
          "#E9F1FF"
        ],
        "preserve": false
      }
    ]
  },
  {
    "name": "Four Holy Cities",
    "description": "Fire, air, earth and water",
    "themes": [
      {
        "name": "Jerusalem",
        "description": "Golden sandstone / sacred embers",
        "light": [
          "#FAF0DC",
          "#FFFBF2",
          "#D5AC50",
          "#F0D89A",
          "#70502D",
          "#C45A40"
        ],
        "dark": [
          "#191C2A",
          "#292D3D",
          "#F2CE82",
          "#D9AE62",
          "#FFF1D6",
          "#D65A39"
        ],
        "preserve": false
      },
      {
        "name": "Tzfat",
        "description": "Turquoise mountain air / cedar forest",
        "light": [
          "#E6EFF5",
          "#E3E6E8",
          "#1767A7",
          "#A4C5A8",
          "#354957",
          "#299BD5"
        ],
        "dark": [
          "#142338",
          "#29394D",
          "#79C5FA",
          "#83B99A",
          "#E7F0FA",
          "#409FE0"
        ],
        "preserve": false
      },
      {
        "name": "Chevron",
        "description": "Ancient warm earth",
        "light": [
          "#F2E7DD",
          "#FFF9F2",
          "#925C43",
          "#BBA181",
          "#52382C",
          "#BBA181"
        ],
        "dark": [
          "#2C201B",
          "#443027",
          "#CB987C",
          "#BFA780",
          "#F3E4D8",
          "#BFA780"
        ],
        "preserve": false
      },
      {
        "name": "Tiberias",
        "description": "Luminous lake water",
        "light": [
          "#E5F3F4",
          "#F9FFFF",
          "#258B9F",
          "#8FCBC9",
          "#214F60",
          "#8FCBC9"
        ],
        "dark": [
          "#102C39",
          "#1B4351",
          "#75C9DE",
          "#84C5B8",
          "#E5F8FA",
          "#84C5B8"
        ],
        "preserve": false
      }
    ]
  },
  {
    "name": "Creation",
    "description": "From the natural world to the heavens",
    "themes": [
      {
        "name": "Day & Night",
        "description": "Shemesh & Yareach — clear blue skies, radiant gold and tranquil moonstone",
        "light": [
          "#EDF6FC",
          "#FFFEFC",
          "#246FA8",
          "#FFE09B",
          "#213C55",
          "#F6C04D"
        ],
        "dark": [
          "#172340",
          "#243254",
          "#536FA4",
          "#B7CAEC",
          "#F0F4FC",
          "#9DB5E5"
        ],
        "preserve": false
      },
      {
        "name": "Earth & Heaven",
        "description": "Living woodland and luminous heavens",
        "light": [
          "#DFEFFB",
          "#E5F2E5",
          "#477D59",
          "#704735",
          "#344C3D",
          "#A9D6F5"
        ],
        "dark": [
          "#080E1E",
          "#142441",
          "#91B9FF",
          "#F4F9FF",
          "#EDF5FF",
          "#DCEBFF"
        ],
        "preserve": false
      },
      {
        "name": "Galaxy",
        "description": "Spiral galaxies and translucent nebulae",
        "light": [
          "#DDF3F6",
          "#F4EDFF",
          "#7952B9",
          "#91E1E3",
          "#45335F",
          "#EAB3E6"
        ],
        "dark": [
          "#0D0925",
          "#24183F",
          "#B99AFB",
          "#70E4DE",
          "#F3E9FF",
          "#E9A4F1"
        ],
        "preserve": false
      }
    ]
  },
  {
    "name": "Bloom",
    "description": "Romantic botanical pastels",
    "themes": [
      {
        "name": "Rose Garden",
        "description": "Sissinghurst, England · Blush pink and crimson",
        "light": [
          "#FCEEF0",
          "#FFFAF9",
          "#B62D4E",
          "#F3B8C5",
          "#552636",
          "#638166"
        ],
        "dark": [
          "#321932",
          "#44283E",
          "#E4A0AE",
          "#C1878D",
          "#F4E3E8",
          "#D7BC91"
        ],
        "preserve": false
      },
      {
        "name": "Lavender Hills",
        "description": "Valensole, Provence · Blush skies and violet fields",
        "light": [
          "#F0E5F4",
          "#FDF8FC",
          "#784C98",
          "#D0C8E8",
          "#4F4365",
          "#708A78"
        ],
        "dark": [
          "#24213F",
          "#3D3558",
          "#D7B1E5",
          "#C1A1E7",
          "#EFE3F5",
          "#F2DAAA"
        ],
        "preserve": false
      },
      {
        "name": "Cherry Blossom Lake",
        "description": "Lake Kawaguchi, Japan · Sakura, Fuji and still blue water",
        "light": [
          "#E7EAF2",
          "#FFF8F9",
          "#EDC3D4",
          "#DEDCEA",
          "#3A3650",
          "#A2B0CB"
        ],
        "dark": [
          "#1A2448",
          "#2B385A",
          "#E4B5D0",
          "#BDA9D0",
          "#F5EBF1",
          "#ABC4E4"
        ],
        "preserve": false
      },
      {
        "name": "Tulip Fields",
        "description": "Pink and apricot tulips in spring; a moonlit Dutch blue hour",
        "light": [
          "#FFFAF8",
          "#FFFDFC",
          "#F3ABC4",
          "#FAD8C7",
          "#4D3340",
          "#FAE5A0"
        ],
        "dark": [
          "#1C2644",
          "#2B385F",
          "#F6B5CB",
          "#FFD0BD",
          "#FFF2F5",
          "#F7D896"
        ],
        "preserve": false
      }
    ]
  },
  {
    "name": "Israeli Summer",
    "description": "Sunny Mediterranean nostalgia",
    "themes": [
      {
        "name": "Avatiach",
        "description": "Watermelon pink and green",
        "light": [
          "#FCE5E9",
          "#FFF5F6",
          "#348365",
          "#F3839C",
          "#285344",
          "#F3839C"
        ],
        "dark": [
          "#12382B",
          "#224C3C",
          "#F38CA4",
          "#78BB91",
          "#FFE5EC",
          "#78BB91"
        ],
        "preserve": true
      },
      {
        "name": "Sababa",
        "description": "Sand, coastal blue and gold",
        "light": [
          "#F6EBD7",
          "#FFFCF5",
          "#347C9C",
          "#F2BF53",
          "#305568",
          "#F2BF53"
        ],
        "dark": [
          "#102C43",
          "#20445D",
          "#F4C86C",
          "#83B8D0",
          "#FFF2D6",
          "#83B8D0"
        ],
        "preserve": true
      },
      {
        "name": "Limonana",
        "description": "Fresh mint and sunny lemon",
        "light": [
          "#D9F5E5",
          "#EAF8EB",
          "#287E65",
          "#F5E46C",
          "#235649",
          "#A4DDCB"
        ],
        "dark": [
          "#102D28",
          "#21483D",
          "#7BD9B5",
          "#F3E67D",
          "#D5F4E7",
          "#A5DBC7"
        ],
        "preserve": false
      },
      {
        "name": "Choco B'Sakit",
        "description": "Chocolate milk and playful blue",
        "light": [
          "#F4E6D9",
          "#FFF9F1",
          "#895B42",
          "#68AEE0",
          "#5B3D2D",
          "#68AEE0"
        ],
        "dark": [
          "#2D1B16",
          "#493026",
          "#D5A27E",
          "#83C8F3",
          "#FBE8D7",
          "#83C8F3"
        ],
        "preserve": false
      }
    ]
  },
  {
    "name": "Four Seasons",
    "description": "The changing natural world",
    "themes": [
      {
        "name": "Spring",
        "description": "Blossom, sky, lake and meadow in harmony",
        "light": [
          "#F8F4EC",
          "#FFFEFB",
          "#3B7A45",
          "#FFB0C3",
          "#3B2A2F",
          "#73B4AC"
        ],
        "dark": [
          "#172840",
          "#1E2F48",
          "#FF9AC0",
          "#8FBFC9",
          "#EEF3FF",
          "#6F9FBE"
        ],
        "preserve": false
      },
      {
        "name": "Summer",
        "description": "Sunlit gold and turquoise water",
        "light": [
          "#FFF7E6",
          "#FFFFFF",
          "#14B3CB",
          "#F4A62A",
          "#3E2A1C",
          "#26CBDD"
        ],
        "dark": [
          "#0B2136",
          "#102B45",
          "#FFC76E",
          "#F5B54A",
          "#EAF3FA",
          "#6FAEDB"
        ],
        "preserve": false
      },
      {
        "name": "Autumn",
        "description": "Copper, maple and burgundy",
        "light": [
          "#FFF6EC",
          "#FFFCF8",
          "#B6381B",
          "#FFB321",
          "#4A2219",
          "#ED5312"
        ],
        "dark": [
          "#1E1A28",
          "#2A2030",
          "#FFB352",
          "#FF7A45",
          "#FFF0E0",
          "#DC421E"
        ],
        "preserve": false
      },
      {
        "name": "Winter",
        "description": "Snow, silver and alpine blue",
        "light": [
          "#F4F8FC",
          "#FFFFFF",
          "#3D6480",
          "#B9DCEE",
          "#1F3A52",
          "#518BAB"
        ],
        "dark": [
          "#0E2440",
          "#152C4A",
          "#A2CFFA",
          "#F2D7BD",
          "#EAF3FF",
          "#498AB0"
        ],
        "preserve": false
      }
    ]
  },
  {
    "name": "Seven Species",
    "description": "Grapes, olives, pomegranates, dates and golden harvest",
    "themes": [
      {
        "name": "Wheat & Barley",
        "description": "Golden harvest fields",
        "light": [
          "#FAEBC9",
          "#FFF9EA",
          "#D3A34D",
          "#EBD6AD",
          "#72502B",
          "#B99155"
        ],
        "dark": [
          "#302319",
          "#493725",
          "#F2CD83",
          "#E1C6A0",
          "#FFF1D7",
          "#C79B59"
        ],
        "preserve": false
      },
      {
        "name": "Fig",
        "description": "Pistachio, raspberry and fig purple",
        "light": [
          "#E8F1D3",
          "#F8FBEF",
          "#B44778",
          "#B8D18A",
          "#56334F",
          "#EBA0B9"
        ],
        "dark": [
          "#301C35",
          "#49304D",
          "#F0A0C2",
          "#C6DD91",
          "#FCECF5",
          "#A8C779"
        ],
        "preserve": false
      },
      {
        "name": "Vineyard",
        "description": "Vineyard purple and silvery olive",
        "light": [
          "#E9EDDC",
          "#F7F8F0",
          "#79479F",
          "#B4C28F",
          "#483254",
          "#C9ADE2"
        ],
        "dark": [
          "#252132",
          "#3B3248",
          "#D0A8F0",
          "#B8C99A",
          "#F5EDF9",
          "#8EAA70"
        ],
        "preserve": false
      },
      {
        "name": "Orchard",
        "description": "Ruby fruit and golden caramel",
        "light": [
          "#F9E5D7",
          "#FFF6EB",
          "#BC3453",
          "#E2B17F",
          "#70373D",
          "#C98D56"
        ],
        "dark": [
          "#351820",
          "#502831",
          "#F58DA5",
          "#E7B47E",
          "#FFF0DF",
          "#CE925F"
        ],
        "preserve": false
      }
    ]
  },
  {
    "name": "Creators Choice",
    "description": "Personal favorites",
    "themes": [
      {
        "name": "Sunrise & Sunset",
        "description": "Pastel dawn / dramatic dusk",
        "light": [
          "#E3EDFC",
          "#FFF5EB",
          "#7664AD",
          "#F4B6A5",
          "#51436C",
          "#F5D18D"
        ],
        "dark": [
          "#25152F",
          "#47243E",
          "#EF87A6",
          "#F6AD60",
          "#FFF0E8",
          "#C09AE2"
        ],
        "preserve": false
      }
    ]
  }
];
const catalogThemes=catalog.flatMap(c=>c.themes);
export const themes=catalogThemes.map(t=>[t.name,t.light[2],t.dark[2],t.light[0],t.dark[0]] as const);
const eventName="beseder:appearance";
const resolvedDark=(p:Preference)=>p.mode==="dark"||(p.mode==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);
const rgbString=(hex:string)=>rgb(hex).join(" ");
const foreground=(color:string)=>contrast(rgb(color),[255,255,255])>=4.5?"255 255 255":"0 0 0";
function safeAgainst(hex:string,bgs:string[],dark:boolean){
 let v=rgb(hex);const target=dark?255:0;
 for(let i=0;i<40&&bgs.some(bg=>contrast(v,bg.split(" ").map(Number))<4.5);i++)v=v.map(n=>Math.round(n+(target-n)*.16));
 return v.join(" ");
}
function applyOriginal(p:Preference){
 const theme=catalogThemes.find(t=>t.name===p.theme)??catalogThemes[0];
 if(theme.preserve){applyLegacy(p);return;}
 const dark=resolvedDark(p), [canvas,surface,primary,accent,ink,tertiary]=dark?theme.dark:theme.light;
 const root=document.documentElement;
 root.dataset.appearance=dark?"dark":"light";root.dataset.theme=theme.name.toLowerCase();
 const muted=mix(canvas,primary,dark?.12:.06),soft=mix(canvas,primary,dark?.19:.11);
 const backgrounds=[rgbString(canvas),rgbString(surface),muted,soft];
 const values:Record<string,string>={
 canvas:rgbString(canvas),surface:rgbString(surface),"surface-muted":muted,
 line:mix(canvas,ink,dark?.22:.15),text:safeAgainst(ink,backgrounds,dark),
 "text-muted":safeAgainst(mixHex(ink,canvas,.24),backgrounds,dark),"text-subtle":safeAgainst(mixHex(ink,canvas,.34),backgrounds,dark),
 brand:rgbString(primary),"brand-strong":mix(primary,dark?"#FFFFFF":"#000000",.12),"brand-soft":soft,
 "brand-text":safeAgainst(primary,backgrounds,dark),"brand-foreground":foreground(primary),
 "progress-track":mix(canvas,primary,dark?.25:.13),
 };
 for(const [name,color] of [["nav",primary],["selection",primary],["progress",accent]]){
 values[name+"-solid"]=rgbString(color);values[name+"-foreground"]=foreground(color);
 }
 for(const [name,color] of [["secondary",accent],["tertiary",tertiary]]){
 const background=essentials.has(theme.name)?rgbString(accent):mix(canvas,color,dark?.20:.16);
 values[name+"-solid"]=rgbString(color);values[name+"-foreground"]=foreground(color);
 values[name+"-soft"]=background;values[name]=readable(color,background,dark);values[name+"-line"]=mix(canvas,color,dark?.48:.38);
 }
 for(const [name,value] of Object.entries(values))root.style.setProperty("--color-"+name,value);
}
// Reference themes have individually tuned component roles. Never change them in the shared pass.
const artThemes=new Set(["Avatiach","Sababa","Choco B'Sakit","Sukkos","Apple & Honey","Matza","Day & Night","Galaxy","Sunrise & Sunset","Chevron","Tiberias","Techelet","Argaman","Jerusalem","Tzfat","Earth & Heaven","Kiddush","Limonana","Havdalah","Shabbos Candles","Challah","Chanukah","Malchus","Precious Metals","Atzei Shittim","Choshen","Bigdei Kehunah","Tola'at Shani","Spring","Summer","Autumn","Winter","Rose Garden","Lavender Hills","Cherry Blossom Lake","Tulip Fields","Wheat & Barley","Fig","Vineyard","Orchard"]);
const referenceThemes=new Set(["Apple & Honey","Sukkos","Matza","Avatiach"]);
const essentials=new Set(["Default Blue","Default Green","Default Purple","Default Black"]);
function roles(theme:CatalogTheme,dark:boolean){
 const palette=dark?theme.dark:theme.light;
 const [rawCanvas,rawSurface,primary,accent,ink,tertiary]=palette;
 // Keep the canvas quieter than cards and accents. Mix actual RGB colors, not opacity.
 const canvas=(artThemes.has(theme.name)||essentials.has(theme.name))?rawCanvas:mixHex(rawCanvas,dark?"#12151B":"#F8F9FB",dark?.24:.42);
 const surface=(artThemes.has(theme.name)||essentials.has(theme.name))?rawSurface:mixHex(rawSurface,dark?"#20232A":"#FFFFFF",dark?.18:.22);
 // Separate navigation from primary actions; when three colors exist, give the third a real role.
 const nav=theme.name==="Day & Night"?(dark?"#3D547F":"#FFE8AB"):["Kiddush","Havdalah","Shabbos Candles","Challah","Galaxy","Precious Metals","Choshen","Earth & Heaven"].includes(theme.name)?tertiary:essentials.has(theme.name)?primary:theme.name==="Sunrise & Sunset"||theme.name==="Havdalah"||theme.name==="Summer"||theme.name==="Autumn"||theme.name==="Jerusalem"||theme.name==="Tzfat"||(theme.name==="Earth & Heaven"&&!dark)?(theme.name==="Jerusalem"?primary:tertiary):accent;
 const progress=["Kiddush","Earth & Heaven","Bigdei Kehunah","Rose Garden"].includes(theme.name)?primary:["Galaxy","Precious Metals","Atzei Shittim","Choshen","Day & Night"].includes(theme.name)?tertiary:["Wheat & Barley","Fig","Vineyard","Orchard","Lavender Hills","Cherry Blossom Lake","Tulip Fields","Spring","Summer","Autumn","Winter","Malchus","Techelet","Argaman","Tola\'at Shani"].includes(theme.name)?tertiary:essentials.has(theme.name)?primary:theme.name==="Havdalah"||theme.name==="Shabbos Candles"?tertiary:accent;
 return {canvas,surface,primary,accent,ink,tertiary,nav,progress};
}
function apply(p:Preference){
 const theme=catalogThemes.find(t=>t.name===p.theme)??catalogThemes[0];
 const root=document.documentElement;
 const nextTheme=theme.name.toLowerCase(),nextMode=resolvedDark(p)?"dark":"light";
 const sameTheme=root.dataset.theme===nextTheme;
 if(!sameTheme||!root.dataset.appearance)delete root.dataset.celestialMotion;
 else if(root.dataset.appearance!==nextMode)root.dataset.celestialMotion="on";
 if(artThemes.has(theme.name))root.dataset.themeArt="custom";else delete root.dataset.themeArt;
 if(referenceThemes.has(theme.name)){
 delete root.dataset.colorRoles;
 applyOriginal(p);return;
 }else root.dataset.colorRoles="balanced";
 const dark=resolvedDark(p);
 // Keep the established bespoke Sababa framing and gradients.
 if(theme.preserve&&theme.name==="Sababa"){
 applyLegacy(p);
 // These legacy themes already have solid secondary and navigation roles.
 const color=root.style.getPropertyValue("--color-tertiary-solid").trim().split(" ").map(Number);
 root.style.setProperty("--color-tertiary-foreground",contrast(color,[255,255,255])>=4.5?"255 255 255":"0 0 0");
 return;
 }
 const [rawCanvas,rawSurface,rawPrimary,rawAccent,rawInk,rawTertiary]=dark?theme.dark:theme.light;
 const {canvas,surface,primary,accent,ink,tertiary,nav,progress}=referenceThemes.has(theme.name)?
 {canvas:rawCanvas,surface:rawSurface,primary:rawPrimary,accent:rawAccent,ink:rawInk,tertiary:rawTertiary,nav:rawPrimary,progress:rawAccent}:roles(theme,dark);
 root.dataset.appearance=dark?"dark":"light";root.dataset.theme=theme.name.toLowerCase();
 const muted=mix(surface,ink,dark?.065:.035),soft=essentials.has(theme.name)?rgbString(accent):mix(canvas,primary,dark?.19:.11);
 const backgrounds=[rgbString(canvas),rgbString(surface),muted,soft];
 const values:Record<string,string>={
 canvas:rgbString(canvas),surface:rgbString(surface),"surface-muted":muted,
 line:mix(canvas,ink,dark?.26:.17),text:safeAgainst(ink,backgrounds,dark),
 "text-muted":safeAgainst(mixHex(ink,canvas,.24),backgrounds,dark),"text-subtle":safeAgainst(mixHex(ink,canvas,.34),backgrounds,dark),
 brand:rgbString(primary),"brand-strong":mix(primary,dark?"#FFFFFF":"#000000",.12),"brand-soft":soft,
 "brand-text":safeAgainst(primary,backgrounds,dark),"brand-foreground":foreground(primary),
 "progress-track":mix(surface,ink,dark?.22:.13),
 };
 for(const [name,color] of [["nav",nav],["selection",primary],["progress",progress]]){
 values[name+"-solid"]=rgbString(color);values[name+"-foreground"]=foreground(color);
 }
 for(const [name,color] of [["secondary",accent],["tertiary",tertiary]]){
 const background=mix(canvas,color,dark?.20:.16);
 values[name+"-solid"]=rgbString(color);values[name+"-foreground"]=foreground(color);
 values[name+"-soft"]=background;values[name]=readable(color,background,dark);values[name+"-line"]=mix(canvas,color,dark?.48:.38);
 }
 // Standalone accent icons need their own contrast against ordinary surfaces.
 values["secondary-ink"]=safeAgainst(accent,backgrounds,dark);
 values["tertiary-ink"]=safeAgainst(tertiary,backgrounds,dark);
 // Sun & Moon: intentional solar and lunar roles, rather than a beige/white
 // accent computed from one primary color. These are existing shared tokens.
 if(theme.name==="Day & Night"){
  const solarLunar:Record<string,string>=dark?{
   "surface-muted":"#1D2A47",line:"#42567A","text-muted":"#BAC9E1","text-subtle":"#A7B9D5",
   "brand-strong":"#48618F","brand-soft":"#2D4169","brand-text":"#CEDDF7","brand-foreground":"#F7FAFF",
   "selection-foreground":"#F7FAFF","nav-foreground":"#EAF2FF","progress-track":"#35466A","progress-foreground":"#182D50",
   "secondary-soft":"#304467",secondary:"#D9E6FA","secondary-line":"#536A94","secondary-foreground":"#182D50","secondary-ink":"#D9E6FA",
   "tertiary-soft":"#304467",tertiary:"#CBDCFA","tertiary-line":"#536A94","tertiary-foreground":"#182D50","tertiary-ink":"#CBDCFA"
  }:{
   "surface-muted":"#E9F3FA",line:"#C8DEEC","text-muted":"#506A80","text-subtle":"#506A80",
   "brand-strong":"#195B91","brand-soft":"#DCEFFA","brand-text":"#246FA8","brand-foreground":"#FFFFFF",
   "selection-foreground":"#FFFFFF","nav-foreground":"#213C55","progress-track":"#DDEDF5","progress-foreground":"#213C55",
   "secondary-soft":"#FFF4D7",secondary:"#2B536E","secondary-line":"#ECD6A0","secondary-foreground":"#213C55","secondary-ink":"#2B536E",
   "tertiary-soft":"#FFF4D7",tertiary:"#2B536E","tertiary-line":"#ECD6A0","tertiary-foreground":"#213C55","tertiary-ink":"#2B536E"
  };
  for(const [name,value] of Object.entries(solarLunar))values[name]=rgbString(value);
 }
 for(const [name,value] of Object.entries(values))root.style.setProperty("--color-"+name,value);
}
function mixHex(a:string,b:string,w:number){return "#"+mix(a,b,w).split(" ").map(n=>Number(n).toString(16).padStart(2,"0")).join("");}
function save(next:Preference){
 sessionPreference=next;
 apply(next);
 let persisted=true;
 try{localStorage.setItem(key,JSON.stringify(next));sessionPreference=undefined;}catch{persisted=false;}
 window.dispatchEvent(new Event(eventName));
 return persisted;
}
function subscribe(sync:()=>void){
 const media=window.matchMedia("(prefers-color-scheme: dark)");
 const storage=(e:StorageEvent)=>{if(e.key===key||e.key===null){sessionPreference=undefined;sync();}};
 window.addEventListener(eventName,sync);window.addEventListener("storage",storage);media.addEventListener("change",sync);
 return()=>{window.removeEventListener(eventName,sync);window.removeEventListener("storage",storage);media.removeEventListener("change",sync);};
}
export function cycleAppearanceTheme(direction: -1 | 1){
 const p=read();
 const collection=catalog.find(c=>c.themes.some(t=>t.name===p.theme));
 if(!collection || collection.themes.length<2)return;
 const index=collection.themes.findIndex(t=>t.name===p.theme);
 const next=collection.themes[(index+direction+collection.themes.length)%collection.themes.length];
 save({...p,theme:next.name});
}
export function AppearanceInitializer(){
 useEffect(()=>{const sync=()=>apply(read());sync();return subscribe(sync);},[]);
 return null;
}
export function AppearanceModeToggle(){
 const [dark,setDark]=useState(false);
 useEffect(()=>{const sync=()=>setDark(resolvedDark(read()));sync();return subscribe(sync);},[]);
 const label=dark?"Switch to light mode":"Switch to dark mode";
 return <button type="button" aria-label={label} title={label} onClick={()=>{const p=read();save({...p,mode:resolvedDark(p)?"light":"dark"});}} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-text transition-colors hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
 {dark?<Sun className="h-5 w-5" aria-hidden="true"/>:<Moon className="h-5 w-5" aria-hidden="true"/>}
 </button>;
}
function preview(theme:CatalogTheme,dark:boolean):Palette{
 if(!referenceThemes.has(theme.name)&&theme.name!=="Sababa"){
 const r=roles(theme,dark);
 return [r.canvas,r.surface,r.primary,r.accent,r.ink,r.nav];
 }
 if(!theme.preserve)return dark?theme.dark:theme.light;
 const index=legacyThemes.findIndex(t=>t[0]===theme.name);
 if(index<0)return dark?theme.dark:theme.light;
 const base=refinedPalettes[index][dark?1:0],primary=refinedPalettes[index][dark?3:2],accent=rolePalettes[index][dark?5:2];
 return [base,dark?mixHex(base,"#FFFFFF",.045):mixHex("#FFFFFF",base,.18),primary,accent,textPalettes[index][dark?2:0],layeredPalettes[index][2]];
}
const displayName=(name:string)=>name==="Day & Night"?"Sun & Moon":name==="Vineyard"?"Grapes & Olives":name==="Orchard"?"Pomegranates & Dates":name;
/* Gallery art is static and uses the theme's actual scene assets. Its own
   selector class keeps legacy miniature-header sizing from distorting cards. */
function ThemeArt({theme,dark,height,variant="current"}:{theme:CatalogTheme;dark:boolean;height:number;variant?:"tile"|"current"}){
 const [bg,surface,primary,accent]=preview(theme,dark);
 const fallback=essentials.has(theme.name)?`linear-gradient(135deg, ${bg} 0 52%, ${surface} 52% 70%, ${primary} 70% 100%)`:`radial-gradient(120% 90% at 85% 10%, ${accent}cc, transparent 60%), radial-gradient(90% 80% at 10% 100%, ${bg}, transparent 70%), linear-gradient(135deg, ${primary}, ${accent})`;
 return <span data-preview-theme={theme.name.toLowerCase()} data-preview-mode={dark?"dark":"light"} data-gallery-variant={variant} className="beseder-gallery-art" style={{["--gallery-fallback" as string]:fallback,["--gallery-art-height" as string]:height+"px"}} aria-hidden="true"/>;
}
function ThemeCard({theme,dark,selected,onSelect}:{theme:CatalogTheme;dark:boolean;selected:boolean;onSelect:()=>void}){
 return <button type="button" aria-pressed={selected} aria-label={displayName(theme.name)} data-selected={selected||undefined} onClick={onSelect}
  className="beseder-gallery-card flex w-[46%] flex-col justify-start min-w-[156px] max-w-48 shrink-0 snap-start text-left">
  <span className="beseder-gallery-frame">
   <ThemeArt theme={theme} dark={dark} height={88} variant="tile"/>
  </span>
  <span className="mt-1.5 flex items-start justify-between gap-1 px-1">
   <span className="min-w-0 text-sm font-semibold leading-snug">{displayName(theme.name)}</span>
   <span className="beseder-gallery-selection" aria-hidden="true"><Check className="h-3.5 w-3.5" strokeWidth={3}/></span>
  </span>
  <span className="mt-0.5 block px-1 text-[11px] leading-snug text-text-muted line-clamp-2">{theme.description}</span>
 </button>;
}
function ThemeRow({collection,free,dark,current,onSelect}:{collection:Collection;free:boolean;dark:boolean;current:string;onSelect:(name:string)=>void}){
 const row=useRef<HTMLDivElement>(null);
 // Bring the current theme into view inside its row, without moving the page.
 useEffect(()=>{
  const el=row.current;
  if(!el)return;
  const reveal=()=>{
   if(el.scrollWidth<=el.clientWidth+1){el.scrollLeft=0;return;}
   const card=el.querySelector<HTMLElement>('[aria-pressed="true"]');
   if(!card)return;
   const rowRect=el.getBoundingClientRect(),cardRect=card.getBoundingClientRect();
   if(cardRect.left<rowRect.left+12||cardRect.right>rowRect.right-12){
    el.scrollLeft=Math.max(0,el.scrollLeft+cardRect.left-rowRect.left-16);
   }
  };
  reveal();
  let width=el.clientWidth;
  const observer=new ResizeObserver(()=>{
   if(el.clientWidth!==width){width=el.clientWidth;reveal();}
  });
  observer.observe(el);
  return()=>observer.disconnect();
 },[current]);
 return <section className="beseder-gallery-collection" data-setting-label={collection.name} aria-label={collection.name}>
  <div className="flex items-baseline justify-between gap-3 px-1"><h4 className="text-sm font-semibold">{collection.name}{collection.themes.some(t=>t.name===current)&&<Check className="beseder-gallery-collection-check ml-1 inline h-4 w-4" aria-label="Contains current theme"/>}</h4><span className="shrink-0 text-[11px] text-text-muted">{collection.themes.length} {collection.themes.length===1?"theme":"themes"}{free?" · Free":""}</span></div>
  <p className="mt-0.5 px-1 text-xs text-text-muted">{collection.description}</p>
  <div ref={row} className="beseder-gallery-row -mx-4 mt-2 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
   {collection.themes.map(t=><ThemeCard key={t.name} theme={t} dark={dark} selected={t.name===current} onSelect={()=>onSelect(t.name)}/>)}
  </div>
 </section>;
}
export function AppearanceEditor(){
 const [p,setP]=useState<Preference>(defaults);
 const [previewDark,setPreviewDark]=useState(false);
 const [status,setStatus]=useState("");
 useEffect(()=>{const initial=read();setP(initial);return subscribe(()=>setP(read()));},[]);
 // Previews always match the app's own light or dark look, however it was changed
 // (these settings, the moon button in the header, or the device in System mode).
 useEffect(()=>{const root=document.documentElement,sync=()=>setPreviewDark(root.dataset.appearance==="dark");sync();const observer=new MutationObserver(sync);observer.observe(root,{attributes:true,attributeFilter:["data-appearance"]});return()=>observer.disconnect();},[]);
 function update(next:Preference){setP(next);setStatus(save(next)?"Saved on this device":"Applied for this session only");}
 const active=catalogThemes.find(t=>t.name===p.theme)??catalogThemes[0];
 return <div className="space-y-4">
 <section className="rounded-2xl border border-line bg-surface p-4" data-setting-label="Display mode">
 <h3 className="font-semibold">Display mode</h3><p className="mt-1 text-xs text-text-muted">Choose a look, or follow your device.</p>
 <div className="mt-3 grid grid-cols-3 gap-2">{([{mode:"light",Icon:Sun},{mode:"dark",Icon:Moon},{mode:"system",Icon:Monitor}] as const).map(({mode,Icon})=><button key={mode} type="button" aria-pressed={p.mode===mode} onClick={()=>update({...read(),mode})} className="beseder-gallery-mode flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-xs font-semibold capitalize"><Icon className="h-5 w-5" aria-hidden="true"/>{mode}</button>)}</div>
 </section>
 <section className="overflow-hidden rounded-2xl border border-line bg-surface" data-setting-label="Color theme">
 <ThemeArt theme={active} dark={previewDark} height={96}/>
 <div className="p-4"><p className="text-xs font-medium text-text-muted">Current theme</p><h3 className="mt-1 font-semibold">{displayName(active.name)}</h3><p className="mt-1 text-xs text-text-muted">{active.description}</p></div>
 </section>
 <div className="px-1"><h3 className="font-semibold">Themes</h3><p className="mt-1 text-xs text-text-muted">{catalogThemes.length} themes · shown in {previewDark?"dark":"light"} mode · all free during beta</p></div>
 <div className="space-y-6">
 {catalog.map((collection,index)=><ThemeRow key={collection.name} collection={collection} free={index===0} dark={previewDark} current={p.theme} onSelect={name=>update({...read(),theme:name})}/>)}
 </div>
 <button type="button" className="min-h-11 w-full rounded-xl border border-line bg-surface text-sm font-medium text-text" onClick={()=>update(defaults)}>Reset appearance</button><p role="status" className="text-xs text-text-muted">{status}</p>
 </div>;
}

