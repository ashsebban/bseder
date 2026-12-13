"use client";

import { useEffect, useRef, useState } from "react";
import { LocateFixed, Maximize2 } from "lucide-react";
import { clusterMapPoints,localMapZoom } from "@/features/shuls/lib/map-layout";
import type { Prayer } from "@/features/shuls/types/minyan";

const PRAYER_COLORS: Record<Prayer, string> = {
  shacharit: "#3569dc",
  mincha: "#3569dc",
  maariv: "#3569dc",
};

export interface MapShul {
  shulId: string;
  shulName: string;
  address: string;
  lat: number;
  lng: number;
  distanceMiles: number;
  nusach: string;
  phone?: string;
  rabbi?: string;
  position?: number;
  nextTime?: string;
  schedulePending?: boolean;
  prayer?: Prayer;
  minutesUntil?: number;
}

interface ShulsMapProps {
  shuls: MapShul[];
  selectedShulId: string | null;
  onSelect: (shulId: string) => void;
  userLat: number;
  userLng: number;
  favoriteIds: Set<string>;
  timeFormat: "12h" | "24h";
  distanceMi: number;
  locationSource: "gps"|"manual"|"saved";
}

function pinWidth(label:string,size:number){return label.length>2?Math.max(46,label.length*6+12):size;}
function makePinHtml(color:string,size:number,label:string,isFav:boolean,isSelected:boolean):string {
  const filled=isSelected;
  return `<div style="position:relative;box-sizing:border-box;width:${pinWidth(label,size)}px;height:${size}px;border-radius:999px;background:${filled?color:"#fff"};border:1.5px solid ${color};box-shadow:0 2px 5px #172b4d24;display:flex;align-items:center;justify-content:center;font:700 11px system-ui,sans-serif;color:${filled?"#fff":color};white-space:nowrap;cursor:pointer">${label}${isFav?'<span style="position:absolute;top:-6px;right:-4px;background:white;color:#b7791f;border:1px solid #e8d5a2;border-radius:50%;width:14px;height:14px;text-align:center;font-size:10px">★</span>':""}</div>`;
}

function fmt24to12(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const period = (h ?? 0) >= 12 ? "PM" : "AM";
  const h12 = (h ?? 0) % 12 || 12;
  return `${h12}:${(m ?? 0).toString().padStart(2, "0")} ${period}`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case "\"":
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return char;
    }
  });
}

