// Theme contact sheet: photographs every theme so a person can check it by eye.
//
// For each theme, in light and dark mode, it records:
//   - every distinct picture the header shows while the page loads, on a throttled
//     "typical phone" connection (so a placeholder that flashes before the real art shows up),
//   - the settled header,
//   - the theme's tile in the theme picker.
// It also flags a few things a script can judge on its own (see `flags` below).
//
// Usage:
//   BESEDER_THEME_PREVIEW=1 npm run build && npm start      (in one terminal)
//   npm run themes:sheet                                     (in another)
//   open theme-sheet/index.html
// Options: --url http://127.0.0.1:3000   --only "Kiddush,Challah"   --out theme-sheet
//          --visit returning (default) | first
//   returning: the browser has opened the app before, so it remembers the theme (it paints it
//              before the app's code loads) but has to download the pictures again. Most visits.
//   first:     a browser that has never opened the app, so the default look shows until the code loads.
// The first run may need the browser: npx playwright install chromium
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const BASE = arg("url", "http://127.0.0.1:3000").replace(/\/$/, "");
const OUT = arg("out", "theme-sheet");
const ONLY = arg("only", "");
const VISIT = arg("visit", "returning");
if (!["returning", "first"].includes(VISIT)) throw new Error(`--visit must be "returning" or "first", not "${VISIT}"`);
const PAGE = `${BASE}/auth/theme-preview`;
const VIEWPORT = { width: 1280, height: 720 };
const STORAGE_KEY = "beseder.appearance.v1";
// A busy 4G phone: 150 ms round trips, ~6 Mbit/s down, and a CPU four times slower than a laptop.
const NETWORK = { offline: false, latency: 150, downloadThroughput: 6e6 / 8, uploadThroughput: 1.5e6 / 8 };
const CPU_SLOWDOWN = 4;
const LOAD_WINDOW_MS = 6000;
// Two frames count as different pictures when more than 2% of the header's pixels changed clearly.
// Small animations (twinkles, flames) stay under that, so they don't count as a new picture.
const CHANGED_PIXEL = 48;
const CHANGED_SHARE = 0.02;
const MAX_FRAMES = 6;

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

async function themeNames(browser) {
  const page = await browser.newPage();
  const res = await page.goto(PAGE, { waitUntil: "domcontentloaded" });
  if (!res || res.status() === 404) {
    throw new Error(`${PAGE} answered 404. Build with BESEDER_THEME_PREVIEW=1 (see the top of this file).`);
  }
  const json = await page.locator("#beseder-theme-list").textContent({ timeout: 15000 });
  await page.close();
  return JSON.parse(json);
}

// Loads the page fresh with the theme saved, recording every frame the browser paints.
async function recordLoad(browser, theme, mode) {
  const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  await ctx.addInitScript(([key, value, want]) => {
    localStorage.setItem(key, value);
    // Note the moment the page switches to the saved theme, so frames before it can be told apart.
    // This runs before <html> exists, so watch the whole document.
    const seen = () => { if (!window.__themeAt && document.documentElement?.dataset.theme === want) window.__themeAt = Date.now(); };
    new MutationObserver(seen).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-theme"] });
  }, [STORAGE_KEY, JSON.stringify({ theme, mode }), theme.toLowerCase()]);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  if (VISIT === "returning") {
    // Open the app once so the browser remembers the theme, then forget the downloaded files.
    await page.goto(PAGE, { waitUntil: "networkidle" });
    await cdp.send("Network.clearBrowserCache");
    await page.goto("about:blank"); // so the recording does not start on the old page
  }
  await cdp.send("Network.emulateNetworkConditions", NETWORK);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU_SLOWDOWN });
  const frames = [];
  let t0 = 0;
  cdp.on("Page.screencastFrame", ({ data, sessionId, metadata }) => {
    frames.push({ data, t: metadata.timestamp });
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 80, everyNthFrame: 1 });
  t0 = Date.now() / 1000;
  await page.goto(PAGE, { waitUntil: "commit" });
  await page.waitForTimeout(LOAD_WINDOW_MS);
  await cdp.send("Page.stopScreencast");
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  const nav = page.locator('nav[aria-label="Main navigation"]');
  const box = await nav.boundingBox();
  const settled = await nav.screenshot({ type: "jpeg", quality: 85 });
  const card = page.locator(".beseder-gallery-card", { has: page.locator(`[data-preview-theme="${theme.toLowerCase()}"]`) }).first();
  await card.scrollIntoViewIfNeeded();
  const tile = await card.locator(".beseder-gallery-frame").screenshot({ type: "jpeg", quality: 85 });
  const state = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    appearance: document.documentElement.dataset.appearance,
    themeAt: window.__themeAt ?? 0,
  }));
  await ctx.close();
  const themeMs = state.themeAt ? Math.round(state.themeAt - t0 * 1000) : null;
  // Frames can arrive slightly out of order, so sort them by the time they were painted.
  frames.sort((a, b) => a.t - b.t);
  return { frames: frames.map((f) => ({ ...f, ms: Math.max(0, Math.round((f.t - t0) * 1000)) })), box, settled, tile, state, themeMs };
}

