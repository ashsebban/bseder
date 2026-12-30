import { useSyncExternalStore } from "react";

// It stays open from page to page, because the app behind it is the preview. Closing the tab closes it.
const KEY = "beseder.theme-builder", CHANGED = "beseder:theme-builder";
const isOpen = () => { try { return sessionStorage.getItem(KEY) === "open"; } catch { return false; } };
const set = (open: boolean) => { try { if (open) sessionStorage.setItem(KEY, "open"); else sessionStorage.removeItem(KEY); } catch { /* It can't open here. */ } window.dispatchEvent(new Event(CHANGED)); };
export const openBuilder = () => set(true), closeBuilder = () => set(false);
const subscribe = (sync: () => void) => { window.addEventListener(CHANGED, sync); return () => window.removeEventListener(CHANGED, sync); };
export const useBuilderOpen = () => useSyncExternalStore(subscribe, isOpen, () => false);
