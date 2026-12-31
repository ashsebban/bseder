"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore, type ComponentType } from "react";

// These scenes carry their artwork inside their JavaScript (40 KB to almost
// 1 MB each). Importing them normally would send all of them to every visitor
// and, for the ones that render their SVG straight away, put that SVG in the
// server HTML of every page. Instead each one is split into its own chunk and
// only fetched while its theme is the active one.
//
// Each scene still decides for itself when it is visible, exactly as before;
// this only controls whether its code is on the page at all.
const dye = (name: "techelet" | "argaman" | "tolaat-shani") => dynamic(() => import("@/themes/dye-scene").then((m) => function Dye() { return <m.DyeScene name={name} />; }));
const scenes: Record<string, ComponentType> = {
  "earth & heaven": dynamic(() => import("./creation-scene").then((m) => m.CreationScene)),
  "day & night": dynamic(() => import("./sun-moon-scene").then((m) => m.SunMoonScene)),
  galaxy: dynamic(() => import("./kochavim-scene").then((m) => m.KochavimScene)),
  "sunrise & sunset": dynamic(() => import("./sunrise-scene").then((m) => m.SunriseScene)),
  vineyard: dynamic(() => import("@/themes/vineyard/scene").then((m) => m.VineyardScene)),
  orchard: dynamic(() => import("@/themes/orchard/scene").then((m) => m.OrchardScene)),
  "wheat & barley": dynamic(() => import("@/themes/wheat-barley/scene").then((m) => m.HarvestScene)),
  fig: dynamic(() => import("@/themes/fig/scene").then((m) => m.FigScene)),
  avatiach: dynamic(() => import("./avatiach-scene").then((m) => m.AvatiachScene)),
  sababa: dynamic(() => import("./sababa-scene").then((m) => m.SababaScene)),
  techelet: dye("techelet"),
  argaman: dye("argaman"),
  "tola'at shani": dye("tolaat-shani"),
};

// The appearance settings write the theme onto <html> (data-theme, and
// data-theme-art="custom" when the theme has artwork), so watch those.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-theme-art"] });
  return () => observer.disconnect();
}

function activeArtTheme() {
  const root = document.documentElement;
  return root.dataset.themeArt === "custom" ? root.dataset.theme ?? null : null;
}

// On the server there is no theme yet, so nothing is rendered there.
const serverTheme = () => null;

export function HeavyThemeScene() {
  const theme = useSyncExternalStore(subscribe, activeArtTheme, serverTheme);
  const Scene = theme ? scenes[theme] : undefined;
  return Scene ? <Scene /> : null;
}