// Crops each frame to the header and keeps only the ones that look clearly different.
async function distinctHeaders(tool, frames, box) {
  return tool.evaluate(async ({ frames, box, changedPixel, changedShare, maxFrames }) => {
    const load = (src) => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
    const w = Math.round(box.width), h = Math.round(box.height);
    const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const g = canvas.getContext("2d", { willReadFrequently: true });
    const kept = [];
    let last = null;
    for (const f of frames) {
      const img = await load("data:image/jpeg;base64," + f.data);
      g.clearRect(0, 0, w, h);
      g.drawImage(img, Math.round(box.x), Math.round(box.y), w, h, 0, 0, w, h);
      const px = g.getImageData(0, 0, w, h).data;
      // Skip "nothing painted yet" frames: a real header always has a logo and links, so it is never one flat colour.
      let lo = 255, hi = 0;
      for (let i = 0; i < px.length; i += 64) { const v = (px[i] + px[i + 1] + px[i + 2]) / 3; lo = Math.min(lo, v); hi = Math.max(hi, v); }
      if (hi - lo < 16) continue;
      if (last) {
        let changed = 0;
        for (let i = 0; i < px.length; i += 16) { // every 4th pixel is plenty
          if (Math.max(Math.abs(px[i] - last[i]), Math.abs(px[i + 1] - last[i + 1]), Math.abs(px[i + 2] - last[i + 2])) > changedPixel) changed++;
        }
        if (changed / (px.length / 16) <= changedShare) continue;
      }
      last = px;
      // A "plain band" placeholder: the empty middle of the header (between the links and the
      // mode button) is one colour along each row, apart from a few falling petals or snowflakes.
      // Top-to-bottom sky gradients still count as plain.
      let odd = 0, sampled = 0;
      for (let y = Math.round(h * 0.1); y < h * 0.9; y += 2) {
        const row = [];
        for (let x = Math.round(w * 0.45); x < w * 0.8; x += 2) { const i = (y * w + x) * 4; row.push((px[i] + px[i + 1] + px[i + 2]) / 3); }
        const mid = [...row].sort((p, q) => p - q)[row.length >> 1];
        for (const v of row) { sampled++; if (Math.abs(v - mid) > 16) odd++; }
      }
      const plain = odd / sampled < 0.03;
      kept.push({ ms: f.ms, plain, src: canvas.toDataURL("image/jpeg", 0.85) });
    }
    // Always show the first and last pictures; thin out the middle if a theme animates a lot.
    if (kept.length > maxFrames) return [...kept.slice(0, maxFrames - 1), kept[kept.length - 1]];
    return kept;
  }, { frames, box, changedPixel: CHANGED_PIXEL, changedShare: CHANGED_SHARE, maxFrames: MAX_FRAMES });
}

async function brightness(tool, jpeg) {
  return tool.evaluate(async (src) => {
    const img = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = src; });
    const c = Object.assign(document.createElement("canvas"), { width: 64, height: 16 });
    const g = c.getContext("2d"); g.drawImage(img, 0, 0, 64, 16);
    const d = g.getImageData(0, 0, 64, 16).data; let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    return Math.round(sum / (d.length / 4));
  }, "data:image/jpeg;base64," + jpeg.toString("base64"));
}

const browser = await chromium.launch();
const tool = await browser.newPage(); // a blank page used only for image maths
let names = await themeNames(browser);
if (ONLY) { const want = ONLY.split(",").map((s) => s.trim().toLowerCase()); names = names.filter((n) => want.includes(n.toLowerCase())); }
mkdirSync(join(OUT, "img"), { recursive: true });

const results = [];
for (const theme of names) {
  const row = { theme, modes: {} };
  for (const mode of ["light", "dark"]) {
    const rec = await recordLoad(browser, theme, mode);
    const headers = rec.box ? await distinctHeaders(tool, rec.frames, rec.box) : [];
    const base = `${slug(theme)}-${mode}`;
    const files = headers.map((hdr, i) => {
      const file = `img/${base}-load-${i}.jpg`;
      writeFileSync(join(OUT, file), Buffer.from(hdr.src.split(",")[1], "base64"));
      // A frame painted before the theme switched on shows the app's default look.
      return { file, ms: hdr.ms, plain: hdr.plain, beforeTheme: rec.themeMs !== null && hdr.ms < rec.themeMs };
    });
    writeFileSync(join(OUT, `img/${base}-settled.jpg`), rec.settled);
    writeFileSync(join(OUT, `img/${base}-tile.jpg`), rec.tile);
    row.modes[mode] = {
      files, settled: `img/${base}-settled.jpg`, tile: `img/${base}-tile.jpg`,
      state: rec.state, themeMs: rec.themeMs, light: await brightness(tool, rec.settled),
    };
    process.stdout.write(`${theme} / ${mode}: ${files.length} distinct header picture(s)\n`);
  }
  // Things a script can judge on its own. Everything else needs a person looking at the sheet.
  const flags = [];
  for (const mode of ["light", "dark"]) {
    const m = row.modes[mode];
    if (m.state.theme !== theme.toLowerCase()) flags.push(`${mode}: the page settled on theme "${m.state.theme}"`);
    if (m.state.appearance !== mode) flags.push(`${mode}: the page settled in ${m.state.appearance} mode`);
    // A plain band while the art downloads is fine; a second picture replacing the first is not.
    const pictures = m.files.filter((f) => !f.beforeTheme && !f.plain).length;
    if (pictures > 1) flags.push(`${mode}: after the theme appears, the header changes picture ${pictures - 1} more time(s)`);
  }
  if (row.modes.dark.light > row.modes.light.light) flags.push(`dark header is brighter than light header (${row.modes.dark.light} vs ${row.modes.light.light})`);
  row.flags = flags;
  results.push(row);
}
await browser.close();

