"use client";

import { useEffect, useRef, useState } from "react";
import { LocateFixed, Maximize2 } from "lucide-react";
import { clusterMapPoints,localMapZoom } from "@/features/shuls/lib/map-layout";
import { formatClockTime } from "@/features/calendar/lib/time-format";
import { hasPassed } from "@/features/shuls/lib/format";
import "./shuls-map.css";

export interface MapShul {
  shulId: string;
  shulName: string;
  lat: number;
  lng: number;
  distanceMiles: number;
  nextTime?: string;
  minutesUntil?: number;
}

interface ShulsMapProps {
  shuls: MapShul[];
  selectedShulId: string | null;
  onSelect: (shulId: string) => void;
  onCluster: (shulIds:string[])=>void;
  userLat: number;
  userLng: number;
  favoriteIds: Set<string>;
  timeFormat: "12h" | "24h";
  distanceMi: number;
  zoomPreference?:"nearby"|"neighborhood"|"wide";
  locationSource: "gps"|"manual"|"saved";
}

function pinWidth(label:string,size:number){return label.length>2?Math.max(52,label.length*6+14):size;}
/** The look is in shuls-map.css, so pins follow the theme. */
function makePinHtml(kind:""|"time"|"selected",size:number,label:string,isFav:boolean):string {
  return `<div class="beseder-shul-pin${kind&&` beseder-shul-pin--${kind}`}" style="width:${pinWidth(label,size)}px;height:${size}px">${label}${isFav?'<span class="beseder-shul-pin-star">★</span>':""}</div>`;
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

export function ShulsMap({ shuls, selectedShulId, onSelect, onCluster, userLat, userLng, favoriteIds, timeFormat, distanceMi, locationSource,zoomPreference="neighborhood" }: ShulsMapProps) {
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
  const onClusterRef=useRef(onCluster);onClusterRef.current=onCluster;
  const selectedRef=useRef<MapShul|undefined>(undefined);
  selectedRef.current=shuls.find(s=>s.shulId===selectedShulId);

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

      const map = L.map(containerRef.current, { zoomSnap: 0.5,scrollWheelZoom:false }).setView([userLat, userLng], (zoomPreference==="nearby"?17:zoomPreference==="wide"?13:localMapZoom(distanceMi)));
      mapRef.current = map;
      const osmAttribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
      const addFallback=()=>L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:osmAttribution,maxZoom:19,className:"beseder-map-tiles"}).addTo(map);
      const key=process.env.NEXT_PUBLIC_MAPTILER_KEY?.trim();
      if(key){
        const layer=L.tileLayer("https://api.maptiler.com/maps/base-v4-light/256/{z}/{x}/{y}.png?key="+encodeURIComponent(key),{attribution:'&copy; <a href="https://www.maptiler.com/copyright/">MapTiler</a> '+osmAttribution,maxZoom:19,className:"beseder-map-tiles"}).addTo(map);
        let failures=0;let fellBack=false;
        layer.on("tileerror",()=>{if(!fellBack&&++failures>=3){fellBack=true;map.removeLayer(layer);addFallback();}});
      }else addFallback();
      locationHaloRef.current=L.circleMarker([userLat,userLng],{radius:22,stroke:false,fillOpacity:0.18,interactive:false,className:"beseder-map-here"}).addTo(map);
      userMarkerRef.current = L.circleMarker([userLat, userLng], {
        radius: 8, weight: 3, fillOpacity: 1, className: "beseder-map-here",
      }).addTo(map).bindTooltip(locationSource==="gps"?"Your location":"Search location");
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

  useEffect(()=>{const node=containerRef.current;if(!node||!mapReady)return;let frame=0;const observer=new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(!node.clientWidth||!node.clientHeight)return;const map=mapRef.current;map?.invalidateSize({pan:false});const selected=selectedRef.current;if(selected&&map)map.panInside([selected.lat,selected.lng],{padding:[40,40],animate:false});});});observer.observe(node);return()=>{observer.disconnect();cancelAnimationFrame(frame);};},[mapReady]);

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
      userMarkerRef.current?.setTooltipContent(locationSource==="gps"?"Your location":"Search location");
      const locationKey=userLat.toFixed(5)+","+userLng.toFixed(5)+":"+zoomPreference+":"+distanceMi;
      if(lastFitKeyRef.current!==locationKey){lastFitKeyRef.current=locationKey;map.setView([userLat,userLng],(zoomPreference==="nearby"?17:zoomPreference==="wide"?13:localMapZoom(distanceMi)),{animate:false});}

      // Remove old markers
      markerMapRef.current.forEach((m) => m.remove());
      markerMapRef.current.clear();
      clusterMarkersRef.current.forEach(marker=>marker.remove());
      clusterMarkersRef.current=[];
      const sorted=[...shuls].sort((a,b)=>Number(b.shulId===selectedShulId)-Number(a.shulId===selectedShulId)||a.distanceMiles-b.distanceMiles);
      const byId=new Map(sorted.map(s=>[s.shulId,s]));
      const clusters=clusterMapPoints(sorted.filter(s=>s.shulId!==selectedShulId).map(s=>{const p=map.project([s.lat,s.lng],map.getZoom());return {id:s.shulId,x:p.x,y:p.y};}), map.getZoom()<14?80:65);
      const singles=new Set<string>(selectedShulId?[selectedShulId]:[]);
      for(const c of clusters){
        if(c.points.length===1){singles.add(c.points[0].id);continue;}
        const anchor=byId.get(c.points[0].id)!;
        const members=c.points.map(p=>byId.get(p.id)!);
        const coord=map.unproject([c.x,c.y],map.getZoom());
        const clusterIcon=L.divIcon({className:"",html:makePinHtml("",32,String(members.length),false),iconSize:[32,32],iconAnchor:[16,16]});
        const marker=L.marker(coord,{icon:clusterIcon,zIndexOffset:100,title:members.length+" nearby shuls",alt:members.length+" nearby shuls"}).addTo(map);
        marker.on("click",()=>{if(map.getZoom()<15 && members.some(member=>Math.abs(member.lat-anchor.lat)>0.0003||Math.abs(member.lng-anchor.lng)>0.0003))map.setView([anchor.lat,anchor.lng],Math.min(15,map.getZoom()+1));else onClusterRef.current(members.map(member=>member.shulId));});
        clusterMarkersRef.current.push(marker);
      }
      sorted.filter(s=>singles.has(s.shulId)).forEach((s) => {
        const isFav = favoriteIds.has(s.shulId);
        const isSelected = s.shulId === selectedShulId;
        const hasTime = s.nextTime !== undefined;
        const kind = isSelected ? "selected" : hasTime && !hasPassed({minutesUntil:s.minutesUntil??0},0) ? "time" : "";
        const size = isSelected ? 36 : 30;
        const label = s.nextTime ? escapeHtml(formatClockTime(s.nextTime,timeFormat)??"") : "•";
        const width=pinWidth(label,size);

        const icon = L.divIcon({
          className: "",
          html: makePinHtml(kind,size,label,isFav),
          iconSize: [width,size],
          iconAnchor: [width/2,size/2],
        });

        const marker=L.marker([s.lat,s.lng],{icon,title:s.shulName,alt:s.shulName,zIndexOffset:isSelected?500:0}).addTo(map);
        // The details panel provides the name; no overlapping tooltip.
        marker.on("click",()=>onSelectRef.current(s.shulId));
        markerMapRef.current.set(s.shulId, marker);
      });


    });

    return () => {
      cancelled = true;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shuls, favoriteIds, userLat, userLng, timeFormat, mapReady, mapZoom, selectedShulId, distanceMi, locationSource, zoomPreference]);

  useEffect(()=>{if(!selectedShulId||!mapReady)return;const selected=selectedRef.current;const map=mapRef.current;if(selected&&map){map.invalidateSize({pan:false});map.panInside([selected.lat,selected.lng],{padding:[40,40],animate:false});}},[selectedShulId,mapReady]);
  function recenter(){mapRef.current?.setView([userLat,userLng],(zoomPreference==="nearby"?17:zoomPreference==="wide"?13:localMapZoom(distanceMi)),{animate:true});}
  function showArea(){if(!mapRef.current||!shuls.length)return;mapRef.current.fitBounds([[userLat,userLng],...shuls.map(s=>[s.lat,s.lng])],{padding:[35,35],maxZoom:15});}

  return (
    <div className="relative h-full w-full" style={{isolation:"isolate"}}>
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossOrigin="" />
      <div ref={containerRef} className="h-full w-full bg-surfaceMuted" />
      <div className="absolute bottom-8 right-2 z-[1100] flex flex-col gap-1.5"><button type="button" title="Center on search location" aria-label="Center on search location" onClick={recenter} className="flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-surface text-brand shadow-soft"><LocateFixed className="h-5 w-5"/></button><button type="button" title="Show whole search area" aria-label="Show whole search area" onClick={showArea} className="flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-surface text-brand shadow-soft"><Maximize2 className="h-5 w-5"/></button></div>
    </div>
  );
}
