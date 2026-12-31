// A test of seven new logos. Only an admin can turn it on, and only for the device in their hand: the choice is kept in
// this browser, and everyone else keeps the logo they have. When one is chosen for good, delete src/features/logos and
// make it BesederLogo.
import { useSyncExternalStore } from "react";
import { BET_MS, BET_AGAIN } from "./bet-story";
import { LOGO_KEY } from "./logo-paint";

/** `ms`: how long its opening takes to tell its story, before it shrinks into the header. `short`: where it starts when you already saw all of
 *  it today. */
export const LOGOS = [
  { id: "rimon", name: "Rimon", ms: 3050, short: 600 },
  { id: "be-seder", name: "BE SEDER", ms: BET_MS - 200, short: BET_AGAIN },
  { id: "six-checks", name: "Six checks", ms: 1950, short: 0 },
  { id: "clean-up", name: "Clean it up", ms: 3600, short: 0 },
  { id: "sunset", name: "Sunset ב", ms: 2150, short: 0 },
  { id: "luchos", name: "Luchos", ms: 3150, short: 0 },
  { id: "big-be", name: "Big BE", ms: 2450, short: 0 },
] as const;
export type LogoId = (typeof LOGOS)[number]["id"];
/** These two already say the name, so it isn't written next to them. */
export const saysName = (logo: LogoId) => logo === "be-seder" || logo === "big-be";
/** Inside the app Rimon has no tile behind him: he hangs from a branch at the top of it. The tile is for the icon and for choosing. */
export const isBare = (logo: LogoId) => logo === "rimon";
const about = (logo: LogoId) => LOGOS.find(l => l.id === logo)!;
export const openingFrom = (logo: LogoId, short: boolean) => short ? about(logo).short : 0;
export const openingMs = (logo: LogoId, short: boolean) => about(logo).ms - openingFrom(logo, short);
/** How the app opens: the logo big on the whole screen, only in the header, or not at all. */
export type Opening = "screen" | "header" | "off";
/** Whether the logo takes the colors of the theme, or keeps its own. */
export type LogoColors = "theme" | "own";
export type LogoChoice = { logo: LogoId | null; opening: Opening; colors: LogoColors };

const START: LogoChoice = { logo: null, opening: "screen", colors: "theme" };

export function readLogoChoice(saved: string | null): LogoChoice {
  try {
    const value = JSON.parse(saved ?? "null") as Partial<LogoChoice> | null;
    return {
      logo: LOGOS.some(l => l.id === value?.logo) ? value!.logo! : null,
      opening: value?.opening === "header" || value?.opening === "off" ? value.opening : "screen",
      colors: value?.colors === "own" ? "own" : "theme",
    };
  } catch { return START; }
}

// ── The one copy of the choice, shared by the header, the sheet and Settings ──
let current: LogoChoice | undefined;
const listeners = new Set<() => void>();
export function logoChoice() {
  if (!current) { try { current = readLogoChoice(localStorage.getItem(LOGO_KEY)); } catch { current = START; } }
  return current;
}
function subscribe(listener: () => void) {
  const storage = (e: StorageEvent) => { if (e.key === LOGO_KEY || e.key === null) { current = undefined; listener(); } };
  listeners.add(listener); window.addEventListener("storage", storage);
  return () => { listeners.delete(listener); window.removeEventListener("storage", storage); };
}
export const useLogoChoice = () => useSyncExternalStore(subscribe, logoChoice, () => START);
export function saveLogoChoice(change: Partial<LogoChoice>) {
  current = { ...logoChoice(), ...change };
  try { localStorage.setItem(LOGO_KEY, JSON.stringify(current)); } catch { /* It still works until the page is reloaded. */ }
  document.documentElement.toggleAttribute("data-logo-test", !!current.logo);
  listeners.forEach(listener => listener());
}

/** Whether the whole opening already played today, on this device. */
const DAY = "beseder.logo-opening.v1";
export function seenToday() {
  const today = new Date().toDateString();
  try { const seen = localStorage.getItem(DAY) === today; localStorage.setItem(DAY, today); return seen; } catch { return false; }
}

const PLAY = "beseder:logo-opening";
export const playOpening = () => window.dispatchEvent(new Event(PLAY));
export function onPlayOpening(play: () => void) { window.addEventListener(PLAY, play); return () => window.removeEventListener(PLAY, play); }
