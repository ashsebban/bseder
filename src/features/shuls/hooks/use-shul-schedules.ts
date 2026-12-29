"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import type {Prayer,ShulGroup} from "@/features/shuls/types/minyan";
import {consolidateShuls,linkFavorites} from "@/features/shuls/lib/consolidate-shuls";
import {loadFavorites} from "@/features/shuls/lib/favorites";
import {loadShulsCache,saveShulsCache,ageShulGroups} from "@/features/shuls/lib/shuls-results-cache";
const PRAYERS:Prayer[]=["shacharit","mincha","maariv"];
type Entry={groups:ShulGroup[]|null;receivedAt:number;pending:boolean;warning:string|null;directoryLimited:boolean};
type State={key:string;entries:Partial<Record<Prayer,Entry>>};
const EMPTY_GROUPS:ShulGroup[]=[];
interface Options {lat:number|null;lng:number|null;distance:number;nusach:string;dateOffset:number;dateKey:string;maarivWindow:string;activePrayer:Prayer;enabled:boolean}
export function useShulSchedules({lat,lng,distance,nusach,dateOffset,dateKey,maarivWindow,activePrayer,enabled}:Options){
 const key=JSON.stringify([lat,lng,distance,nusach,dateKey,maarivWindow,dateOffset]);
 const [state,setState]=useState<State>({key:"",entries:{}});
 const activeRef=useRef(activePrayer);activeRef.current=activePrayer;
 const requestRef=useRef<(retry?:boolean)=>void>(()=>{});
 useEffect(()=>{
   if(!enabled||lat===null||lng===null){requestRef.current=()=>{};return;}
   const controller=new AbortController();
   let cancelled=false;
   const entries:Partial<Record<Prayer,Entry>>={};
   const running=new Set<Prayer>();
   const cacheKey=(p:Prayer)=>JSON.stringify([Math.round(lat*1000)/1000,Math.round(lng*1000)/1000,distance,nusach,p,dateKey,p==="maariv"?maarivWindow:"day"]);
   for(const p of PRAYERS){
     const cached=loadShulsCache(cacheKey(p),dateOffset);
     entries[p]={groups:cached?.shulGroups??null,receivedAt:Date.now(),pending:!cached?.fresh,warning:null,directoryLimited:cached?.directoryLimited??false};
   }
   const publish=()=>{if(!cancelled)setState({key,entries:{...entries}});};
   async function fetchPrayer(p:Prayer){
     const previous=entries[p]!;
     const params=new URLSearchParams({lat:String(lat),lng:String(lng),distance:String(distance),prayer:p,tzOffsetMins:String(-new Date().getTimezoneOffset())});
     if(nusach!=="all")params.set("nusach",nusach);
     if(dateOffset!==0)params.set("dateOffset",String(dateOffset));
     try{
       const response=await fetch("/api/minyanim?"+params,{signal:controller.signal});
       if(!response.ok)throw new Error("Schedule request failed");
       const data=await response.json() as {shulGroups?:ShulGroup[];_meta?:{scheduleUnavailable?:boolean;partial?:boolean;directoryLimited?:boolean}};
       if(cancelled)return;
       if(!Array.isArray(data.shulGroups))throw new Error("Invalid schedule response");
       const partial=data._meta?.partial===true;
       const unavailable = data._meta?.scheduleUnavailable === true;
       const saved = previous.groups?.some(g => g.occurrences.length > 0);
       const useSaved = partial && saved && !data.shulGroups.some(g => g.occurrences.length > 0);
       const warning = useSaved
         ? "Showing saved times. Confirm with the shul before traveling."
         : unavailable ? "No schedule came back. Try again or set a time manually."
         : partial ? "Some results are missing. Confirm times with the shul." : null;
       entries[p] = {
         groups: useSaved ? ageShulGroups(previous.groups!, previous.receivedAt) : data.shulGroups,
         receivedAt: Date.now(), pending: false, warning,
         directoryLimited: data._meta?.directoryLimited ?? false,
       };
       if(!partial)saveShulsCache(cacheKey(p),data.shulGroups,new Date(),entries[p]!.directoryLimited);
     }catch{
       if(cancelled)return;
       entries[p]={...previous,pending:false,warning:previous.groups?.length?"Showing saved results. Refresh unavailable.":"Could not load schedules. Try again."};
     }finally{
       running.delete(p);publish();
     }
   }
   requestRef.current=(retry=false)=>{
     if(cancelled)return;
     const p=activeRef.current;
     if (running.has(p) || (!retry && !entries[p]?.pending)) return;
     entries[p] = { ...entries[p]!, pending: true, warning: null };
     running.add(p);
     publish();
     void fetchPrayer(p);
   };
   publish();
   requestRef.current();
   return()=>{cancelled=true;controller.abort();requestRef.current=()=>{};};
 // Load another prayer only when selected. Keep completed results for this search.
 },[key,enabled]);
 useEffect(()=>requestRef.current(),[activePrayer]);
 const entry=state.key===key?state.entries[activePrayer]:undefined;
 const groups=useMemo(()=>entry?.groups?linkFavorites(consolidateShuls(ageShulGroups(entry.groups,entry.receivedAt)),loadFavorites()):EMPTY_GROUPS,[entry,activePrayer]);
 const knownDirectory=useMemo(()=>{if(state.key!==key)return EMPTY_GROUPS;const found=new Map<string,ShulGroup>();for(const p of PRAYERS){for(const g of state.entries[p]?.groups??[])if(!found.has(g.shulId))found.set(g.shulId,{...g,occurrences:[]});}return linkFavorites(consolidateShuls([...found.values()]),loadFavorites());},[state,key]);
 return {groups,knownDirectory,loading:enabled&&(!entry||entry.pending&&entry.groups===null),refetching:!!entry?.pending&&entry.groups!==null,warning:entry?.warning??null,failed:!!entry?.warning,directoryLimited:entry?.directoryLimited??false,retry:()=>requestRef.current(true)};
}
