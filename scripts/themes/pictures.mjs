// tick.svg and page.svg for every theme that has a counter.svg, made from the first of its ten little pictures.
//
//   node scripts/themes/pictures.mjs
//
// tick.svg is the picture by itself, cut close so it is as big as it can be. page.svg is a tile that repeats behind the page: two of
// them, faint and a little turned. Run it again after changing a counter.svg. A theme can also have its own: list it in DRAWN.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const DRAWN = []; // such as "fig/tick"
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), page = await browser.newPage();
/** Where the drawing is, in its own 32 by 54 box. */
const edges = svg => page.evaluate(async svg => {
  const scale = 10, image = new Image(), canvas = Object.assign(document.createElement("canvas"), { width: 32 * scale, height: 54 * scale }), pen = canvas.getContext("2d");
  image.src = "data:image/svg+xml," + encodeURIComponent(svg); await image.decode(); pen.drawImage(image, 0, 0, canvas.width, canvas.height);
  const { data } = pen.getImageData(0, 0, canvas.width, canvas.height); let [left, top, right, bottom] = [canvas.width, canvas.height, 0, 0];
  for (let i = 3; i < data.length; i += 4) if (data[i] > 60) { const at = (i - 3) / 4, x = at % canvas.width, y = Math.floor(at / canvas.width); left = Math.min(left, x); right = Math.max(right, x + 1); top = Math.min(top, y); bottom = Math.max(bottom, y + 1); }
  return [left, top, right, bottom].map(n => n / scale);
}, svg);

for (const theme of readdirSync("public/themes").filter(t => existsSync(`public/themes/${t}/counter.svg`))) {
  const svg = readFileSync(`public/themes/${theme}/counter.svg`, "utf8"), defs = (svg.match(/<defs>.*?<\/defs>/gs) ?? []).join("");
  const all = svg.slice(svg.indexOf(">") + 1, svg.lastIndexOf("</svg>")).replace(/<defs>.*?<\/defs>/gs, "").trim(), first = all.match(/^<use[^>]*\/>/)?.[0] ?? all;
  const one = (x, y, width, height) => `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="0 0 32 54">${first}</svg>`;
  const [left, top, right, bottom] = await edges(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="540" viewBox="0 0 32 54">${defs}${first}</svg>`);
  const size = Math.max(right - left, bottom - top) + 0.6, box = [(left + right - size) / 2, (top + bottom - size) / 2, size, size].map(n => +n.toFixed(1)).join(" ");
  const files = {
    tick: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${defs}${one(0, 0, 32, 54)}</svg>\n`,
    page: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">${defs}<g opacity=".13"><g transform="rotate(-10 24 26)">${one(13, 8, 22, 37)}</g><g transform="rotate(12 72 74)">${one(61, 56, 22, 37)}</g></g></svg>\n`,
  };
  for (const [name, text] of Object.entries(files)) if (!DRAWN.includes(`${theme}/${name}`)) writeFileSync(`public/themes/${theme}/${name}.svg`, text);
  console.log(theme, box);
}
await browser.close();