const strip = (m) => m.files.map((f, i) => `<figure><img src="${f.file}" loading="lazy"><figcaption>${i + 1} of ${m.files.length} · shown at ${(f.ms / 1000).toFixed(1)}s${f.beforeTheme ? " · before the theme was applied (default look)" : f.plain ? " · plain band while the art downloads" : ""}${i === m.files.length - 1 ? " · settled" : ""}</figcaption></figure>`).join("");
const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Beseder theme contact sheet</title>
<meta name="claude:search" content="A contact sheet of every Beseder colour theme. For each theme, in light and dark mode, it shows each picture the app header displays while the page loads, then the theme picker tile, with automatic warnings where the header changes picture. Used to review theme designs by eye.">
<style>:root{color-scheme:light}
body{font:14px/1.45 system-ui,sans-serif;margin:24px;color:#222;background:#f4f4f2}h1{margin:0 0 4px}p.lead{margin:0 0 20px;color:#555;max-width:70ch}
section{background:#fff;border-radius:10px;padding:14px 16px;margin:0 0 16px;box-shadow:0 1px 2px #0001}h2{margin:0 0 6px;font-size:17px}
.flags{margin:0 0 8px;padding:6px 10px;border-radius:6px;background:#fff3cd;color:#664d03}.ok{color:#2b6a3c;margin:0 0 8px}
.mode{display:grid;grid-template-columns:44px minmax(0,1fr) 190px;gap:12px;align-items:start;margin:10px 0}.mode b{padding-top:4px}
.strip{display:flex;flex-direction:column;gap:6px}figure{margin:0}figure img{display:block;width:100%;border:1px solid #ddd;border-radius:4px}
figcaption{font-size:11px;color:#777}.tile img{width:180px;border-radius:6px;border:1px solid #ddd}
</style></head><body><h1>Theme contact sheet</h1>
<p class="lead">For each mode, the left column shows the header while the page loads on a slow phone connection: every clearly different picture, in order. The last one is what stays. Visit recorded: ${VISIT === "returning" ? "a returning visitor (theme remembered, pictures downloaded again)" : "a first visit (nothing remembered)"}. The right column is the theme's tile in the theme picker.
A good theme shows one picture (maybe after a plain band) and its tile matches it. ${results.length} themes, made ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC.</p>
${(() => { const waits = results.flatMap((r) => ["light", "dark"].map((mode) => r.modes[mode].themeMs)).filter((v) => v !== null); const early = results.filter((r) => ["light", "dark"].some((mode) => r.modes[mode].files.some((f) => f.beforeTheme))).length;
  return waits.length ? `<p class="flags"><b>Whole app:</b> the chosen theme switched on ${(Math.min(...waits) / 1000).toFixed(1)}–${(Math.max(...waits) / 1000).toFixed(1)}s after the page was requested. ${early} of ${results.length} themes showed the default look first.</p>` : ""; })()}
${results.map((r) => `<section id="${slug(r.theme)}"><h2>${esc(r.theme)}</h2>
${r.flags.length ? `<p class="flags">${r.flags.map(esc).join("<br>")}</p>` : `<p class="ok">No automatic flags. Check by eye.</p>`}
${["light", "dark"].map((mode) => { const m = r.modes[mode]; return `<div class="mode"><b>${mode}</b><div class="strip">${strip(m)}</div><div class="tile"><img src="${m.tile}" loading="lazy"><figcaption>picker tile</figcaption></div></div>`; }).join("")}
</section>`).join("\n")}
</body></html>`;
writeFileSync(join(OUT, "index.html"), html);
writeFileSync(join(OUT, "results.json"), JSON.stringify(results.map(({ theme, flags, modes }) => ({ theme, flags, modes })), null, 1));
console.log(`\nWrote ${join(OUT, "index.html")}: ${results.filter((r) => r.flags.length).length} of ${results.length} themes flagged.`);
