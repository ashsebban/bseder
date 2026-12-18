#!/usr/bin/env python3
"""Generate the animated Kiddush header artwork.

Writes public/themes/kiddush-day.svg and public/themes/kiddush-night.svg.
src/components/layout/kiddush-scene.tsx inlines both and
app/kiddush-scene.css animates them.

The story:
  day   - Shabbos day Kiddush: late morning after shul. The cup is full on the
          set table, sun high over the vineyard, and last night's candles have
          burnt down to stubs on the sideboard.
  night - Friday night Kiddush: fresh tall candles are lit one after the other
          and glow in the mirror, candles shine in the neighbours' windows, and
          the silver and crystal catch the candlelight.
Both palettes use only the Kiddush theme's colours: blush, merlot, silver and
champagne gold by day; deep plum, rose, silver and gold at night.

The viewBox is 720x150, but the scene component widens it to the header's
shape, so the wall and table run far past both edges. On a phone, roughly
x 175-561 is clear of the logo and buttons, so the table lives there.
"""
from __future__ import annotations

import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "themes"
FAR_L, FAR_R = -1600, 2320
TABLE_Y = 116
TOP_Y, EDGE_Y = 103, 122
WIN_L, WIN_R, WIN_TOP, WIN_SILL = 194, 286, 12, 100
SB_L, SB_R, SB_TOP = 436, 556, 78  # sideboard
DEC_X, CUP_X = 332, 384

PALETTES = {
    # Kiddush light theme: canvas #F6EEF3, surface #FFF8FB, merlot #7C2F57,
    # silver #C9CFDA, ink #45243F, champagne gold #DDBD81.
    "day": dict(
        wall_top="#F6EEF3", wall_bot="#EEDCE6", stripe="#EAD5E0", stripe_gold="#DDBD81",
        wains="#EAD7E1", wains_line="#D5B8C7", rail="#7C2F57",
        frame="#45243F", frame_hi="#7C2F57", sill="#EAD7E1",
        sky_top="#BFCCDD", sky_mid="#D6DEE9", sky_bot="#EEE8EE",
        hills="#B9BFD0", hills2="#A6ACBF", rows="#8E95AA", house="#F4ECEC", house_shade="#D8CCD3", house_win="#8A8FA3",
        leaf="#7C8F6A", leaf_dark="#5F7352", grape="#7C2F57", grape_hi="#A8577F",
        sun="#F3DCA4", sun_glow="#FFF6DC", moon="#FFF8FB", star="#DDBD81",
        drape="#7C2F57", drape_dark="#5A1E3D", drape_hi="#A04C77",
        cloth="#FFF8FB", cloth_shade="#EEDCE6", cloth_line="#C9A9BA", runner="#7C2F57", runner_dark="#5A1E3D", trim="#DDBD81",
        silver_hi="#F7F8FB", silver="#C9CFDA", silver_dark="#7E8498", line="#45243F",
        wood="#5E2443", wood_hi="#7C2F57", wood_dark="#45243F",
        wine="#7C2F57", wine_hi="#B24E80", glass="#FFFFFF",
        candle="#FFF8FB", board="#B08A5A", cover="#7C2F57",
        rose="#7C2F57", rose_dark="#5A1E3D", rose_hi="#C46B95", vase_water="#D6DEE9",
        mirror_top="#FFF8FB", mirror_bot="#D6DEE9",
        clock_face="#FFF8FB", shadow="#45243F", warm="#FFE9B8",
    ),
    # Kiddush dark theme: canvas #1E1223, surface #322036, rose #D08AAF,
    # silver #D4D9E6, ink #F8EBF1, champagne gold #E4C483.
    "night": dict(
        wall_top="#1E1223", wall_bot="#281A2E", stripe="#2C1C31", stripe_gold="#5E4A36",
        wains="#231527", wains_line="#3A2840", rail="#5E2E4C",
        frame="#120A15", frame_hi="#5E2E4C", sill="#322036",
        sky_top="#0E0914", sky_mid="#1C1224", sky_bot="#3A2238",
        hills="#1E1426", hills2="#18101F", rows="#2C1E34", house="#2E2034", house_shade="#22172A", house_win="#140D18",
        leaf="#26332A", leaf_dark="#1A241D", grape="#6A2A4E", grape_hi="#D08AAF",
        sun="#F3DCA4", sun_glow="#FFF6DC", moon="#F8EBF1", star="#E4C483",
        drape="#6A2A4E", drape_dark="#3E1530", drape_hi="#A0527A",
        cloth="#322036", cloth_shade="#261829", cloth_line="#4E3854", runner="#6A2A4E", runner_dark="#4A1A36", trim="#E4C483",
        silver_hi="#F4F2F8", silver="#D4D9E6", silver_dark="#6E6A80", line="#120A15",
        wood="#3E1A32", wood_hi="#5E2E4C", wood_dark="#26101F",
        wine="#8E2E5C", wine_hi="#D08AAF", glass="#E6DDEA",
        candle="#FFF3E6", board="#6E4E3A", cover="#6A2A4E",
        rose="#D08AAF", rose_dark="#8E3E68", rose_hi="#E8B2C9", vase_water="#4A3A54",
        mirror_top="#3A2840", mirror_bot="#241A2C",
        clock_face="#E8DEE8", shadow="#08040A", warm="#F58B63",
    ),
}


def fmt(v: float) -> str:
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return s if s not in ("-0", "") else "0"


