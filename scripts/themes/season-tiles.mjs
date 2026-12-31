// The small pictures of the four seasons in the theme picker, public/themes/gallery/<season>-<day|night>.webp: the middle of the same picture
// the header shows, with more sky above it. Run it after changing a picture in public/themes/seasons.
//
//   node scripts/themes/season-tiles.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const css = readFileSync("app/seasons.css", "utf8"), WIDTH = 640, HEIGHT = 360, WIDE = 214;
const file = path => `data:image/svg+xml;base64,${Buffer.from(path).toString("base64")}`;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
for (const season of ["spring", "summer", "autumn", "winter"]) for (const time of ["day", "night"]) {
  const own = css.slice(css.indexOf(`:is(html[data-theme="${season}"],[data-preview-theme`)), sky = own.match(new RegExp(`--sky-${time}: ([^;]+);`))[1];
  const art = name => readFileSync(`public/themes/seasons/${season}-${name}.svg`, "utf8"), tall = WIDE * HEIGHT / WIDTH;
  const land = art(time === "day" ? "banner" : "night").replace(/width="\d+" height="72" viewBox="[^"]+"/, `width="${WIDTH}" height="${HEIGHT}" viewBox="${218 - WIDE / 2} ${72 - tall} ${WIDE} ${tall}"`);
  await page.setContent(`<body style="margin:0;height:${HEIGHT}px;background:url(${file(land)}),url(${file(art(time === "day" ? "sun" : "moon"))}) 50% 18px/104px no-repeat,${sky}">`);
  await page.waitForTimeout(200);
  const png = (await page.screenshot()).toString("base64");
  const webp = await page.evaluate(async png => { const image = new Image(); image.src = `data:image/png;base64,${png}`; await image.decode(); const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }); canvas.getContext("2d").drawImage(image, 0, 0); return canvas.toDataURL("image/webp", .86).split(",")[1]; }, png);
  writeFileSync(`public/themes/gallery/${season}-${time}.webp`, Buffer.from(webp, "base64"));
}
await browser.close();
