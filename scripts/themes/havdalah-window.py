#!/usr/bin/env python3
"""Generate the animated Havdalah header artwork.

Writes public/themes/havdalah-day.svg and public/themes/havdalah-night.svg.
src/components/layout/havdalah-scene.tsx inlines both and
app/havdalah-scene.css animates them.

The story, left to right in time:
  day   - Shabbos afternoon. The Havdalah set waits on the table by the window:
          braided candle unlit, cup empty, matches beside the tray, sun in the sky.
  night - the sun sets behind the rooftops and the moon rises; three stars come
          out one by one (Shabbos is over); the cup is filled; the braided candle
          is lit and its light warms the room; the spice tower's scent drifts up.

The viewBox is 720x150, but the scene component widens it to the header's
shape, so the wall and table run far past both edges. On a phone, roughly
x 175-561 is clear of the logo and buttons, so the ritual set lives there.
"""
from __future__ import annotations

import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "themes"
FAR_L, FAR_R = -1600, 2320
TABLE_Y = 116
CX = 360  # candle
WIN_L, WIN_R, WIN_TOP, WIN_SILL = 252, 468, 10, 100
TOP_Y, EDGE_Y = 103, 122  # tabletop plane, then the cloth falls at the front edge

PALETTES = {
    "day": dict(
        wall_top="#F1E8F8", wall_bot="#E6D8F1", damask="#D6C3EA",
        frame="#50365F", frame_hi="#8A6AAE", sill="#CDB8E3",
        sky_top="#B7A6E6", sky_mid="#D8C3EC", sky_bot="#F3D2BC",
        hills="#B39BD6", roofs="#9478BE", roof_win="#EFE3F7",
        sun="#F6C978", sun_glow="#FBE3B4", moon="#F5E9FF", star="#F6D28C",
        drape="#79549D", drape_dark="#5B3D7E", drape_hi="#9C7BC2",
        cloth="#79549D", cloth_dark="#5B3D7E", cloth_top="#9575B8", trim="#D9B26E",
        silver_hi="#F7F8FB", silver="#C4CAD8", silver_dark="#7E849C", line="#50365F",
        wax="#FFF4E2", wax2="#A98BD0", wax_shade="#7B5FA6",
        wine="#8A2448", wine_hi="#C8456E",
        sprig="#9C7BCB", sprig_dark="#7656A8", stem="#6F8A5E", vase="#D9B26E",
        book="#5B3D7E", book2="#B0582F", page="#FBF3E6",
        match="#B0582F", match_box="#D9B26E",
        shadow="#3A2450",
    ),
    "night": dict(
        wall_top="#1B0E35", wall_bot="#281646", damask="#2F1C52",
        frame="#0E0720", frame_hi="#4A2F72", sill="#3A2462",
        sky_top="#090419", sky_mid="#1C0E3C", sky_bot="#5A2A5C",
        hills="#22103D", roofs="#170A2C", roof_win="#F6D28C",
        sun="#F6C978", sun_glow="#FBE3B4", moon="#F5E9FF", star="#F6D28C",
        drape="#3E2668", drape_dark="#28164A", drape_hi="#5A3C8A",
        cloth="#3B2466", cloth_dark="#27154A", cloth_top="#4B3080", trim="#F6D28C",
        silver_hi="#EDE6FA", silver="#A79CC6", silver_dark="#55497A", line="#0E0720",
        wax="#FFE9C9", wax2="#9A7DD0", wax_shade="#5E4692",
        wine="#7A1E40", wine_hi="#D6587E",
        sprig="#B49AEF", sprig_dark="#8A6CCB", stem="#5E7A55", vase="#C9A35E",
        book="#2A1849", book2="#A9543A", page="#E9DCCB",
        match="#A9543A", match_box="#C9A35E",
        shadow="#05020D",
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

    def lin(self, name, stops, x1=0, y1=0, x2=0, y2=1):
        self.defs.append(f'<linearGradient id="{self.id(name)}" x1="{fmt(x1)}" y1="{fmt(y1)}" x2="{fmt(x2)}" y2="{fmt(y2)}">{self._stops(stops)}</linearGradient>')

    def rad(self, name, stops, cx=.5, cy=.5, r=.5):
        self.defs.append(f'<radialGradient id="{self.id(name)}" cx="{fmt(cx)}" cy="{fmt(cy)}" r="{fmt(r)}">{self._stops(stops)}</radialGradient>')

    def add(self, s: str):
        self.body.append(s)

    def render(self, view="0 0 720 150") -> str:
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" preserveAspectRatio="xMidYMid slice">'
                f'<defs>{"".join(self.defs)}</defs>{"".join(self.body)}</svg>\n')


# ── room ────────────────────────────────────────────────────────────────────

def wall(s: Svg, c):
    s.lin("wall", [(0, c["wall_top"]), (1, c["wall_bot"])])
    s.add(f'<rect x="{FAR_L}" y="0" width="{FAR_R - FAR_L}" height="150" fill="{s.ref("wall")}"/>')
    # A quiet damask print: small four-petal motifs on a diamond grid.
    pat = s.id("damask")
    m = c["damask"]
    s.defs.append(
        f'<pattern id="{pat}" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">'
        f'<g fill="{m}"><path d="M12 7c1.4 2 1.4 3 0 5-1.4-2-1.4-3 0-5zM12 17c-1.4-2-1.4-3 0-5 1.4 2 1.4 3 0 5zM7 12c2-1.4 3-1.4 5 0-2 1.4-3 1.4-5 0zM17 12c-2 1.4-3 1.4-5 0 2-1.4 3-1.4 5 0z"/>'
        f'<circle cx="0" cy="0" r="1"/><circle cx="24" cy="0" r="1"/><circle cx="0" cy="24" r="1"/><circle cx="24" cy="24" r="1"/></g>'
        f'</pattern>')
    s.add(f'<rect x="{FAR_L}" y="0" width="{FAR_R - FAR_L}" height="{TOP_Y}" fill="url(#{pat})" opacity=".55"/>')


def window(s: Svg, c, night: bool):
    l, r, top, sill = WIN_L, WIN_R, WIN_TOP, WIN_SILL
    w = r - l
    arch = w / 2
    spring = top + 34  # where the arch meets the straight sides
    glass = (f"M{l} {sill}V{spring}"
             f"A{arch} {spring - top} 0 0 1 {r} {spring}V{sill}Z")
    clip = s.id("glass")
    s.defs.append(f'<clipPath id="{clip}"><path d="{glass}"/></clipPath>')
    s.lin("sky", [(0, c["sky_top"]), (.6, c["sky_mid"]), (1, c["sky_bot"])])
    s.add(f'<g clip-path="url(#{clip})">')
    s.add(f'<rect x="{l}" y="{top}" width="{w}" height="{sill - top}" fill="{s.ref("sky")}"/>')
    # Sun and moon: one sets behind the rooftops as the other rises.
    s.rad("sunglow", [(0, c["sun_glow"], .9), (1, c["sun_glow"], 0)])
    s.add(f'<g class="hv-celestial" data-hv-body="sun">'
          f'<circle cx="420" cy="48" r="26" fill="{s.ref("sunglow")}"/>'
          f'<circle cx="420" cy="48" r="11" fill="{c["sun"]}"/></g>')
    crescent = s.id("crescent")
    s.defs.append(f'<mask id="{crescent}"><rect x="400" y="20" width="60" height="50" fill="#fff"/><circle cx="433" cy="38.5" r="8" fill="#000"/></mask>')
    s.add(f'<g class="hv-celestial" data-hv-body="moon">'
          f'<circle cx="428" cy="42" r="15" fill="{c["moon"]}" opacity=".14"/>'
          f'<circle cx="428" cy="42" r="9" fill="{c["moon"]}" mask="url(#{crescent})"/></g>')
    if night:
        # Three stars, the sign that Shabbos has ended. They come out one at a time.
        for i, (x, y, rr) in enumerate([(290, 40, 3.6), (330, 22, 3.2), (396, 30, 3.4)]):
            pts = []
            for k in range(8):
                a = math.pi / 4 * k - math.pi / 2
                rad = rr if k % 2 == 0 else rr * .32
                pts.append(f"{fmt(x + rad * math.cos(a))} {fmt(y + rad * math.sin(a))}")
            s.add(f'<g class="hv-star" style="--hv-star:{i}">'
                  f'<circle cx="{x}" cy="{y}" r="{fmt(rr * 1.9)}" fill="{c["star"]}" opacity=".22"/>'
                  f'<path d="M{"L".join(pts)}Z" fill="{c["star"]}"/></g>')
    # Distant hills and rooftops; at night some windows are lit.
    s.add(f'<path d="M{l} 88C290 78 318 84 340 80S392 74 420 82 452 80 {r} 84V{sill}H{l}Z" fill="{c["hills"]}"/>')
    roofs = [(258, 92, 22), (282, 86, 18), (304, 94, 20), (330, 90, 16), (392, 88, 22), (418, 93, 18), (440, 86, 24)]
    for x, y, rw in roofs:
        s.add(f'<path d="M{x} {sill}V{y}L{x + rw / 2} {y - 7}L{x + rw} {y}V{sill}Z" fill="{c["roofs"]}"/>')
        for k, wx in enumerate((x + 4, x + rw - 8)):
            lit = night and (x + k) % 3 != 1
            cls = ' class="hv-lit"' if lit else ""
            s.add(f'<rect{cls} x="{wx}" y="{y + 3}" width="4" height="5" rx=".6" fill="{c["roof_win"]}" opacity="{".95" if lit else ".55"}"/>')
    s.add('</g>')
    # Frame, mullions and sill.
    s.add(f'<path d="{glass}" fill="none" stroke="{c["frame"]}" stroke-width="5"/>')
    s.add(f'<path d="{glass}" fill="none" stroke="{c["frame_hi"]}" stroke-width="1.2" transform="translate(0 .4)" opacity=".7"/>')
    s.add(f'<path d="M{CX} {top}V{sill}M{l} {spring + 18}H{r}" stroke="{c["frame"]}" stroke-width="3"/>')
    s.add(f'<rect x="{l - 10}" y="{sill - 1}" width="{w + 20}" height="5" rx="1.5" fill="{c["sill"]}" stroke="{c["frame"]}" stroke-width="1"/>')


def drapes(s: Svg, c):
    s.lin("drape", [(0, c["drape_dark"]), (.45, c["drape_hi"]), (1, c["drape_dark"])], x2=1, y2=0)
    for x0, side in ((WIN_L - 30, 1), (WIN_R + 30, -1)):
        x1 = x0 + side * 34
        tie = x0 + side * 22
        d = (f"M{x0} 2H{x1}C{x1 - side * 4} 40 {tie} 60 {tie + side * 2} 72"
             f"C{tie} 86 {x1 - side * 10} 98 {x1 - side * 6} {TABLE_Y}H{x0}Z")
        s.add(f'<path d="{d}" fill="{s.ref("drape")}" stroke="{c["frame"]}" stroke-width=".8"/>')
        for k in (1, 2):
            xx = x0 + side * k * 9
            s.add(f'<path d="M{xx} 4C{xx + side * 2} 40 {xx + side * 3} 70 {xx} {TABLE_Y}" stroke="{c["drape_dark"]}" stroke-width="1.2" fill="none" opacity=".7"/>')
        s.add(f'<path d="M{tie - side * 3} 70q{side * 5} 4 {side * 10} 0" stroke="{c["trim"]}" stroke-width="2.4" stroke-linecap="round" fill="none"/>')
    # Curtain rod.
    s.add(f'<rect x="{WIN_L - 40}" y="1" width="{WIN_R - WIN_L + 80}" height="3" rx="1.5" fill="{c["trim"]}" stroke="{c["frame"]}" stroke-width=".6"/>')
    for x in (WIN_L - 42, WIN_R + 42):
        s.add(f'<circle cx="{x}" cy="2.5" r="3" fill="{c["trim"]}" stroke="{c["frame"]}" stroke-width=".6"/>')


def table(s: Svg, c):
    s.lin("top", [(0, c["cloth_dark"]), (.25, c["cloth_top"]), (1, c["cloth_top"])])
    s.add(f'<rect x="{FAR_L}" y="{TOP_Y}" width="{FAR_R - FAR_L}" height="{EDGE_Y - TOP_Y}" fill="{s.ref("top")}"/>')
    s.add(f'<rect x="{FAR_L}" y="{TOP_Y}" width="{FAR_R - FAR_L}" height="1.2" fill="{c["frame"]}" opacity=".5"/>')
    s.lin("cloth", [(0, c["cloth"]), (1, c["cloth_dark"])])
    s.add(f'<rect x="{FAR_L}" y="{EDGE_Y}" width="{FAR_R - FAR_L}" height="{150 - EDGE_Y}" fill="{s.ref("cloth")}"/>')
    s.add(f'<rect x="{FAR_L}" y="{EDGE_Y}" width="{FAR_R - FAR_L}" height="1.4" fill="{c["trim"]}" opacity=".8"/>')
    # Embroidered gold border on the tablecloth.
    y = EDGE_Y + 8
    s.add(f'<path d="M{FAR_L} {y}H{FAR_R}M{FAR_L} {y + 9}H{FAR_R}" stroke="{c["trim"]}" stroke-width=".9" opacity=".85"/>')
    pat = s.id("embroid")
    s.defs.append(
        f'<pattern id="{pat}" x="0" y="{y}" width="14" height="9" patternUnits="userSpaceOnUse">'
        f'<path d="M7 1.6L10.6 4.5L7 7.4L3.4 4.5Z" fill="none" stroke="{c["trim"]}" stroke-width=".8"/>'
        f'<circle cx="0" cy="4.5" r=".9" fill="{c["trim"]}"/><circle cx="14" cy="4.5" r=".9" fill="{c["trim"]}"/></pattern>')
    s.add(f'<rect x="{FAR_L}" y="{y}" width="{FAR_R - FAR_L}" height="9" fill="url(#{pat})" opacity=".85"/>')


def shadow(s: Svg, c, cx, cy, rx, ry, op):
    s.add(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{c["shadow"]}" opacity="{op}"/>')


# ── the Havdalah set ────────────────────────────────────────────────────────

def tray(s: Svg, c):
    s.lin("tray", [(0, c["silver_hi"]), (.5, c["silver"]), (1, c["silver_dark"])])
    shadow(s, c, CX, TABLE_Y + 4.5, 66, 4, .3)
    s.add(f'<ellipse cx="{CX}" cy="{TABLE_Y + 1}" rx="64" ry="6.5" fill="{c["silver_dark"]}" stroke="{c["line"]}" stroke-width=".9"/>')
    s.add(f'<ellipse cx="{CX}" cy="{TABLE_Y - .4}" rx="62" ry="5.2" fill="{s.ref("tray")}"/>')
    s.add(f'<ellipse cx="{CX}" cy="{TABLE_Y - .2}" rx="54" ry="3.6" fill="none" stroke="{c["silver_dark"]}" stroke-width=".5" opacity=".7"/>')
    # Candlelight on the tray, only once the candle is lit.
    s.rad("traylit", [(0, "#F58B63", .55), (1, "#F58B63", 0)])
    s.add(f'<ellipse class="hv-lit-on" cx="{CX}" cy="{TABLE_Y - .5}" rx="58" ry="5" fill="{s.ref("traylit")}"/>')


def spice_tower(s: Svg, c, x: float, night: bool):
    s.lin("silverv", [(0, c["silver_dark"]), (.3, c["silver_hi"]), (.6, c["silver"]), (1, c["silver_dark"])], x2=1, y2=0)
    g = s.ref("silverv")
    ln = c["line"]
    b = TABLE_Y - 1
    s.add('<g>')
    s.add(f'<ellipse cx="{x}" cy="{b}" rx="9" ry="2.2" fill="{c["silver_dark"]}" stroke="{ln}" stroke-width=".7"/>')
    s.add(f'<path d="M{x - 7} {b - 1}Q{x} {b - 5} {x + 7} {b - 1}Z" fill="{g}" stroke="{ln}" stroke-width=".7"/>')
    s.add(f'<rect x="{x - 1.6}" y="{b - 12}" width="3.2" height="9" fill="{g}" stroke="{ln}" stroke-width=".6"/>')
    s.add(f'<ellipse cx="{x}" cy="{b - 12}" rx="3.6" ry="1.4" fill="{c["silver"]}" stroke="{ln}" stroke-width=".6"/>')
    # The box that holds the cloves, with filigree windows.
    top = b - 32
    s.add(f'<rect x="{x - 8}" y="{top}" width="16" height="19" rx="1" fill="{g}" stroke="{ln}" stroke-width=".8"/>')
    for wx in (x - 5, x + 1.2):
        s.add(f'<path d="M{wx} {top + 15}v-8a1.9 1.9 0 0 1 3.8 0v8z" fill="{ln}" opacity=".75"/>')
    s.add(f'<path d="M{x - 8} {top + 3}H{x + 8}M{x - 8} {top + 17}H{x + 8}" stroke="{c["silver_dark"]}" stroke-width=".6"/>')
    # Little balcony rail and the pointed roof with its pennant.
    s.add(f'<rect x="{x - 10}" y="{top - 2}" width="20" height="2.6" rx=".8" fill="{c["silver"]}" stroke="{ln}" stroke-width=".7"/>')
    s.add(f'<path d="M{x - 8} {top - 2}L{x} {top - 18}L{x + 8} {top - 2}Z" fill="{g}" stroke="{ln}" stroke-width=".8" stroke-linejoin="round"/>')
    s.add(f'<path d="M{x - 4} {top - 2}L{x} {top - 18}L{x + 4} {top - 2}" fill="none" stroke="{c["silver_dark"]}" stroke-width=".5"/>')
    s.add(f'<path d="M{x} {top - 18}V{top - 26}" stroke="{ln}" stroke-width=".9"/>')
    s.add(f'<path d="M{x} {top - 26}l6 1.8-6 1.8z" fill="{c["trim"]}" stroke="{ln}" stroke-width=".5"/>')
    s.add(f'<circle cx="{x}" cy="{top - 18}" r="1.1" fill="{c["trim"]}"/>')
    s.add('</g>')
    if night:
        # The scent of the cloves rises once the blessing is said.
        for i, dx in enumerate((-4, 1, 5)):
            y0 = top - 6
            d = (f"M{x + dx} {y0}c-3 -5 3 -8 0 -13s3 -8 0 -13")
            s.add(f'<path class="hv-aroma" style="--hv-aroma:{i}" d="{d}" fill="none" stroke="{c["sprig"]}" stroke-width="1.6" stroke-linecap="round"/>')


def cup(s: Svg, c, x: float, night: bool):
    ln = c["line"]
    g = s.ref("silverv")
    b = TABLE_Y - 1
    s.add(f'<ellipse cx="{x}" cy="{b}" rx="8.5" ry="2.2" fill="{c["silver_dark"]}" stroke="{ln}" stroke-width=".7"/>')
    s.add(f'<path d="M{x - 7} {b - .6}Q{x} {b - 6} {x + 7} {b - .6}Z" fill="{g}" stroke="{ln}" stroke-width=".7"/>')
    s.add(f'<rect x="{x - 1.4}" y="{b - 14}" width="2.8" height="10" fill="{g}" stroke="{ln}" stroke-width=".6"/>')
    s.add(f'<circle cx="{x}" cy="{b - 9}" r="2.2" fill="{c["silver"]}" stroke="{ln}" stroke-width=".6"/>')
    bt, bb = b - 34, b - 14
    bowl = f"M{x - 9} {bt}L{x + 9} {bt}L{x + 7} {bb - 4}Q{x} {bb + 1.5} {x - 7} {bb - 4}Z"
    s.add(f'<path d="{bowl}" fill="{g}" stroke="{ln}" stroke-width=".8" stroke-linejoin="round"/>')
    # Engraved band.
    s.add(f'<path d="M{x - 8.4} {bt + 6}H{x + 8.4}M{x - 8} {bt + 9}H{x + 8}" stroke="{c["silver_dark"]}" stroke-width=".6"/>')
    s.add(f'<ellipse cx="{x}" cy="{bt}" rx="9" ry="1.8" fill="{c["silver_dark"]}" stroke="{ln}" stroke-width=".7"/>')
    if night:
        # Wine: the cup is filled (a little past full, as is the custom).
        s.add(f'<g class="hv-wine"><ellipse cx="{x}" cy="{bt}" rx="8.2" ry="1.4" fill="{c["wine"]}"/>'
              f'<ellipse cx="{x - 2}" cy="{bt - .2}" rx="3" ry=".5" fill="{c["wine_hi"]}" opacity=".8"/>'
              f'<path d="M{x + 8.6} {bt + .6}q.8 4 .2 7" stroke="{c["wine"]}" stroke-width="1.3" stroke-linecap="round" fill="none"/>'
              f'<ellipse cx="{x + 11}" cy="{b + .4}" rx="4" ry="1" fill="{c["wine"]}" opacity=".9"/></g>')
        # The flame catches in the silver.
        s.add(f'<path class="hv-glint" d="M{x - 6} {bt + 3}L{x - 5} {bb - 6}" stroke="#FFE6A8" stroke-width="1.6" stroke-linecap="round"/>')
    else:
        s.add(f'<path d="M{x - 6} {bt + 3}L{x - 5} {bb - 6}" stroke="{c["silver_hi"]}" stroke-width="1.4" stroke-linecap="round" opacity=".9"/>')


def candle(s: Svg, c, night: bool):
    """A braided Havdalah candle: interwoven cream and lavender strands."""
    ln = c["line"]
    top, bot = 60, TABLE_Y - 1
    s.add(f'<ellipse cx="{CX}" cy="{bot}" rx="9" ry="2" fill="{c["silver_dark"]}" stroke="{ln}" stroke-width=".6"/>')
    # The core, then the strands wrapping it as alternating rotated lobes.
    s.add(f'<rect x="{CX - 6.5}" y="{top}" width="13" height="{bot - top}" rx="3" fill="{c["wax_shade"]}" stroke="{ln}" stroke-width=".9"/>')
    seg = 7
    n = int((bot - top - 2) / seg)
    for i in range(n):
        y = top + 4 + i * seg
        for side, col in ((-1, c["wax"] if i % 2 == 0 else c["wax2"]), (1, c["wax2"] if i % 2 == 0 else c["wax"])):
            rot = side * -32
            s.add(f'<ellipse cx="{CX + side * 3}" cy="{y}" rx="4.6" ry="3.4" transform="rotate({rot} {CX + side * 3} {y})" '
                  f'fill="{col}" stroke="{ln}" stroke-width=".7"/>')
        # Highlight on the cream strand.
        s.add(f'<path d="M{CX - 4.6} {y - .6}q1.4 -1.6 3 -1.4" stroke="#FFFFFF" stroke-width=".7" opacity=".55" fill="none" stroke-linecap="round"/>')
    # Several wicks at the top, which is why the flame is a torch.
    for dx in (-3.2, 0, 3.2):
        s.add(f'<path d="M{CX + dx} {top + 1}q{fmt(-dx * .2)} -3 {fmt(dx * .25)} -4.5" stroke="#2A1B30" stroke-width="1" fill="none" stroke-linecap="round"/>')
    if night:
        fy = top - 3
        s.add(f'<g class="hv-flame"><g class="hv-flicker">'
              f'<path d="M{CX} {fy + 2}C{CX - 9} {fy - 2} {CX - 8} {fy - 14} {CX - 1} {fy - 26}C{CX + 1} {fy - 18} {CX + 9} {fy - 12} {CX + 7} {fy - 3}C{CX + 6} {fy + 1} {CX + 3} {fy + 2} {CX} {fy + 2}Z" fill="#F58B63"/>'
              f'<path d="M{CX} {fy + 1}C{CX - 5} {fy - 2} {CX - 4} {fy - 10} {CX} {fy - 17}C{CX + 4} {fy - 10} {CX + 5} {fy - 2} {CX} {fy + 1}Z" fill="#F6D28C"/>'
              f'<path d="M{CX} {fy}C{CX - 2.2} {fy - 2} {CX - 2} {fy - 6} {CX} {fy - 9}C{CX + 2} {fy - 6} {CX + 2.2} {fy - 2} {CX} {fy}Z" fill="#FFF6DD"/>'
              f'</g></g>')


def matches(s: Svg, c, x: float, night: bool):
    ln = c["line"]
    y = TABLE_Y + 3
    shadow(s, c, x + 6, y + 4, 11, 1.6, .25)
    s.add(f'<path d="M{x - 4} {y}L{x + 12} {y - 2}L{x + 16} {y + 2}L{x} {y + 4.6}Z" fill="{c["match_box"]}" stroke="{ln}" stroke-width=".7"/>')
    s.add(f'<path d="M{x} {y + 4.6}L{x + 16} {y + 2}V{y + 4}L{x} {y + 6.6}Z" fill="{c["match"]}" stroke="{ln}" stroke-width=".6"/>')
    if night:
        # The match that lit the candle, burnt out.
        s.add(f'<path d="M{x + 22} {y + 3}l13 -2.6" stroke="#E9D8B8" stroke-width="1.1" stroke-linecap="round"/>'
              f'<path d="M{x + 31} {y + 1.2}l4 -.8" stroke="#2A1B30" stroke-width="1.5" stroke-linecap="round"/>')
    else:
        s.add(f'<path d="M{x + 2} {y + 1.2}l9 -1.4" stroke="#E9D8B8" stroke-width="1" stroke-linecap="round"/>'
              f'<circle cx="{x + 11.5}" cy="{y - .3}" r="1" fill="{c["match"]}"/>')


def lavender_vase(s: Svg, c, x: float):
    """Fresh lavender: the besamim of the theme's name."""
    ln = c["line"]
    b = TABLE_Y + 1
    shadow(s, c, x, b + 1.5, 11, 2, .28)
    s.add(f'<path d="M{x - 6} {b}Q{x - 9} {b - 10} {x - 4} {b - 16}H{x + 4}Q{x + 9} {b - 10} {x + 6} {b}Z" fill="{c["vase"]}" stroke="{ln}" stroke-width=".8"/>')
    s.add(f'<path d="M{x - 4.5} {b - 16}h9" stroke="{ln}" stroke-width="1.4" stroke-linecap="round"/>')
    s.add(f'<path d="M{x - 3} {b - 13}q-2 5 0 9" stroke="#FFFFFF" stroke-width=".8" opacity=".45" fill="none"/>')
    stems = [(-14, -44), (-7, -52), (0, -56), (7, -50), (14, -42), (-3, -46), (10, -47)]
    for dx, dy in stems:
        tx, ty = x + dx, b - 16 + dy + 10
        s.add(f'<path d="M{x + dx * .15} {b - 15}Q{x + dx * .5} {(b - 15 + ty) / 2} {tx} {ty}" stroke="{c["stem"]}" stroke-width=".9" fill="none"/>')
        for k in range(5):
            fy = ty + 1.5 + k * 2.6
            fx = tx - (tx - x) * k * .035
            col = c["sprig"] if k % 2 else c["sprig_dark"]
            s.add(f'<ellipse cx="{fmt(fx - .9)}" cy="{fmt(fy)}" rx="1.3" ry="1.7" fill="{col}"/><ellipse cx="{fmt(fx + .9)}" cy="{fmt(fy + .9)}" rx="1.3" ry="1.7" fill="{col}"/>')


def books(s: Svg, c, x: float):
    """A closed siddur with a bentcher on top, at the edge of the table."""
    ln = c["line"]
    y = TABLE_Y + 4
    shadow(s, c, x + 12, y + 5, 16, 1.8, .3)
    s.add(f'<rect x="{x}" y="{y - 4}" width="26" height="7" rx="1" fill="{c["book"]}" stroke="{ln}" stroke-width=".7"/>')
    s.add(f'<rect x="{x + 1}" y="{y - 3.2}" width="24" height="1.4" fill="{c["page"]}"/>')
    s.add(f'<rect x="{x + 3}" y="{y - 9}" width="19" height="5.2" rx=".8" fill="{c["book2"]}" stroke="{ln}" stroke-width=".7"/>')
    s.add(f'<path d="M{x + 6} {y - 6.4}h13" stroke="{c["trim"]}" stroke-width=".8"/>')


def room_glow(s: Svg):
    """Candlelight on the room: off until the candle is lit."""
    s.rad("glow", [(0, "#F58B63", .42), (.45, "#F58B63", .16), (1, "#F58B63", 0)])
    s.add(f'<ellipse class="hv-glow" cx="{CX}" cy="50" rx="230" ry="120" fill="{s.ref("glow")}" style="mix-blend-mode:screen"/>')
    s.rad("halo", [(0, "#FFE6A8", .7), (1, "#FFE6A8", 0)])
    s.add(f'<circle class="hv-glow hv-halo" cx="{CX}" cy="44" r="22" fill="{s.ref("halo")}"/>')


def vignette(s: Svg, c, strength: float):
    s.lin("vig", [(0, c["shadow"], strength), (.18, c["shadow"], 0), (.82, c["shadow"], 0), (1, c["shadow"], strength)], x2=1, y2=0)
    s.add(f'<rect x="-120" y="0" width="960" height="150" fill="{s.ref("vig")}"/>')


def build(mode: str) -> str:
    night = mode == "night"
    c = PALETTES[mode]
    s = Svg("hn" if night else "hd")
    wall(s, c)
    window(s, c, night)
    drapes(s, c)
    table(s, c)
    books(s, c, 200)
    lavender_vase(s, c, 516)
    tray(s, c)
    spice_tower(s, c, 316, night)
    cup(s, c, 404, night)
    candle(s, c, night)
    matches(s, c, 436, night)
    if night:
        room_glow(s)
    vignette(s, c, .5 if night else .1)
    return s.render()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for mode in ("day", "night"):
        path = OUT / f"havdalah-{mode}.svg"
        path.write_text(build(mode))
        print(f"wrote {path.relative_to(ROOT)} ({path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