export function ShulsMap({ shuls, selectedShulId, onSelect, userLat, userLng, favoriteIds, timeFormat, distanceMi, locationSource }: ShulsMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mapReady, setMapReady] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapRef = useRef<any>(null);
  // shulId → leaflet marker
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const markerMapRef = useRef<Map<string, any>>(new Map());
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const userMarkerRef = useRef<any>(null);
  const locationHaloRef=useRef<import("leaflet").CircleMarker|null>(null);
  const lastFitKeyRef = useRef("");
  const [mapZoom,setMapZoom]=useState(15);
  const clusterMarkersRef=useRef<import("leaflet").Marker[]>([]);
  const onSelectRef=useRef(onSelect);
  onSelectRef.current=onSelect;

  // ── Init map once ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    let cancelled = false;

    import("leaflet").then((L) => {
      if (cancelled || !containerRef.current || mapRef.current) return;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (L.Icon.Default.prototype as any)._getIconUrl;

      // Leaflet tags initialized DOM nodes. React Strict Mode and HMR can reuse
      // the same node before our ref is populated, so clear any stale instance.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((containerRef.current as any)._leaflet_id) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        delete (containerRef.current as any)._leaflet_id;
      }

      const map = L.map(containerRef.current, { zoomSnap: 0.5,scrollWheelZoom:false }).setView([userLat, userLng], localMapZoom(distanceMi));
      mapRef.current = map;
      const osmAttribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
      const addFallback=()=>L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:osmAttribution,maxZoom:19,className:"beseder-map-tiles"}).addTo(map);
      const key=process.env.NEXT_PUBLIC_MAPTILER_KEY?.trim();
      if(key){
        const layer=L.tileLayer("https://api.maptiler.com/maps/base-v4-light/256/{z}/{x}/{y}.png?key="+encodeURIComponent(key),{attribution:'&copy; <a href="https://www.maptiler.com/copyright/">MapTiler</a> '+osmAttribution,maxZoom:19}).addTo(map);
        let failures=0;let fellBack=false;
        layer.on("tileerror",()=>{if(!fellBack&&++failures>=3){fellBack=true;map.removeLayer(layer);addFallback();}});
      }else addFallback();
      locationHaloRef.current=L.circleMarker([userLat,userLng],{radius:22,stroke:false,fillColor:"#3569dc",fillOpacity:0.13,interactive:false}).addTo(map);
      userMarkerRef.current = L.circleMarker([userLat, userLng], {
        radius: 8, fillColor: "#3a6fed", color: "#fff", weight: 3, fillOpacity: 1,
      }).addTo(map).bindPopup(locationSource==="gps"?"Your location":"Search location");
      setMapZoom(map.getZoom());
      map.on("zoomend",()=>setMapZoom(map.getZoom()));
      setMapReady(true);
    });

    return () => {
      cancelled = true;
      markerMapRef.current.forEach((marker) => marker.remove());
      markerMapRef.current.clear();
      clusterMarkersRef.current.forEach(marker=>marker.remove());
      clusterMarkersRef.current=[];
      locationHaloRef.current?.remove();locationHaloRef.current=null;
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
      setMapReady(false);
      lastFitKeyRef.current = "";
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(()=>{const node=containerRef.current;if(!node||!mapReady)return;const observer=new ResizeObserver(()=>{if(node.clientWidth&&node.clientHeight)mapRef.current?.invalidateSize({pan:false});});observer.observe(node);return()=>observer.disconnect();},[mapReady]);

  // ── Rebuild pins when shul list changes ───────────────────────────────────────
  // Rebuild selected pin styling without fitting the whole search area.
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    let cancelled = false;

    import("leaflet").then((L) => {
      const map = mapRef.current;
      if (cancelled || !map) return;

      locationHaloRef.current?.setLatLng([userLat,userLng]);
      userMarkerRef.current?.setLatLng([userLat, userLng]);
      userMarkerRef.current?.setPopupContent(locationSource==="gps"?"Your location":"Search location");
      const locationKey=userLat.toFixed(5)+","+userLng.toFixed(5);
      if(lastFitKeyRef.current!==locationKey){lastFitKeyRef.current=locationKey;map.setView([userLat,userLng],localMapZoom(distanceMi),{animate:false});}

      // Remove old markers
      markerMapRef.current.forEach((m) => m.remove());
      markerMapRef.current.clear();
      clusterMarkersRef.current.forEach(marker=>marker.remove());
      clusterMarkersRef.current=[];
      const sorted=[...shuls].sort((a,b)=>Number(b.shulId===selectedShulId)-Number(a.shulId===selectedShulId)||a.distanceMiles-b.distanceMiles);
      const byId=new Map(sorted.map(s=>[s.shulId,s]));
      const clusters=clusterMapPoints(sorted.map(s=>{const p=map.project([s.lat,s.lng],map.getZoom());return {id:s.shulId,x:p.x,y:p.y};}), map.getZoom()<14?80:65);
      const singles=new Set<string>();
      for(const c of clusters){
        if(c.points.length===1){singles.add(c.points[0].id);continue;}
        const anchor=byId.get(c.points[0].id)!;
        if(c.points.some(p=>p.id===selectedShulId))singles.add(selectedShulId!);
        const rest=c.points.filter(p=>!singles.has(p.id));
        if(!rest.length)continue;
        const coord=map.unproject([c.x,c.y],map.getZoom());
        const clusterIcon=L.divIcon({className:"",html:makePinHtml("#3569dc",30,String(rest.length),false,false),iconSize:[30,30],iconAnchor:[15,15]});
        const marker=L.marker(coord,{icon:clusterIcon,zIndexOffset:100, title:rest.length+" nearby shuls"}).addTo(map);
        const members=rest.map(p=>byId.get(p.id)!);
        if(map.getZoom()<17){marker.on("click",()=>map.setView([anchor.lat,anchor.lng],Math.min(19,map.getZoom()+2)));}
        else {
          const content=document.createElement("div");
          const heading=document.createElement("p");heading.textContent=members.length+" nearby shuls";heading.style.fontWeight="700";content.appendChild(heading);
          const list=document.createElement("div");list.style.maxHeight="180px";list.style.overflowY="auto";content.appendChild(list);
          for(const member of members){const button=document.createElement("button");button.type="button";button.textContent=(member.nextTime?(timeFormat==="12h"?fmt24to12(member.nextTime):member.nextTime)+" · ":"")+member.shulName;button.style.cssText="display:block;width:100%;text-align:left;padding:9px 0;border-bottom:1px solid #e2e8f0;color:#285bc5;font-weight:600";button.onclick=()=>{onSelectRef.current(member.shulId);map.closePopup();};list.appendChild(button);}
          marker.bindPopup(content,{maxWidth:260});
        }
        clusterMarkersRef.current.push(marker);
      }
      sorted.filter(s=>singles.has(s.shulId)).forEach((s) => {
        const isFav = favoriteIds.has(s.shulId);
        const isSelected = s.shulId === selectedShulId;
        const hasTime = s.nextTime !== undefined;
        const color = hasTime ? PRAYER_COLORS[s.prayer ?? "maariv"] : "#64748b";
        const size = isSelected ? 29 : 23;
        const label = s.nextTime ? escapeHtml(timeFormat==="12h"?fmt24to12(s.nextTime):s.nextTime) : "•";
        const width=pinWidth(label,size);

        const icon = L.divIcon({
          className: "",
          html: makePinHtml(color, size, label, isFav, isSelected),
          iconSize: [width, size],
          iconAnchor: [width / 2, size / 2],
        });

        const marker=L.marker([s.lat,s.lng],{icon,title:s.shulName,alt:s.shulName,zIndexOffset:isSelected?500:0}).addTo(map);
        if(isSelected){const name=document.createElement("span");name.textContent=s.shulName;marker.bindTooltip(name,{permanent:true,direction:"top",offset:[0,-15],className:"beseder-selected-tooltip"});}
        marker.on("click",()=>onSelectRef.current(s.shulId));
        markerMapRef.current.set(s.shulId, marker);
      });


    });

    return () => {
      cancelled = true;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shuls, favoriteIds, userLat, userLng, timeFormat, mapReady, mapZoom, selectedShulId, distanceMi, locationSource]);

  useEffect(()=>{
    const selected=shuls.find(s=>s.shulId===selectedShulId);
    if(selected&&mapRef.current){const map=mapRef.current;const point=map.project([selected.lat,selected.lng],map.getZoom());const offset=window.innerWidth<1024?Math.min(65,map.getSize().y*0.18):0;map.panTo(map.unproject([point.x,point.y+offset],map.getZoom()),{animate:true});}
  },[selectedShulId]);
  function recenter(){mapRef.current?.setView([userLat,userLng],localMapZoom(distanceMi),{animate:true});}
  function showArea(){if(!mapRef.current||!shuls.length)return;mapRef.current.fitBounds([[userLat,userLng],...shuls.map(s=>[s.lat,s.lng])],{padding:[35,35],maxZoom:15});}

  return (
    <div className="relative h-full w-full" style={{isolation:"isolate"}}>
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossOrigin="" />
      <style>{`
        .beseder-map-tiles { filter: saturate(0.56) brightness(1.055) contrast(0.92); }
        .beseder-selected-tooltip { max-width: 170px; white-space: normal; font: 600 12px/1.3 system-ui,sans-serif; color:#1e293b; border-radius:7px; padding:5px 8px; box-shadow:0 2px 8px #172b4d18; }
        .leaflet-container .leaflet-control-zoom { border:1px solid #e2e8f0; border-radius:10px; overflow:hidden; box-shadow:0 2px 8px #172b4d15; }
        .leaflet-container .leaflet-control-zoom a { width:34px;height:34px;line-height:34px;color:#475569;font-size:20px; }
        .leaflet-container .leaflet-control-attribution { font-size:9px; }
      `}</style>
      <div ref={containerRef} className="h-full w-full bg-slate-100" />
      <div className="absolute bottom-8 right-2 z-[1100] flex flex-col gap-1.5"><button type="button" title="Center on search location" aria-label="Center on search location" onClick={recenter} className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-brand shadow-md"><LocateFixed className="h-5 w-5"/></button><button type="button" title="Show whole search area" aria-label="Show whole search area" onClick={showArea} className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-md"><Maximize2 className="h-5 w-5"/></button></div>
    </div>
  );
}
