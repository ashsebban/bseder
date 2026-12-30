// Paints the saved theme before the page is first drawn.
//
// The theme's colours are computed by JavaScript (appearance-editor.tsx), which only
// runs once the app's code has loaded: up to a few seconds on a slow phone. Until then
// every theme looked like Default Blue in light mode. So each time the theme is applied,
// rememberAppearancePaint() saves the finished result: the data-* attributes and the
// --color-* properties it set on <html>. The tiny script below, which app/layout.tsx puts
// in <head>, copies that result back while the browser is still reading the HTML.
// The full theme code then runs as before and corrects anything out of date.
//
// See node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md.

import { FINISH_ATTRIBUTES } from "../../../themes/define";

export const APPEARANCE_PAINT_KEY = "beseder.appearance.paint.v1";

// Only these attributes and custom properties are saved; never other inline styles on <html>
// (a dialog's scroll lock, for example), which must not come back on the next visit.
const ATTRIBUTES = ["data-theme", "data-appearance", "data-theme-art", "data-color-roles", "data-blend", ...FINISH_ATTRIBUTES.map(part => `data-${part}`)];

type Paint = {
  mode: string; // the saved preference: "light", "dark" or "system"
  dark: boolean; // the mode that was painted
  attrs: Record<string, string>;
  vars: Record<string, string>;
};

export function rememberAppearancePaint(mode: string, dark: boolean) {
  try {
    const root = document.documentElement;
    const attrs: Record<string, string> = {};
    for (const name of ATTRIBUTES) {
      const value = root.getAttribute(name);
      if (value !== null) attrs[name] = value;
    }
    const vars: Record<string, string> = {};
    for (let i = 0; i < root.style.length; i++) {
      const name = root.style[i];
      if (name.startsWith("--")) vars[name] = root.style.getPropertyValue(name);
    }
    const paint: Paint = { mode, dark, attrs, vars };
    localStorage.setItem(APPEARANCE_PAINT_KEY, JSON.stringify(paint));
  } catch {
    // Storage can be full or blocked; the page then loads as it did before.
  }
}

// Runs in <head> before anything is drawn, so it is plain old JavaScript with no imports.
// With "system" mode it skips if the device has switched between light and dark since.
export const appearancePaintScript = `(function(){try{
var s=JSON.parse(localStorage.getItem(${JSON.stringify(APPEARANCE_PAINT_KEY)})||"null");
if(!s||!s.attrs||!s.vars)return;
if(s.mode==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches!==s.dark)return;
var r=document.documentElement,k;
for(k in s.attrs)if(/^data-[a-z-]+$/.test(k))r.setAttribute(k,String(s.attrs[k]));
for(k in s.vars)if(k.slice(0,2)==="--")r.style.setProperty(k,String(s.vars[k]));
}catch(e){}})()`;
