"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import type {Prayer,ShulGroup} from "@/features/shuls/types/minyan";
import {consolidateShuls} from "@/features/shuls/lib/consolidate-shuls";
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
   const queued=new Set<Prayer>();
   const running=new Set<Prayer>();
   const cacheKey=(p:Prayer)=>JSON.stringify([Math.round(lat*1000)/1000,Math.round(lng*1000)/1000,distance,nusach,p,dateKey,p==="maariv"?maarivWindow:"day"]);
   for(const p of PRAYERS){
     const cached=loadShulsCache(cacheKey(p),dateOffset);
     entries[p]={groups:cached?.shulGroups??null,receivedAt:Date.now(),pending:!cached?.fresh,warning:null,directoryLimited:cached?.directoryLimited??false};
     if(!cached?.fresh)queued.add(p);
   }
   const publish=()=>{if(!cancelled)setState({key,entries:{...entries}});};
   function pump(){
     if(cancelled)return;
     while(running.size<2&&queued.size){
       const p=queued.has(activeRef.current)?activeRef.current:[...queued][0]!;
       queued.delete(p);running.add(p);
       void fetchPrayer(p);
     }
   }
   async function fetchPrayer(p:Prayer){
     const previous=entries[p]!;
     const params=new URLSearchParams({lat:String(lat),lng:String(lng),distance:String(distance),prayer:p,tzOffsetMins:String(-new Date().getTimezoneOffset())});
     if(nusach!=="all")params.set("nusach",nusach);
     if(dateOffset!==0)params.set("dateOffset",String(dateOffset));
     try{
       const response=await fetch("/api/minyanim?"+params,{signal:controller.signal});
       if(!response.ok)throw new Error("Schedule request failed");
       const data=await response.json() as {shulGroups?:ShulGroup[];_meta?:{partial?:boolean;directoryLimited?:boolean}};
       if(cancelled)return;
       if(!Array.isArray(data.shulGroups))throw new Error("Invalid schedule response");
       const partial=data._meta?.partial===true;
       entries[p]={groups:partial&&previous.groups?.length?ageShulGroups(previous.groups,previous.receivedAt):data.shulGroups,receivedAt:Date.now(),pending:false,warning:partial?"Some schedules could not be refreshed. Confirm times with the shul.":null,directoryLimited:data._meta?.directoryLimited??false};
       if(!partial)saveShulsCache(cacheKey(p),data.shulGroups,new Date(),entries[p]!.directoryLimited);
     }catch{
       if(cancelled)return;
       entries[p]={...previous,pending:false,warning:previous.groups?.length?"Showing saved results. Refresh unavailable.":"Could not load schedules. Try again."};
     }finally{
       running.delete(p);publish();pump();
     }
   }
   requestRef.current=(retry=false)=>{
     if(cancelled)return;
     const p=activeRef.current;
     if(retry&&!running.has(p)&&!queued.has(p)){
       entries[p]={...entries[p]!,pending:true,warning:null};queued.add(p);publish();
     }
     pump();
   };
   publish();pump();
   return()=>{cancelled=true;controller.abort();requestRef.current=()=>{};};
 // Active prayer only changes queue priority, not the lifetime of this search.
 },[key,enabled]);
 useEffect(()=>requestRef.current(),[activePrayer]);
 const entry=state.key===key?state.entries[activePrayer]:undefined;
 const groups=useMemo(()=>entry?.groups?consolidateShuls(ageShulGroups(entry.groups,entry.receivedAt)):EMPTY_GROUPS,[entry,activePrayer]);
 const knownDirectory=useMemo(()=>{if(state.key!==key)return EMPTY_GROUPS;const found=new Map<string,ShulGroup>();for(const p of PRAYERS){for(const g of state.entries[p]?.groups??[])if(!found.has(g.shulId))found.set(g.shulId,{...g,occurrences:[]});}return consolidateShuls([...found.values()]);},[state,key]);
 return {groups,knownDirectory,loading:enabled&&(!entry||entry.pending&&entry.groups===null),refetching:!!entry?.pending&&entry.groups!==null,warning:entry?.warning??null,directoryLimited:entry?.directoryLimited??false,retry:()=>requestRef.current(true)};
}
