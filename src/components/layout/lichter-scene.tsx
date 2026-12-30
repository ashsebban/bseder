"use client";
import { useEffect, useRef, useState } from "react";

/*
 * Lichter (Shabbos Candles) header scene.
 *
 * The day and night panoramas are inlined (not used as background images) so
 * that CSS can animate pieces of them: the layers cross-fade, the sun sets
 * behind the rooftops while the moon rises, the candles light and flicker, and
 * the stars twinkle. The art files are left untouched; the pieces are found by
 * their ids and wrapped in marker groups here. If anything fails to load, the
 * static background from its theme.css stays in place.
 */
const sources = ["/themes/shabbos-candles/day.svg", "/themes/shabbos-candles/night.svg"] as const;
const SVG_NS = "http://www.w3.org/2000/svg";

// Pieces of the art, by id: the sun (glow + disk) and the moon (glow, disk, crescent shadow).
const SUN_IDS = ["circle127", "circle128"];
const MOON_IDS = ["circle133", "circle134", "circle135"];
const STAR_IDS = ["circle126", "circle127", "circle128", "circle129", "circle130", "circle131", "circle132"];
// The warm light the candles throw: around each candle (left, right), and on the room and table.
const CANDLE_GLOW_IDS = ["ellipse393", "ellipse394"];
const ROOM_GLOW_IDS = ["ellipse236", "ellipse237", "ellipse291"];
const GLOW_IDS = [...ROOM_GLOW_IDS, ...CANDLE_GLOW_IDS];

let sceneAssets: Promise<string[]> | undefined;
function loadScenes() {
  if (!sceneAssets) sceneAssets = Promise.all(sources.map(async url => {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Unable to load Lichter scene");
    return response.text();
  })).catch(error => { sceneAssets = undefined; throw error; });
  return sceneAssets;
}

/** Wrap the elements with these ids (siblings, in document order) in one marker group. */
function wrap(svg: Element, ids: string[], className: string) {
  const nodes = ids.map(id => svg.querySelector(`[id="${id}"]`)).filter((n): n is Element => !!n);
  if (!nodes.length) return;
  const group = svg.ownerDocument.createElementNS(SVG_NS, "g");
  group.setAttribute("class", className);
  nodes[0].before(group);
  for (const node of nodes) group.append(node);
}

/** Wrap each element in its own group that lights up with the given candle (0 = first). */
function wrapLit(svg: Element, ids: string[], candle: number) {
  for (const id of ids) {
    const node = svg.querySelector(`[id="${id}"]`);
    if (!node) continue;
    const group = svg.ownerDocument.createElementNS(SVG_NS, "g");
    group.setAttribute("class", "lichter-lit");
    group.setAttribute("style", `--lichter-candle: ${candle}`);
    node.before(group);
    group.append(node);
  }
}

/** Give each matching element its own class, staggering the animation. */
function mark(svg: Element, ids: string[], className: string) {
  ids.forEach((id, i) => {
    const node = svg.querySelector(`[id="${id}"]`);
    if (!node) return;
    node.classList.add(className);
    const style = (node as SVGElement).style;
    style.animationDelay = `${-(i * 0.9).toFixed(1)}s`;
    // Animations breathe around each piece's own brightness.
    style.setProperty("--lichter-base", node.getAttribute("opacity") ?? "1");
  });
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
  // Find the pieces by their original ids, then scope every id to this layer.
  if (layer === "day") {
    wrap(svg, SUN_IDS, "lichter-sun");
  } else {
    wrap(svg, MOON_IDS, "lichter-moon");
    mark(svg, STAR_IDS, "lichter-star");
    mark(svg, GLOW_IDS, "lichter-glow");
    // The glow around each candle appears with its own flame; the warmth on the
    // room and table builds between the first and the second candle.
    CANDLE_GLOW_IDS.forEach((id, candle) => wrapLit(svg, [id], candle));
    wrapLit(svg, ROOM_GLOW_IDS, 0.5);
    // Each candle has a halo and a flame, in order from left to right. Number
    // them per candle so they light one after the other, like someone lighting
    // them in turn.
    svg.querySelectorAll(".shabbos-flame, .shabbos-halo").forEach((flame, i) => {
      const ignite = svg.ownerDocument.createElementNS(SVG_NS, "g");
      ignite.setAttribute("class", "lichter-ignite");
      ignite.setAttribute("style", `--lichter-candle: ${Math.floor(i / 2)}`);
      flame.before(ignite);
      ignite.append(flame);
    });
  }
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
