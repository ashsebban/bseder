// tick.svg and page.svg for every theme that has a counter.svg, made from the first of its ten little pictures. When two drawings take
// turns in it, as grapes and olives do, tick-2.svg and page-2.svg are the second one, and page-both.svg has both.
//
//   node scripts/themes/pictures.mjs
//
// tick.svg is the picture by itself, cut close so it is as big as it can be. page.svg is a tile that repeats behind the page: two of
// them, faint and a little turned, and close together, as on wrapping paper. Run it again after changing a counter.svg. A theme can also have its own: list it in DRAWN, or make it
// with drawings.py, which marks its files data-drawn.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const DRAWN = [
  "wheat-barley/tick", "wheat-barley/tick-2", // only the heads: a whole stalk is too thin to see that small
  ...["tick", "tick-2", "page", "page-2", "page-both"].map(name => `winter/${name}`),
];
/** The themes whose form says `pair: true`. */
const PAIRS = readdirSync("src/themes").filter(t => existsSync(`src/themes/${t}/theme.ts`) && /\bpair: true/.test(readFileSync(`src/themes/${t}/theme.ts`, "utf8")));
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), page = await browser.newPage();
/** Where the drawing is, in its own 32 by 54 box. */
const edges = svg => page.evaluate(async svg => {
  const scale = 10, image = new Image(), canvas = Object.assign(document.createElement("canvas"), { width: 32 * scale, height: 54 * scale }), pen = canvas.getContext("2d");
  image.src = "data:image/svg+xml," + encodeURIComponent(svg); await image.decode(); pen.drawImage(image, 0, 0, canvas.width, canvas.height);
  const { data } = pen.getImageData(0, 0, canvas.width, canvas.height); let [left, top, right, bottom] = [canvas.width, canvas.height, 0, 0];
  for (let i = 3; i < data.length; i += 4) if (data[i] > 60) { const at = (i - 3) / 4, x = at % canvas.width, y = Math.floor(at / canvas.width); left = Math.min(left, x); right = Math.max(right, x + 1); top = Math.min(top, y); bottom = Math.max(bottom, y + 1); }
  return [left, top, right, bottom].map(n => n / scale);
}, svg);

/** What each of the ten is made of. */
const drawings = svg => page.evaluate(svg => {
  document.body.innerHTML = svg;
  const root = document.body.firstElementChild, ten = Array.from({ length: 10 }, () => "");
  for (const part of root.children) if (part.tagName !== "defs") { const box = part.getBBox(), at = part.getCTM(), whole = root.getCTM().inverse().multiply(at), middle = whole.a * (box.x + box.width / 2) + whole.c * (box.y + box.height / 2) + whole.e; ten[Math.min(9, Math.max(0, Math.floor(middle / 32)))] += part.outerHTML; }
  return ten;
}, svg);

for (const theme of readdirSync("public/themes").filter(t => existsSync(`public/themes/${t}/counter.svg`))) {
  const svg = readFileSync(`public/themes/${theme}/counter.svg`, "utf8"), defs = (svg.match(/<defs>.*?<\/defs>/gs) ?? []).join("");
  const parts = await drawings(svg), pair = PAIRS.includes(theme);
  /** One of the ten, by its place. */
  const one = (n, x, y, width, height) => `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="${n * 32} 0 32 54">${parts[n]}</svg>`;
  const tick = async n => {
    const [left, top, right, bottom] = await edges(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="540" viewBox="${n * 32} 0 32 54">${defs}${parts[n]}</svg>`);
    const size = Math.max(right - left, bottom - top) + 0.6, box = [(left + right - size) / 2, (top + bottom - size) / 2, size, size].map(n => +n.toFixed(1)).join(" ");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${defs}${one(n, 0, 0, 32, 54)}</svg>\n`;
  };
  /** One of them in the tile, with its middle at (x, y), and as big as in every other theme: 26 across or high. */
  const set = async (n, x, turn) => {
    const [left, top, right, bottom] = await edges(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="540" viewBox="${n * 32} 0 32 54">${defs}${parts[n]}</svg>`);
    const k = 26 / Math.max(right - left, bottom - top), place = [x - (left + right) / 2 * k, x - (top + bottom) / 2 * k, 32 * k, 54 * k].map(v => +v.toFixed(2));
    return `<g transform="rotate(${turn} ${x} ${x})">${one(n, ...place)}</g>`;
  };
  const tile = async (a, b) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">${defs}<g opacity=".13">${await set(a, 15, -12)}${await set(b, 45, 12)}</g></svg>\n`;
  const files = { tick: await tick(0), page: await tile(0, 0), ...(pair && { "tick-2": await tick(1), "page-2": await tile(1, 1), "page-both": await tile(0, 1) }) };
  for (const [name, text] of Object.entries(files)) { const file = `public/themes/${theme}/${name}.svg`; if (!DRAWN.includes(`${theme}/${name}`) && !(existsSync(file) && readFileSync(file, "utf8").includes("data-drawn"))) writeFileSync(file, text); }
  console.log(theme, Object.keys(files).join(" "));
}
await browser.close();
