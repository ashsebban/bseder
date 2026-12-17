"use client";
import {useEffect,useState} from "react";
import {defaultDevicePreferences,loadDevicePreferences} from "@/features/settings/lib/device-preferences";
export function useDevicePreferences(scope:string){
 const [prefs,setPrefs]=useState(defaultDevicePreferences);
 const [loaded,setLoaded]=useState<string|null>(null);
 useEffect(()=>{setPrefs(loadDevicePreferences(scope));setLoaded(scope);},[scope]);
 return {prefs,ready:loaded===scope};
}