class Svg:
    def __init__(self, prefix: str):
        self.p = prefix
        self.defs: list[str] = []
        self.body: list[str] = []

    def id(self, name: str) -> str:
        return f"{self.p}-{name}"

    def ref(self, name: str) -> str:
        return f"url(#{self.id(name)})"

    def _stops(self, stops):
        out = []
        for st in stops:
            o, col, a = (tuple(st) + (None,))[:3]
            op = f' stop-opacity="{fmt(a)}"' if a is not None else ""
            out.append(f'<stop offset="{fmt(o)}" stop-color="{col}"{op}/>')
        return "".join(out)

    def _new(self, name) -> bool:
        if not hasattr(self, "_ids"):
            self._ids = set()
        if name in self._ids:
            return False
        self._ids.add(name)
        return True

    def lin(self, name, stops, x1=0, y1=0, x2=0, y2=1):
        if not self._new(name):
            return
        self.defs.append(f'<linearGradient id="{self.id(name)}" x1="{fmt(x1)}" y1="{fmt(y1)}" x2="{fmt(x2)}" y2="{fmt(y2)}">{self._stops(stops)}</linearGradient>')

    def rad(self, name, stops, cx=.5, cy=.5, r=.5):
        if not self._new(name):
            return
        self.defs.append(f'<radialGradient id="{self.id(name)}" cx="{fmt(cx)}" cy="{fmt(cy)}" r="{fmt(r)}">{self._stops(stops)}</radialGradient>')

    def add(self, s: str):
        self.body.append(s)

    def render(self, view="0 0 720 150") -> str:
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" preserveAspectRatio="xMidYMid slice">'
                f'<defs>{"".join(self.defs)}</defs>{"".join(self.body)}</svg>\n')



def star_path(x, y, rr):
    pts = []
    for k in range(8):
        a = math.pi / 4 * k - math.pi / 2
        rad = rr if k % 2 == 0 else rr * .32
        pts.append(f"{fmt(x + rad * math.cos(a))} {fmt(y + rad * math.sin(a))}")
    return f'M{"L".join(pts)}Z'


