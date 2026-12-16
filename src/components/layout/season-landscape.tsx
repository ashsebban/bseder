"use client";
import { useEffect, useRef, useState } from "react";
const seasons = new Set(["winter"]);
const assets = new Map<string, Promise<string>>();
function load(season: string) {
 let task=assets.get(season);
 if(!task){task=fetch("/themes/seasons/"+season+"-banner.svg").then(r=>{if(!r.ok)throw new Error("Season art unavailable");return r.text();}).catch(e=>{assets.delete(season);throw e;});assets.set(season,task);}
 return task;
}
export function SeasonLandscape(){
 const ref=useRef<HTMLSpanElement>(null);
 const [season,setSeason]=useState("");
 useEffect(()=>{
  const root=document.documentElement;
  const sync=()=>{const t=root.dataset.theme??"";setSeason(seasons.has(t)&&root.dataset.themeArt==="custom"?t:"");};
  const observer=new MutationObserver(sync);
  observer.observe(root,{attributes:true,attributeFilter:["data-theme","data-theme-art"]});sync();
  return()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  const el=ref.current;if(!el)return;
  el.replaceChildren();delete el.dataset.ready;
  if(!season)return;
  let cancelled=false;
  const fit=()=>{if(!el.clientWidth||!el.clientHeight)return;const visible=150*el.clientWidth/el.clientHeight,w=Math.max(800,visible);const svg=el.querySelector("svg");if(!svg)return;svg.setAttribute("viewBox",String(400-w/2)+" 0 "+String(w)+" 150");svg.querySelector('[data-season-edge="left"]')?.setAttribute("transform","translate("+String(400-visible/2+31)+" 147)");svg.querySelector('[data-season-edge="right"]')?.setAttribute("transform","translate("+String(400+visible/2-31)+" 147)");};
  const resize=new ResizeObserver(fit);resize.observe(el);
  void load(season).then(source=>{if(cancelled)return;const svg=new DOMParser().parseFromString(source,"image/svg+xml").documentElement;if(svg.localName!=="svg")return;el.replaceChildren(document.importNode(svg,true));fit();el.dataset.ready="true";}).catch(()=>{});
  return()=>{cancelled=true;resize.disconnect();};
 },[season]);
 if (!season) return (
   <>
     <span className="season-shore-day" aria-hidden="true" />
     <span className="season-shore-night" aria-hidden="true" />
   </>
 );
 return <span ref={ref} className="beseder-season-land" aria-hidden="true"/>;
}
