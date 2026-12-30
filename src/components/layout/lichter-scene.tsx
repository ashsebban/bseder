"use client";
import { useEffect, useRef, useState } from "react";

/*
 * Lichter (Shabbos Candles) header scene.
 *
 * The day and night panoramas are inlined (not used as background images) so
 * that CSS can animate pieces of them: the layers cross-fade, the sun sets
 * behind the rooftops while the moon rises, the candles light and flicker, and
 * the stars twinkle. scripts/themes/candles.py draws them, with a class on each
 * piece that moves. If anything fails to load, the static background from its
 * theme.css stays in place.
 */
const sources = ["/themes/shabbos-candles/day.svg", "/themes/shabbos-candles/night.svg"] as const;
let sceneAssets: Promise<string[]> | undefined;
function loadScenes() {
  if (!sceneAssets) sceneAssets = Promise.all(sources.map(async url => {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Unable to load Lichter scene");
    return response.text();
  })).catch(error => { sceneAssets = undefined; throw error; });
  return sceneAssets;
}

/** Make ids unique per layer, so the two inlined panoramas don't share gradients. */
function scopeIds(svg: Element, prefix: string) {
  const ids = new Map<string, string>();
  for (const node of svg.querySelectorAll("[id]")) {
    const next = `${prefix}-${node.id}`;
    ids.set(node.id, next);
    node.id = next;
  }
  const fix = (value: string) => value.replace(/url\(#([^)]+)\)/g, (m, id: string) => ids.has(id) ? `url(#${ids.get(id)})` : m);
  for (const node of svg.querySelectorAll("*")) {
    for (const attr of Array.from(node.attributes)) {
      if (attr.value.includes("url(#")) node.setAttribute(attr.name, fix(attr.value));
      else if ((attr.name === "href" || attr.name === "xlink:href") && attr.value.startsWith("#") && ids.has(attr.value.slice(1))) {
        node.setAttribute(attr.name, `#${ids.get(attr.value.slice(1))}`);
      }
    }
  }
}

function prepare(svg: Element, layer: "day" | "night") {
  scopeIds(svg, `lichter-${layer}`);
  svg.setAttribute("width", "100%");
  svg.setAttribute("height", "100%");
}

export function LichterScene() {
  const [active, setActive] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setActive(root.dataset.theme === "shabbos candles" && root.dataset.themeArt === "custom");
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme", "data-theme-art"] });
    sync();
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!active || !el) return;
    let cancelled = false;
    void loadScenes().then(assets => {
      if (cancelled) return;
      const layers = [el.querySelector(".lichter-day"), el.querySelector(".lichter-night")];
      const parser = new DOMParser();
      const svgs = assets.map(asset => parser.parseFromString(asset, "image/svg+xml").documentElement);
      if (layers.some(layer => !layer) || svgs.some(svg => svg.localName !== "svg")) return;
      prepare(svgs[0], "day");
      prepare(svgs[1], "night");
      svgs.forEach((svg, i) => layers[i]?.replaceChildren(document.importNode(svg, true)));
      el.dataset.inlineReady = "true";
      // Turn transitions on only after the first paint, so a page load doesn't animate.
      requestAnimationFrame(() => requestAnimationFrame(() => { if (!cancelled) el.dataset.ready = "true"; }));
    }).catch(() => { /* Keep the static background from its theme.css. */ });
    return () => { cancelled = true; };
  }, [active]);
  if (!active) return null;
  return <div ref={ref} className="beseder-lichter-scene" aria-hidden="true"><div className="lichter-day" /><div className="lichter-night" /></div>;
}
