"use client";
import { useEffect, useState } from "react";
export function LimonanaScene(){
 const [active,setActive]=useState(false);
 useEffect(()=>{
  const root=document.documentElement;
  const sync=()=>setActive(root.dataset.theme==="limonana"&&root.dataset.themeArt==="custom");
  const observer=new MutationObserver(sync);observer.observe(root,{attributes:true,attributeFilter:["data-theme","data-theme-art"]});sync();return()=>observer.disconnect();
 },[]);
 if(!active)return null;
 return <div className="beseder-limonana-scene" aria-hidden="true"><div className="lim-day"/><div className="lim-night"/></div>;
}