def shadow(s: Svg, c, cx, cy, rx, ry, op):
    s.add(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{c["shadow"]}" opacity="{op}"/>')


# ── room ────────────────────────────────────────────────────────────────────

def wall(s: Svg, c):
    s.lin("wall", [(0, c["wall_top"]), (1, c["wall_bot"])])
    s.add(f'<rect x="{FAR_L}" y="0" width="{FAR_R - FAR_L}" height="150" fill="{s.ref("wall")}"/>')
    # Regency stripes: a broad blush stripe edged with a hairline of gold.
    pat = s.id("stripes")
    s.defs.append(
        f'<pattern id="{pat}" x="0" y="0" width="22" height="10" patternUnits="userSpaceOnUse">'
        f'<rect x="0" y="0" width="9" height="10" fill="{c["stripe"]}"/>'
        f'<rect x="10.4" y="0" width=".7" height="10" fill="{c["stripe_gold"]}" opacity=".6"/></pattern>')
    rail = 74
    s.add(f'<rect x="{FAR_L}" y="0" width="{FAR_R - FAR_L}" height="{rail}" fill="url(#{pat})" opacity=".7"/>')
    s.add(f'<rect x="{FAR_L}" y="{rail}" width="{FAR_R - FAR_L}" height="{TOP_Y - rail}" fill="{c["wains"]}"/>')
    pp = s.id("panel")
    s.defs.append(
        f'<pattern id="{pp}" x="0" y="{rail + 4}" width="34" height="{TOP_Y - rail}" patternUnits="userSpaceOnUse">'
        f'<rect x="4" y="2" width="26" height="40" rx="1.5" fill="none" stroke="{c["wains_line"]}" stroke-width="1.2"/></pattern>')
    s.add(f'<rect x="{FAR_L}" y="{rail + 4}" width="{FAR_R - FAR_L}" height="{TOP_Y - rail - 4}" fill="url(#{pp})"/>')
    s.add(f'<rect x="{FAR_L}" y="{rail}" width="{FAR_R - FAR_L}" height="3.4" fill="{c["rail"]}"/>')
    s.add(f'<rect x="{FAR_L}" y="{rail}" width="{FAR_R - FAR_L}" height=".9" fill="#FFFFFF" opacity=".22"/>')
    s.lin("ceil", [(0, c["shadow"], .22), (1, c["shadow"], 0)])
    s.add(f'<rect x="{FAR_L}" y="0" width="{FAR_R - FAR_L}" height="16" fill="{s.ref("ceil")}"/>')
    s.lin("ao", [(0, c["shadow"], 0), (1, c["shadow"], .22)])
    s.add(f'<rect x="{FAR_L}" y="{TOP_Y - 10}" width="{FAR_R - FAR_L}" height="10" fill="{s.ref("ao")}"/>')


def window(s: Svg, c, night: bool):
    """An arched window over the vineyard hills, framed by a grapevine."""
    l, r, top, sill = WIN_L, WIN_R, WIN_TOP, WIN_SILL
    w, mid = r - l, (WIN_L + WIN_R) / 2
    spring = top + 20
    glass = f"M{l} {sill}V{spring}A{w / 2} 20 0 0 1 {r} {spring}V{sill}Z"
    clip = s.id("glass")
    s.defs.append(f'<clipPath id="{clip}"><path d="{glass}"/></clipPath>')
    s.lin("sky", [(0, c["sky_top"]), (.55, c["sky_mid"]), (1, c["sky_bot"])])
    s.add(f'<g clip-path="url(#{clip})">')
    s.add(f'<rect x="{l}" y="{top}" width="{w}" height="{sill - top}" fill="{s.ref("sky")}"/>')
    s.rad("sunglow", [(0, c["sun_glow"], .9), (1, c["sun_glow"], 0)])
    s.add(f'<g class="kd-celestial" data-kd-body="sun"><circle cx="262" cy="30" r="22" fill="{s.ref("sunglow")}"/>'
          f'<circle cx="262" cy="30" r="9" fill="{c["sun"]}"/></g>')
    cres = s.id("crescent")
    s.defs.append(f'<mask id="{cres}"><rect x="200" y="10" width="60" height="50" fill="#fff"/><circle cx="226" cy="31" r="7" fill="#000"/></mask>')
    s.add(f'<g class="kd-celestial" data-kd-body="moon"><circle cx="222" cy="34" r="13" fill="{c["moon"]}" opacity=".14"/>'
          f'<circle cx="222" cy="34" r="8" fill="{c["moon"]}" mask="url(#{cres})"/></g>')
    if night:
        for i, (x, y, rr) in enumerate([(244, 26, 2.2), (270, 40, 1.8), (206, 52, 1.6), (262, 22, 1.4)]):
            s.add(f'<path class="kd-twinkle" style="--kd-tw:{i}" d="{star_path(x, y, rr)}" fill="{c["star"]}"/>')
    # Vineyard hills: rows of vines on the slopes, a village below.
    s.add(f'<path d="M{l} 70C212 62 232 66 246 60S272 58 {r} 64V{sill}H{l}Z" fill="{c["hills"]}"/>')
    for k in range(5):
        y = 68 + k * 3.2
        s.add(f'<path d="M{l + k * 3} {y + 2}Q{mid} {y - 4 + k} {r} {y + 1}" stroke="{c["rows"]}" stroke-width=".9" stroke-dasharray="1.6 1.4" fill="none" opacity=".8"/>')
    s.add(f'<path d="M{l} 84C214 78 236 82 254 78S276 80 {r} 79V{sill}H{l}Z" fill="{c["hills2"]}"/>')
    houses = [(196, 88, 16), (214, 84, 14), (231, 89, 15), (249, 85, 16), (268, 88, 18)]
    for i, (x, y, hw) in enumerate(houses):
        s.add(f'<rect x="{x}" y="{y}" width="{hw}" height="{sill - y}" fill="{c["house"]}"/>'
              f'<rect x="{x + hw - 2.6}" y="{y}" width="2.6" height="{sill - y}" fill="{c["house_shade"]}"/>'
              f'<path d="M{x - 1} {y}L{x + hw / 2} {y - 5}L{x + hw + 1} {y}Z" fill="{c["house_shade"]}"/>')
        wx = x + hw / 2 - 3
        s.add(f'<rect x="{wx}" y="{y + 3}" width="6" height="5" rx=".6" fill="{c["house_win"]}"/>')
        if night:
            # Shabbos candles in the neighbours' windows.
            s.add(f'<g class="kd-neigh" style="--kd-neigh:{i}"><rect x="{wx}" y="{y + 3}" width="6" height="5" rx=".6" fill="#F6C56E" opacity=".55"/>'
                  f'<circle cx="{wx + 2}" cy="{y + 5}" r=".9" fill="#FFF1C4"/><circle cx="{wx + 4}" cy="{y + 5}" r=".9" fill="#FFF1C4"/></g>')
    s.add(f'<ellipse cx="240" cy="82" rx="3" ry="12" fill="{c["leaf_dark"]}"/>')
    s.add('</g>')
    s.add(f'<path d="{glass}" fill="none" stroke="{c["frame"]}" stroke-width="4.5"/>')
    s.add(f'<path d="M{mid} {top}V{sill}M{l} 62H{r}" stroke="{c["frame"]}" stroke-width="2.4"/>')
    s.add(f'<rect x="{l - 6}" y="{sill - 1}" width="{w + 12}" height="4" rx="1.2" fill="{c["sill"]}" stroke="{c["frame"]}" stroke-width=".9"/>')
    # Velvet drapes, tied back with gold.
    s.lin("drape", [(0, c["drape_dark"]), (.45, c["drape_hi"]), (1, c["drape_dark"])], x2=1, y2=0)
    for x0, side in ((l - 4, -1), (r + 4, 1)):
        x1 = x0 + side * 16
        d = f"M{x0} 2H{x1}V{TOP_Y}H{x0 + side * 4}C{x0 + side * 1} 80 {x0 - side * 3} 66 {x0 - side * 2} 58C{x0 + side * 2} 40 {x0} 20 {x0} 2Z"
        s.add(f'<g class="kd-drape"><path d="{d}" fill="{s.ref("drape")}" stroke="{c["frame"]}" stroke-width=".8"/>'
              f'<path d="M{x0 + side * 8} 4V{TOP_Y}" stroke="{c["drape_dark"]}" stroke-width="1.2" opacity=".7"/>'
              f'<path d="M{x0 - side * 3} 58q{side * 6} 3 {side * 12} 0" stroke="{c["trim"]}" stroke-width="2.2" stroke-linecap="round" fill="none"/></g>')
    s.add(f'<rect x="{l - 26}" y="1" width="{w + 52}" height="3" rx="1.5" fill="{c["trim"]}" stroke="{c["frame"]}" stroke-width=".5"/>')
    grapevine(s, c, night)


def grapevine(s: Svg, c, night: bool):
    """A grapevine growing over the top of the window, with two hanging clusters."""
    ln = c["line"]
    s.add(f'<path d="M{WIN_L - 10} 24C210 8 238 4 252 8S278 12 {WIN_R + 6} 20" stroke="{c["wood"]}" stroke-width="1.6" fill="none"/>')
    leaves = [(200, 16, -30), (214, 9, 10), (230, 6, -10), (247, 7, 20), (262, 10, -15), (278, 15, 25)]
    for i, (x, y, rot) in enumerate(leaves):
        s.add(f'<g class="kd-leaf" style="--kd-leaf:{i}"><path transform="rotate({rot} {x} {y})" '
              f'd="M{x} {y + 5}c-6 -1 -8 -6 -5 -9c1 2 3 2 3 0c1 -3 3 -3 4 0c1 -3 3 -3 4 0c0 2 2 2 3 0c3 3 1 8 -5 9z" '
              f'fill="{c["leaf"] if i % 2 else c["leaf_dark"]}" stroke="{ln}" stroke-width=".4"/></g>')
    for gx, gy in ((222, 12), (270, 14)):
        s.add(f'<path d="M{gx} {gy - 3}v3" stroke="{c["wood"]}" stroke-width=".8"/>')
        rows = [3, 3, 2, 2, 1]
        for ri, n in enumerate(rows):
            for k in range(n):
                cx = gx - (n - 1) * 1.6 + k * 3.2
                cy = gy + 1.5 + ri * 2.6
                s.add(f'<circle cx="{fmt(cx)}" cy="{fmt(cy)}" r="1.7" fill="{c["grape"]}" stroke="{ln}" stroke-width=".3"/>'
                      f'<circle cx="{fmt(cx - .5)}" cy="{fmt(cy - .6)}" r=".5" fill="{c["grape_hi"]}"/>')


def chandelier(s: Svg, c, night: bool):
    """A small crystal chandelier hanging over the table; on its Shabbos timer at night."""
    x = 338
    ln = c["line"]
    s.add(f'<path d="M{x} 0V9" stroke="{c["silver_dark"]}" stroke-width=".9"/>')
    s.add(f'<path d="M{x - 18} 14Q{x} 22 {x + 18} 14" stroke="{c["silver_dark"]}" stroke-width="1.2" fill="none"/>')
    s.add(f'<path d="M{x - 10} 12Q{x} 18 {x + 10} 12" stroke="{c["silver_dark"]}" stroke-width="1" fill="none"/>')
    s.add(f'<ellipse cx="{x}" cy="11" rx="3.2" ry="2.4" fill="{c["silver"]}" stroke="{ln}" stroke-width=".5"/>')
    for k, dx in enumerate((-18, -9, 0, 9, 18)):
        y = 14 if abs(dx) == 18 else 16
        s.add(f'<rect x="{x + dx - 1.4}" y="{y - 5}" width="2.8" height="5" rx=".6" fill="{c["candle"]}" stroke="{ln}" stroke-width=".4"/>')
        bulb_col = "#FFE3A8" if night else "#F4EEF2"
        s.add(f'<ellipse class="{"kd-bulb" if night else ""}" cx="{x + dx}" cy="{y - 6.4}" rx="1.3" ry="1.8" fill="{bulb_col}" stroke="{ln}" stroke-width=".3"/>')
        s.add(f'<path d="M{x + dx} {y + .6}v3.4" stroke="{c["silver_hi"]}" stroke-width=".5"/>'
              f'<path class="kd-crystal" style="--kd-cr:{k}" d="M{x + dx} {y + 3.6}l1 1.8-1 1.8-1-1.8z" fill="{c["glass"]}" stroke="{c["silver_dark"]}" stroke-width=".3"/>')
    if night:
        s.rad("chand", [(0, "#FFD9A0", .35), (1, "#FFD9A0", 0)])
        s.add(f'<ellipse class="kd-glow" cx="{x}" cy="14" rx="34" ry="16" fill="{s.ref("chand")}"/>')


def sideboard(s: Svg, c, night: bool):
    """The sideboard with the Shabbos candlesticks in front of a gilded mirror."""
    ln = c["line"]
    l, r, top = SB_L, SB_R, SB_TOP
    mx, my = 482, 38
    # Mirror: catches the candlelight at night.
    s.add(f'<ellipse cx="{mx}" cy="{my}" rx="29" ry="25" fill="{c["trim"]}" stroke="{ln}" stroke-width=".9"/>')
    s.lin("mirror", [(0, c["mirror_top"]), (1, c["mirror_bot"])], x2=.4, y2=1)
    s.add(f'<ellipse cx="{mx}" cy="{my}" rx="25.5" ry="21.5" fill="{s.ref("mirror")}" stroke="{ln}" stroke-width=".6"/>')
    s.add(f'<path d="M{mx - 16} {my - 8}l10 -9M{mx - 14} {my}l16 -15" stroke="#FFFFFF" stroke-width="1.4" opacity=".45" stroke-linecap="round"/>')
    s.add(f'<path d="M{mx - 6} {my - 25}q6 -6 12 0" stroke="{c["trim"]}" stroke-width="2" fill="none"/><circle cx="{mx}" cy="{my - 28}" r="2" fill="{c["trim"]}" stroke="{ln}" stroke-width=".5"/>')
    if night:
        s.rad("mirrorlit", [(0, "#FFC98A", .75), (.5, "#F5A070", .3), (1, "#F5A070", 0)])
        s.add(f'<ellipse class="kd-lit" cx="{mx}" cy="{my + 4}" rx="24" ry="19" fill="{s.ref("mirrorlit")}"/>')
        for i, fx in enumerate((470, 494)):
            s.add(f'<circle class="kd-lit kd-reflect" style="--kd-candle:{i}" cx="{fx + 2}" cy="{my + 1}" r="1.8" fill="#FFE6A8" opacity=".85"/>')
    # Cabinet body.
    s.lin("wood", [(0, c["wood_hi"]), (1, c["wood_dark"])])
    s.add(f'<rect x="{l}" y="{top}" width="{r - l}" height="{TOP_Y - top + 2}" fill="{s.ref("wood")}" stroke="{ln}" stroke-width=".9"/>')
    s.add(f'<rect x="{l - 4}" y="{top - 3}" width="{r - l + 8}" height="4" rx="1" fill="{c["wood_hi"]}" stroke="{ln}" stroke-width=".8"/>')
    for dx in (0, (r - l) / 2):
        s.add(f'<rect x="{l + 5 + dx}" y="{top + 5}" width="{(r - l) / 2 - 10}" height="9" rx="1" fill="none" stroke="{c["wood_dark"]}" stroke-width="1"/>'
              f'<circle cx="{l + (r - l) / 4 + dx}" cy="{top + 9.5}" r="1.3" fill="{c["trim"]}" stroke="{ln}" stroke-width=".4"/>')
    # Candlesticks: silver, with tall white candles.
    for i, x in enumerate((470, 494)):
        b = top - 3
        s.add(f'<ellipse cx="{x}" cy="{b}" rx="5" ry="1.4" fill="{c["silver_dark"]}" stroke="{ln}" stroke-width=".6"/>')
        s.add(f'<path d="M{x - 4} {b - .6}Q{x} {b - 5} {x + 4} {b - .6}Z" fill="{c["silver"]}" stroke="{ln}" stroke-width=".6"/>')
        s.add(f'<path d="M{x - 1.3} {b - 4}V{b - 16}h2.6V{b - 4}Z" fill="{c["silver"]}" stroke="{ln}" stroke-width=".5"/>')
        s.add(f'<circle cx="{x}" cy="{b - 10}" r="1.8" fill="{c["silver_hi"]}" stroke="{ln}" stroke-width=".5"/>')
        s.add(f'<path d="M{x - 3.4} {b - 16}h6.8l-1 -2h-4.8z" fill="{c["silver"]}" stroke="{ln}" stroke-width=".5"/>')
        # Last night's candles, burnt down to stubs with a drip of wax.
        stub = (f'<rect x="{x - 1.8}" y="{b - 21}" width="3.6" height="3.4" rx=".5" fill="{c["candle"]}" stroke="{ln}" stroke-width=".5"/>'
                f'<path d="M{x - 1.8} {b - 20}q-.8 1.6 -.2 2.6M{x + 1.2} {b - 21}q.9 1 .5 2.2" stroke="{c["candle"]}" stroke-width="1" stroke-linecap="round" fill="none"/>'
                f'<path d="M{x} {b - 21}v-1.2" stroke="#2A1B22" stroke-width=".7"/>')
        if night:
            s.add(f'<g class="kd-stub" style="--kd-candle:{i}">{stub}</g>')
            s.add(f'<g class="kd-tall" style="--kd-candle:{i}"><rect x="{x - 1.8}" y="{b - 31}" width="3.6" height="13" rx=".6" fill="{c["candle"]}" stroke="{ln}" stroke-width=".5"/>'
                  f'<path d="M{x} {b - 31}v-2" stroke="#2A1B22" stroke-width=".7"/></g>')
        else:
            s.add(stub)
        if night:
            fy = b - 33
            s.add(f'<g class="kd-flame" style="--kd-candle:{i}"><g class="kd-flicker" style="--kd-candle:{i}">'
                  f'<path d="M{x} {fy + 1}C{x - 3.2} {fy - 1} {x - 2.4} {fy - 6} {x} {fy - 10}C{x + 2.4} {fy - 6} {x + 3.2} {fy - 1} {x} {fy + 1}Z" fill="#F58B63"/>'
                  f'<path d="M{x} {fy}C{x - 1.6} {fy - 1} {x - 1.2} {fy - 4} {x} {fy - 6.4}C{x + 1.2} {fy - 4} {x + 1.6} {fy - 1} {x} {fy}Z" fill="#FFF1C4"/></g></g>')
    if night:
        s.rad("candleglow", [(0, "#FFC98A", .55), (.45, "#F58B63", .18), (1, "#F58B63", 0)])
        s.add(f'<ellipse class="kd-lit" cx="482" cy="46" rx="90" ry="60" fill="{s.ref("candleglow")}" style="mix-blend-mode:screen"/>')


def clock(s: Svg, c, night: bool):
    """Shabbos day, a little after noon; at night the hands move on to Friday evening."""
    x, y, rr = 604, 20, 12
    ln = c["line"]
    s.add(f'<circle cx="{x + .8}" cy="{y + 1.4}" r="{rr + 2}" fill="{c["shadow"]}" opacity=".25"/>')
    s.add(f'<circle cx="{x}" cy="{y}" r="{rr + 2}" fill="{c["trim"]}" stroke="{ln}" stroke-width=".8"/>')
    s.add(f'<circle cx="{x}" cy="{y}" r="{rr}" fill="{c["clock_face"]}" stroke="{ln}" stroke-width=".6"/>')
    for k in range(12):
        a = math.pi / 6 * k
        r0 = rr - (3 if k % 3 == 0 else 1.8)
        s.add(f'<path d="M{fmt(x + r0 * math.sin(a))} {fmt(y - r0 * math.cos(a))}L{fmt(x + (rr - .8) * math.sin(a))} {fmt(y - (rr - .8) * math.cos(a))}" stroke="{ln}" stroke-width="{1.1 if k % 3 == 0 else .6}"/>')
    for cls, length, width, day_angle in (("kd-hour", 6, 1.6, 8), ("kd-min", 9, 1, 90)):
        rot = "" if night else f' transform="rotate({day_angle} {x} {y})"'
        s.add(f'<g class="{cls}"{rot}><circle cx="{x}" cy="{y}" r="{rr}" fill="none"/>'
              f'<path d="M{x} {y + 1.6}V{y - length}" stroke="{ln}" stroke-width="{width}" stroke-linecap="round"/></g>')
    s.add(f'<circle cx="{x}" cy="{y}" r="1.2" fill="{c["trim"]}" stroke="{ln}" stroke-width=".4"/>')


def painting(s: Svg, c, night: bool):
    """A framed painting of Jerusalem, high on the left wall."""
    x, y, w, h = 78, 8, 64, 30
    ln = c["line"]
    s.add(f'<rect x="{x - 1}" y="{y + 1.5}" width="{w + 2}" height="{h + 2}" fill="{c["shadow"]}" opacity=".25"/>')
    s.add(f'<rect x="{x - 3}" y="{y - 3}" width="{w + 6}" height="{h + 6}" rx="1" fill="{c["trim"]}" stroke="{ln}" stroke-width=".8"/>')
    s.lin("paint", [(0, c["sky_top"]), (1, c["sky_bot"])])
    s.add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{s.ref("paint")}" stroke="{ln}" stroke-width=".6"/>')
    s.add(f'<path d="M{x} {y + 22}C{x + 16} {y + 16} {x + 34} {y + 20} {x + 46} {y + 17}S{x + 58} {y + 19} {x + w} {y + 18}V{y + h}H{x}Z" fill="{c["hills"]}"/>')
    for k, bx in enumerate((x + 12, x + 20, x + 30, x + 44)):
        s.add(f'<rect x="{bx}" y="{y + 17 - k % 2 * 3}" width="7" height="{10 + k % 2 * 3}" fill="{c["house"]}"/>')
    s.add(f'<path d="M{x + 30} {y + 14}a3.5 3.5 0 0 1 7 0z" fill="{c["trim"]}"/>')


def warm_window_light(s: Svg, c, night: bool):
    col = "#C9A9E0" if night else c["warm"]
    s.rad("winlight", [(0, col, .25 if night else .5), (.5, col, .1 if night else .2), (1, col, 0)])
    s.add(f'<ellipse cx="{(WIN_L + WIN_R) / 2 + (0 if night else 20)}" cy="56" rx="150" ry="85" fill="{s.ref("winlight")}"{" style=\"mix-blend-mode:screen\"" if night else ""}/>')


def table(s: Svg, c):
    s.lin("top", [(0, c["cloth_shade"]), (.3, c["cloth"]), (1, c["cloth"])])
    s.add(f'<rect x="{FAR_L}" y="{TOP_Y}" width="{FAR_R - FAR_L}" height="{EDGE_Y - TOP_Y}" fill="{s.ref("top")}"/>')
    s.add(f'<rect x="{FAR_L}" y="{TOP_Y}" width="{FAR_R - FAR_L}" height="1.2" fill="{c["line"]}" opacity=".35"/>')
    s.lin("fall", [(0, c["cloth_shade"]), (1, c["cloth_line"])])
    s.add(f'<rect x="{FAR_L}" y="{EDGE_Y}" width="{FAR_R - FAR_L}" height="{150 - EDGE_Y}" fill="{s.ref("fall")}"/>')
    s.add(f'<rect x="{FAR_L}" y="{EDGE_Y}" width="{FAR_R - FAR_L}" height="1" fill="{c["line"]}" opacity=".3"/>')
    # Lace scallops along the hem of the cloth.
    pat = s.id("lace")
    s.defs.append(
        f'<pattern id="{pat}" x="0" y="{EDGE_Y + 15}" width="10" height="6" patternUnits="userSpaceOnUse">'
        f'<path d="M0 0q5 6 10 0" fill="none" stroke="{c["cloth_line"]}" stroke-width=".8"/><circle cx="5" cy="2.4" r=".8" fill="{c["cloth_line"]}"/></pattern>')
    s.add(f'<rect x="{FAR_L}" y="{EDGE_Y + 15}" width="{FAR_R - FAR_L}" height="6" fill="url(#{pat})"/>')
    # Velvet runner along the table, with gold edging and tassels at its ends.
    rl, rr, y0, y1 = 186, 566, TOP_Y + 4, EDGE_Y - 4
    s.lin("runner", [(0, c["runner_dark"]), (.4, c["runner"]), (1, c["runner"])])
    s.add(f'<path d="M{rl + 3} {y0}H{rr - 3}L{rr} {y1}H{rl}Z" fill="{s.ref("runner")}" stroke="{c["line"]}" stroke-width=".6"/>')
    s.add(f'<path d="M{rl + 5} {y0 + 1.6}H{rr - 5}M{rl + 2} {y1 - 1.6}H{rr - 2}" stroke="{c["trim"]}" stroke-width=".7" opacity=".9"/>')
    for x, d in ((rl, -1), (rr, 1)):
        s.add(f'<path d="M{x} {y1 - 6}l{d * 5} 3v4" stroke="{c["trim"]}" stroke-width=".9" fill="none"/><circle cx="{x + d * 5}" cy="{y1 + 1.4}" r="1.3" fill="{c["trim"]}"/>')

def challah(s: Svg, c, x: float):
    """Two challahs on their board under an embroidered velvet cover."""
    ln = c["line"]
    y = TABLE_Y
    shadow(s, c, x, y + 3, 32, 2.4, .3)
    s.add(f'<rect x="{x - 30}" y="{y - 1.5}" width="60" height="4" rx="1.5" fill="{c["board"]}" stroke="{ln}" stroke-width=".7"/>')
    d = f"M{x - 29} {y - 1}C{x - 30} {y - 9} {x - 22} {y - 15} {x - 10} {y - 15}C{x - 4} {y - 17} {x + 4} {y - 17} {x + 10} {y - 15}C{x + 22} {y - 15} {x + 30} {y - 9} {x + 29} {y - 1}Z"
    s.add(f'<path d="{d}" fill="{c["cover"]}" stroke="{ln}" stroke-width=".8"/>')
    s.add(f'<path d="M{x - 26} {y - 3}H{x + 26}" stroke="{c["trim"]}" stroke-width="1"/>')
    s.add(f'<path d="M{x - 24} {y - 5.2}h48" stroke="{c["trim"]}" stroke-width=".5" stroke-dasharray="1.4 1"/>')
    # A small gold crown in the centre.
    s.add(f'<path d="M{x - 5} {y - 8}l1 -4 2 2 2 -3 2 3 2 -2 1 4z" fill="{c["trim"]}" stroke="{ln}" stroke-width=".3"/>')
    for k in range(4):
        fx = x - 27 + k * 2.6
        s.add(f'<path d="M{fx} {y - 1}v2.4M{x + 27 - k * 2.6} {y - 1}v2.4" stroke="{c["trim"]}" stroke-width=".7"/>')


def roses(s: Svg, c, x: float, night: bool):
    ln = c["line"]
    b = TABLE_Y + 1
    shadow(s, c, x, b + 1.4, 9, 1.8, .28)
    s.add(f'<path d="M{x - 5} {b}Q{x - 7} {b - 9} {x - 4} {b - 15}H{x + 4}Q{x + 7} {b - 9} {x + 5} {b}Z" fill="{c["glass"]}" fill-opacity=".35" stroke="{ln}" stroke-width=".7"/>')
    s.add(f'<path d="M{x - 5.6} {b - 7}Q{x} {b - 6} {x + 5.6} {b - 7}L{x + 5} {b}H{x - 5}Z" fill="{c["vase_water"]}" opacity=".7"/>')
    stems = [(-9, -36), (-3, -42), (4, -40), (10, -33), (0, -32)]
    for dx, dy in stems:
        tx, ty = x + dx, b + dy
        s.add(f'<path d="M{x + dx * .2} {b - 2}Q{x + dx * .5} {(b + ty) / 2} {tx} {ty}" stroke="{c["leaf_dark"]}" stroke-width=".9" fill="none"/>')
    for dx, dy, rot in ((-6, -26, -30), (6, -24, 30)):
        s.add(f'<ellipse cx="{x + dx}" cy="{b + dy}" rx="3" ry="1.4" transform="rotate({rot} {x + dx} {b + dy})" fill="{c["leaf"]}" stroke="{ln}" stroke-width=".3"/>')
    for i, (dx, dy) in enumerate(stems):
        tx, ty = x + dx, b + dy
        col = c["rose"] if i % 2 == 0 else c["rose_hi"]
        s.add(f'<circle cx="{tx}" cy="{ty}" r="3.6" fill="{col}" stroke="{ln}" stroke-width=".5"/>'
              f'<path d="M{tx - 2} {ty}q2 -2.6 4 0q-2 2.2 -4 0z" fill="{c["rose_dark"]}" opacity=".7"/>'
              f'<path d="M{tx - 1.2} {ty - 1.4}q1.4 1 2.6 0" stroke="{c["rose_dark"]}" stroke-width=".5" fill="none"/>')
    if not night:
        s.add(f'<g class="kd-bee"><ellipse cx="{x + 14}" cy="{b - 44}" rx="2" ry="1.3" fill="#E9B341" stroke="{ln}" stroke-width=".35"/>'
              f'<path d="M{x + 13.4} {b - 45.2}v2.4M{x + 14.6} {b - 45.2}v2.4" stroke="{ln}" stroke-width=".45"/>'
              f'<ellipse class="kd-wing" cx="{x + 13.6}" cy="{b - 46}" rx="1.4" ry=".9" fill="#FFFFFF" opacity=".8"/></g>')


def decanter(s: Svg, c, night: bool):
    """Crystal decanter; the cup has been filled from it, so its stopper is out."""
    ln = c["line"]
    x, b = DEC_X, TABLE_Y
    body_cy, body_r = b - 12, 11.5
    shadow(s, c, x + 1, b + 1.6, 12, 1.8, .3)
    clip = s.id("decclip")
    s.defs.append(f'<clipPath id="{clip}"><circle cx="{x}" cy="{body_cy}" r="{body_r - .8}"/></clipPath>')
    # Base and wine-filled body.
    s.add(f'<path d="M{x - 7} {b}L{x - 5} {b - 3}H{x + 5}L{x + 7} {b}Z" fill="{c["glass"]}" fill-opacity=".5" stroke="{ln}" stroke-width=".6"/>')
    s.add(f'<circle cx="{x}" cy="{body_cy}" r="{body_r}" fill="{c["glass"]}" fill-opacity=".3" stroke="{ln}" stroke-width=".8"/>')
    s.add(f'<g clip-path="url(#{clip})"><g><rect x="{x - body_r}" y="{body_cy - 1}" width="{body_r * 2}" height="20" fill="{c["wine"]}"/>'
          f'<rect x="{x - body_r}" y="{body_cy - 1}" width="{body_r * 2}" height="1.2" fill="{c["wine_hi"]}" opacity=".7"/></g></g>')
    # Neck and lip.
    s.add(f'<path d="M{x - 3} {body_cy - body_r + 1}V{b - 44}H{x + 3}V{body_cy - body_r + 1}" fill="{c["glass"]}" fill-opacity=".35" stroke="{ln}" stroke-width=".7"/>')
    s.add(f'<ellipse cx="{x}" cy="{b - 44}" rx="4.2" ry="1.2" fill="{c["glass"]}" fill-opacity=".6" stroke="{ln}" stroke-width=".6"/>')
    # Cut-crystal facets and a highlight; at night the facets sparkle.
    for k in (-6, 0, 6):
        s.add(f'<path d="M{x + k} {body_cy - body_r + 2}L{x + k * .6} {body_cy + body_r - 2}" stroke="#FFFFFF" stroke-width=".5" opacity=".55"/>')
    s.add(f'<path d="M{x - 7} {body_cy - 5}q2 -4 6 -5" stroke="#FFFFFF" stroke-width="1.4" opacity=".7" fill="none" stroke-linecap="round"/>')
    # The stopper, set down on the table.
    s.add(f'<circle cx="{x - 16}" cy="{b + 2}" r="3" fill="{c["glass"]}" fill-opacity=".55" stroke="{ln}" stroke-width=".6"/>'
          f'<path d="M{x - 13} {b + 3}h3" stroke="{c["silver_dark"]}" stroke-width="1.4"/>')
    if night:
        for i, (sx, sy) in enumerate(((x - 6, body_cy - 4), (x + 5, body_cy + 3), (x + 1, b - 40))):
            s.add(f'<path class="kd-sparkle" style="--kd-sp:{i}" d="{star_path(sx, sy, 2.4)}" fill="#FFF6DC"/>')


def cup(s: Svg, c, night: bool):
    ln = c["line"]
    x, b = CUP_X, TABLE_Y - 1
    shadow(s, c, x, b + 2.4, 14, 2, .3)
    s.lin("silverv", [(0, c["silver_dark"]), (.3, c["silver_hi"]), (.6, c["silver"]), (1, c["silver_dark"])], x2=1, y2=0)
    g = s.ref("silverv")
    s.add(f'<ellipse cx="{x}" cy="{b + 1.4}" rx="13" ry="2.6" fill="{c["silver_dark"]}" stroke="{ln}" stroke-width=".7"/>')
    s.add(f'<ellipse cx="{x}" cy="{b + .8}" rx="11.4" ry="1.8" fill="{c["silver"]}"/>')
    s.add(f'<ellipse cx="{x}" cy="{b}" rx="7.5" ry="2" fill="{c["silver_dark"]}" stroke="{ln}" stroke-width=".6"/>')
    s.add(f'<path d="M{x - 6.5} {b - .6}Q{x} {b - 6} {x + 6.5} {b - .6}Z" fill="{g}" stroke="{ln}" stroke-width=".6"/>')
    s.add(f'<rect x="{x - 1.3}" y="{b - 13}" width="2.6" height="9" fill="{g}" stroke="{ln}" stroke-width=".5"/>')
    s.add(f'<circle cx="{x}" cy="{b - 8.5}" r="2" fill="{c["silver"]}" stroke="{ln}" stroke-width=".5"/>')
    bt, bb = b - 32, b - 13
    bowl = f"M{x - 9} {bt}L{x + 9} {bt}L{x + 7} {bb - 4}Q{x} {bb + 1.5} {x - 7} {bb - 4}Z"
    s.add(f'<path d="{bowl}" fill="{g}" stroke="{ln}" stroke-width=".8" stroke-linejoin="round"/>')
    s.add(f'<path d="M{x - 8.4} {bt + 5}H{x + 8.4}M{x - 8.1} {bt + 8}H{x + 8.1}" stroke="{c["silver_dark"]}" stroke-width=".6"/>')
    s.add(f'<path d="M{x - 3} {bt + 12.5}l3 -2.4 3 2.4" stroke="{c["silver_dark"]}" stroke-width=".6" fill="none"/>')
    s.add(f'<ellipse cx="{x}" cy="{bt}" rx="9" ry="1.8" fill="{c["silver_dark"]}" stroke="{ln}" stroke-width=".7"/>')
    s.add(f'<ellipse cx="{x}" cy="{bt + .1}" rx="8.2" ry="1.4" fill="{c["wine"]}"/>'
          f'<ellipse cx="{x - 2.4}" cy="{bt - .1}" rx="3" ry=".45" fill="{c["wine_hi"]}" opacity=".8"/>')
    if night:
        s.add(f'<path class="kd-glint" d="M{x - 6} {bt + 3}L{x - 5} {bb - 6}" stroke="#FFE6A8" stroke-width="1.6" stroke-linecap="round"/>')
    else:
        s.add(f'<path d="M{x - 6} {bt + 3}L{x - 5} {bb - 6}" stroke="{c["silver_hi"]}" stroke-width="1.4" stroke-linecap="round" opacity=".9"/>')


def night_light(s: Svg, c):
    """A dim room: darkness gathers away from the candles and the table."""
    s.rad("dark", [(0, c["shadow"], 0), (.4, c["shadow"], .08), (1, c["shadow"], .65)], cx=.55, cy=.45, r=.6)
    s.add(f'<rect x="-120" y="0" width="960" height="150" fill="{s.ref("dark")}"/>')
    s.rad("table", [(0, "#FFB98A", .3), (1, "#FFB98A", 0)])
    s.add(f'<ellipse class="kd-lit" cx="420" cy="104" rx="140" ry="30" fill="{s.ref("table")}" style="mix-blend-mode:screen"/>')


def sunbeam(s: Svg):
    s.lin("beam", [(0, "#FFF2DC", .5), (1, "#FFF2DC", 0)], x1=0, y1=0, x2=.6, y2=1)
    s.add(f'<path class="kd-beam" d="M{WIN_L + 20} {WIN_TOP + 14}L{WIN_R} {WIN_TOP + 14}L404 {EDGE_Y}L276 {EDGE_Y}Z" fill="{s.ref("beam")}" opacity=".6"/>')


def vignette(s: Svg, c, strength: float):
    s.lin("vig", [(0, c["shadow"], strength), (.18, c["shadow"], 0), (.82, c["shadow"], 0), (1, c["shadow"], strength)], x2=1, y2=0)
    s.add(f'<rect x="-120" y="0" width="960" height="150" fill="{s.ref("vig")}"/>')


def build(mode: str) -> str:
    night = mode == "night"
    c = PALETTES[mode]
    s = Svg("kn" if night else "kd")
    wall(s, c)
    painting(s, c, night)
    clock(s, c, night)
    warm_window_light(s, c, night)
    window(s, c, night)
    chandelier(s, c, night)
    sideboard(s, c, night)
    table(s, c)
    challah(s, c, 232)
    roses(s, c, 290, night)
    decanter(s, c, night)
    cup(s, c, night)
    if night:
        night_light(s, c)
    else:
        sunbeam(s)
    vignette(s, c, .35 if night else .12)
    return s.render()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for mode in ("day", "night"):
        path = OUT / f"kiddush-{mode}.svg"
        path.write_text(build(mode))
        print(f"wrote {path.relative_to(ROOT)} ({path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
