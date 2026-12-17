"use client";
import { useEffect, useRef, useState } from "react";

const sources = ["/themes/limonana-day.svg", "/themes/limonana-night.svg"] as const;
let sceneAssets: Promise<string[]> | undefined;
function loadScenes(){
 if(!sceneAssets) sceneAssets=Promise.all(sources.map(async url=>{
  const response=await fetch(url);
  if(!response.ok) throw new Error("Unable to load Limonana scene");
  return response.text();
 })).catch(error=>{sceneAssets=undefined;throw error;});
 return sceneAssets;
}

export function LimonanaScene(){
 const [active,setActive]=useState(false);
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const root=document.documentElement;
  const sync=()=>setActive(root.dataset.theme==="limonana"&&root.dataset.themeArt==="custom");
  const observer=new MutationObserver(sync);
  observer.observe(root,{attributes:true,attributeFilter:["data-theme","data-theme-art"]});
  sync();
  return()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  const el=ref.current;
  if(!active||!el)return;
  let cancelled=false;
  const fit=()=>{
   if(!el.clientWidth||!el.clientHeight)return;
   const visibleWidth=150*el.clientWidth/el.clientHeight;
   const w=Math.max(750,visibleWidth);
   for(const svg of el.querySelectorAll("svg")){
    svg.setAttribute("viewBox",String(360-w/2)+" 0 "+String(w)+" 150");
    svg.querySelector('[data-lim-edge="left"]')?.setAttribute("transform","translate("+String(360-visibleWidth/2)+" 0)");
    svg.querySelector('[data-lim-edge="right"]')?.setAttribute("transform","translate("+String(360+visibleWidth/2)+" 0) scale(-1 1)");
   }
  };
  const resize=new ResizeObserver(fit);
  resize.observe(el);
  void loadScenes().then(assets=>{
   if(cancelled)return;
   const layers=[el.querySelector(".lim-day"),el.querySelector(".lim-night")];
   const parser=new DOMParser();
   const svgs=assets.map(asset=>parser.parseFromString(asset,"image/svg+xml").documentElement);
   if(layers.some(layer=>!layer)||svgs.some(svg=>svg.localName!=="svg"))return;
   svgs.forEach((svg,i)=>layers[i]?.replaceChildren(document.importNode(svg,true)));
   fit();
   el.dataset.inlineReady="true";
  }).catch(()=>{/* Keep the full-width CSS fallback if an asset fails. */});
  return()=>{cancelled=true;resize.disconnect();};
 },[active]);
 if(!active)return null;
 return <div ref={ref} className="beseder-limonana-scene" aria-hidden="true"><div className="lim-day"/><div className="lim-night"/></div>;
}
