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

function formatDistance(distance: number): string {
  return distance < 0.1 ? "< 0.1 mi" : `${distance.toFixed(2)} mi`;
}

function formatUntil(minutes: number | undefined): string {
  if (minutes === undefined) return "";
  if (minutes <= 0) return "now";
  if (minutes < 60) return `in ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder === 0 ? `in ${hours}h` : `in ${hours}h ${remainder}m`;
}

function formatPrayer(prayer: Prayer | undefined): string {
  if (prayer === "shacharit") return "Shacharit";
  if (prayer === "mincha") return "Mincha";
  if (prayer === "maariv") return "Maariv";
  return "Tefila";
}

function titleCase(value: string): string {
  return value
    .split(" ")
    .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : word))
    .join(" ");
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
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 19, className:"beseder-map-tiles",
      }).addTo(map);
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
  // Does NOT run when selectedShulId changes — avoids zoom-out on click.
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    let cancelled = false;

    import("leaflet").then((L) => {
      const map = mapRef.current;
      if (cancelled || !map) return;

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

        const displayTime = s.nextTime
          ? (timeFormat === "12h" ? fmt24to12(s.nextTime) : s.nextTime)
          : null;
        const untilLabel = s.minutesUntil !== undefined && s.minutesUntil >= 0
          ? formatUntil(s.minutesUntil)
          : "";
        const prayerLabel = formatPrayer(s.prayer);
        const timeLabel = displayTime
          ? `<div class="shul-popup-timeblock">
              <div class="shul-popup-prayer">${escapeHtml(prayerLabel)}</div>
              <div class="shul-popup-time-row">
                <span class="shul-popup-time" style="color:${color}">${escapeHtml(displayTime)}</span>
                ${untilLabel ? `<span class="shul-popup-until">${escapeHtml(untilLabel)}</span>` : ""}
              </div>
            </div>`
          : `<div class="shul-popup-empty">${s.schedulePending?"Checking minyan times…":"No upcoming "+escapeHtml(prayerLabel)+" shown"}</div>`;
        const phoneHref = s.phone ? s.phone.replace(/\D/g, "") : "";
        const phoneLink = phoneHref
          ? `<a href="tel:${phoneHref}" class="shul-popup-action shul-popup-action-ghost">Call</a>`
          : "";
        const rabbiLabel = s.rabbi
          ? `<div class="shul-popup-rabbi">Rabbi ${escapeHtml(titleCase(s.rabbi))}</div>`
          : "";
        const directionsHref = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.address)}`;

        const marker = L.marker([s.lat, s.lng], { icon, title:s.shulName, zIndexOffset:isSelected?500:0 })
          .addTo(map)
          .bindPopup(
            `<div class="shul-popup-card">
              <div class="shul-popup-title">${escapeHtml(s.shulName)}</div>
              ${timeLabel}
              <div class="shul-popup-meta">
                <span>${escapeHtml(formatDistance(s.distanceMiles))}</span>
                <span aria-hidden="true">&middot;</span>
                <span>${escapeHtml(s.nusach)}</span>
              </div>
              <div class="shul-popup-address">${escapeHtml(s.address)}</div>
              ${rabbiLabel}
              <div class="shul-popup-actions">
                <button type="button" data-shul-popup-select="${escapeHtml(s.shulId)}" class="shul-popup-action shul-popup-action-primary">Details</button>
                <a href="${directionsHref}" target="_blank" rel="noreferrer" class="shul-popup-action shul-popup-action-secondary">Directions</a>
                ${phoneLink}
              </div>
            </div>`,
            { maxWidth: 320, minWidth: 270, offset: [0, -8], className: "shul-map-popup" },
          );

        marker.on("popupopen", () => {
          const popup = marker.getPopup();
          const root = popup?.getElement();
          const button = root?.querySelector<HTMLButtonElement>("[data-shul-popup-select]");
          button?.addEventListener("click", () => onSelectRef.current(s.shulId));
        });

        // Keep a visible name on the desktop map after rebuilding the selected marker.
        if(isSelected&&window.innerWidth>=1024){const name=document.createElement("span");name.textContent=s.shulName;marker.bindTooltip(name,{permanent:true,direction:"top",offset:[0,-15],className:"beseder-selected-tooltip"});}
        marker.on("click", () => {onSelectRef.current(s.shulId);if(window.innerWidth<1024)marker.closePopup();});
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
    if(selected&&mapRef.current)mapRef.current.panTo([selected.lat,selected.lng],{animate:true});
  },[selectedShulId]);
  function recenter(){mapRef.current?.setView([userLat,userLng],localMapZoom(distanceMi),{animate:true});}
  function showArea(){if(!mapRef.current||!shuls.length)return;mapRef.current.fitBounds([[userLat,userLng],...shuls.map(s=>[s.lat,s.lng])],{padding:[35,35],maxZoom:15});}

  return (
    <div className="relative h-full w-full" style={{isolation:"isolate"}}>
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossOrigin="" />
      <style>{`
        .beseder-selected-tooltip { max-width: 220px; white-space: normal; font-weight: 600; color: #1e293b; border-radius: 6px; }
        .beseder-map-tiles { filter: saturate(0.30) brightness(1.045) contrast(0.92); }
        .shul-map-popup .leaflet-popup-content-wrapper {
          border: 1px solid rgba(148, 163, 184, 0.28);
          border-radius: 8px;
          box-shadow: 0 18px 45px rgba(15, 23, 42, 0.18);
          padding: 0;
        }

        .shul-map-popup .leaflet-popup-content {
          margin: 0;
          width: 270px !important;
        }

        .shul-map-popup .leaflet-popup-tip {
          box-shadow: 0 8px 18px rgba(15, 23, 42, 0.12);
        }

        .shul-map-popup .leaflet-popup-close-button {
          color: #94a3b8;
          font: 22px/28px system-ui, sans-serif;
          height: 28px;
          right: 8px;
          top: 8px;
          width: 28px;
        }

        .shul-map-popup .leaflet-popup-close-button:hover {
          color: #475569;
        }

        .shul-popup-card {
          color: #1e293b;
          font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          padding: 16px;
        }

        .shul-popup-title {
          display: -webkit-box;
          font-size: 15px;
          font-weight: 800;
          line-height: 1.2;
          overflow: hidden;
          padding-right: 22px;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
        }

        .shul-popup-timeblock {
          border-top: 1px solid rgba(226, 232, 240, 0.9);
          margin-top: 11px;
          padding-top: 10px;
        }

        .shul-popup-prayer {
          color: #64748b;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 0.12em;
          line-height: 1;
          text-transform: uppercase;
        }

        .shul-popup-time-row {
          align-items: baseline;
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: 4px;
        }

        .shul-popup-time {
          font-size: 22px;
          font-weight: 900;
          letter-spacing: 0;
          line-height: 1.05;
        }

        .shul-popup-until {
          color: #64748b;
          font-size: 13px;
          font-weight: 800;
        }

        .shul-popup-empty {
          border-top: 1px solid rgba(226, 232, 240, 0.9);
          color: #64748b;
          font-size: 12px;
          font-weight: 700;
          line-height: 1.35;
          margin-top: 11px;
          padding-top: 10px;
        }

        .shul-popup-meta {
          align-items: center;
          color: #94a3b8;
          display: flex;
          flex-wrap: wrap;
          font-size: 12px;
          font-weight: 800;
          gap: 6px;
          margin-top: 9px;
        }

        .shul-popup-address {
          color: #64748b;
          font-size: 12px;
          font-weight: 600;
          line-height: 1.35;
          margin-top: 8px;
        }

        .shul-popup-rabbi {
          color: #64748b;
          font-size: 12px;
          font-weight: 600;
          line-height: 1.35;
          margin-top: 3px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .shul-popup-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 12px;
        }

        .shul-popup-action {
          align-items: center;
          appearance: none;
          border-radius: 7px;
          cursor: pointer;
          display: inline-flex;
          font-size: 12px;
          font-weight: 800;
          justify-content: center;
          line-height: 1;
          min-height: 32px;
          padding: 0 11px;
          text-decoration: none;
        }

        .shul-popup-action-primary {
          background: #eff6ff;
          border: 1px solid #bfdbfe;
          color: #2563eb;
        }

        .shul-popup-action-secondary {
          background: #fff;
          border: 1px solid #e2e8f0;
          color: #475569;
        }

        .shul-popup-action-ghost {
          background: transparent;
          border: 1px solid transparent;
          color: #475569;
          padding-left: 4px;
          padding-right: 4px;
        }
      `}</style>
      <div ref={containerRef} className="h-full w-full bg-slate-100" />
      <div className="absolute bottom-8 right-2 z-[1100] flex flex-col gap-1.5"><button type="button" title="Center on search location" aria-label="Center on search location" onClick={recenter} className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-brand shadow-md"><LocateFixed className="h-5 w-5"/></button><button type="button" title="Show whole search area" aria-label="Show whole search area" onClick={showArea} className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-md"><Maximize2 className="h-5 w-5"/></button></div>
    </div>
  );
}
