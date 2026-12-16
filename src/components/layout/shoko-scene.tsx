"use client";
import { useEffect, useRef, useState } from "react";

const sources = ["/themes/shoko-day.svg", "/themes/shoko-night.svg"] as const;
let sceneAssets: Promise<string[]> | undefined;
function loadScenes(){
 if(!sceneAssets) sceneAssets=Promise.all(sources.map(async url=>{
  const response=await fetch(url);
  if(!response.ok) throw new Error("Unable to load Shoko scene");
  return response.text();
 })).catch(error=>{sceneAssets=undefined;throw error;});
 return sceneAssets;
}

export function ShokoScene(){
 const [active,setActive]=useState(false);
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const root=document.documentElement;
  const sync=()=>setActive(root.dataset.theme==="choco b\'sakit"&&root.dataset.themeArt==="custom");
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
   const w=Math.max(800,visibleWidth);
   for(const svg of el.querySelectorAll("svg")){
    svg.setAttribute("viewBox",String(400-w/2)+" 0 "+String(w)+" 150");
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
 return <div ref={ref} className="beseder-shoko-scene" aria-hidden="true"><div className="lim-day"/><div className="lim-night"/></div>;
}
