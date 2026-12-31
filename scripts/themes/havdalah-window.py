#!/usr/bin/env python3
"""Generate the animated Havdalah header artwork.

Writes public/themes/havdalah/day.svg and public/themes/havdalah/night.svg.
src/components/layout/havdalah-scene.tsx inlines both and
src/themes/havdalah/scene.css animates them.

The story, left to right in time:
  day   - Shabbos afternoon. Sun through sheer curtains falls on an open sefer and
          a cup of tea. The Havdalah set is put away behind the cabinet's glass.
  night - the sun sets and the moon rises; three stars come out one by one
          (Shabbos is over); the cabinet opens and the set is brought to the
          table piece by piece; the cup is filled; the braided candle is lit and
          its light warms the room; the spice tower's scent drifts up.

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
CX = 361  # candle, at the centre of the tray
WIN_L, WIN_R, WIN_TOP, WIN_SILL = 188, 300, 14, 100
CAB_L, CAB_R, CAB_TOP = 456, 536, 18
TOP_Y, EDGE_Y = 103, 122  # tabletop plane, then the cloth falls at the front edge

PALETTES = {
    "day": dict(
        wall_top="#F1E8F8", wall_bot="#E6D8F1", damask="#D6C3EA",
        frame="#50365F", frame_hi="#8A6AAE", sill="#CDB8E3",
        sky_top="#B9A3E3", sky_mid="#E3C3E0", sky_bot="#FBD2A6",
        hills="#B39BD6", roofs="#9478BE", roof_win="#EFE3F7",
        sun="#F6C978", sun_glow="#FBE3B4", moon="#F5E9FF", star="#F6D28C",
        sheer="#FFFFFF", sheer_op=".55", sheer_line="#C9B3E3",
        wood="#5E3F80", wood_hi="#7D5BA3", wood_dark="#43295F", cab_back="#B49BD3", glass="#FFFFFF",
        tea="#B0582F", cup_china="#FBF3E6",
        stone="#F1DCC0", stone_shade="#D6B796", stone_back="#DCC6DC", stone_win="#9C7F8E",
        haze="#C9B4E2", cypress="#5E7A55", bird="#50365F",
        wains="#DDCBEE", wains_line="#C3ABDD", rail="#8A6AAE",
        clock_face="#FFF8EC", warm="#FFD9A0",
        cloth="#79549D", cloth_dark="#5B3D7E", cloth_top="#9575B8", trim="#D9B26E",
        silver_hi="#F7F8FB", silver="#C4CAD8", silver_dark="#7E849C", line="#50365F",
        wax="#FFF4E2", wax2="#A98BD0", wax_shade="#7B5FA6",
        wine="#8A2448", wine_hi="#C8456E",
        sprig="#9C7BCB",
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
        sheer="#B49AEF", sheer_op=".2", sheer_line="#4A2F72",
        wood="#3E2668", wood_hi="#5A3C8A", wood_dark="#28164A", cab_back="#1E0F38", glass="#B49AEF",
        tea="#A9543A", cup_china="#E9DCCB",
        stone="#2C1B48", stone_shade="#21133B", stone_back="#1E1236", stone_win="#150B28",
        haze="#170C2E", cypress="#120922", bird="#0E0720",
        wains="#1D0F37", wains_line="#2F1C52", rail="#3E2668",
        clock_face="#D9CDE8", warm="#F58B63",
        cloth="#3B2466", cloth_dark="#27154A", cloth_top="#4B3080", trim="#F6D28C",
        silver_hi="#EDE6FA", silver="#A79CC6", silver_dark="#55497A", line="#0E0720",
        wax="#FFE9C9", wax2="#9A7DD0", wax_shade="#5E4692",
        wine="#7A1E40", wine_hi="#D6587E",
        sprig="#B49AEF",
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
    # Wood wainscoting below a chair rail.
    rail = 70
    s.add(f'<rect x="{FAR_L}" y="{rail}" width="{FAR_R - FAR_L}" height="{TOP_Y - rail}" fill="{c["wains"]}"/>')
    pp = s.id("panel")
    s.defs.append(
        f'<pattern id="{pp}" x="0" y="{rail + 4}" width="36" height="{TOP_Y - rail}" patternUnits="userSpaceOnUse">'
        f'<rect x="4" y="2" width="28" height="40" rx="1.5" fill="none" stroke="{c["wains_line"]}" stroke-width="1.2"/>'
        f'<rect x="5.5" y="3.5" width="25" height="40" rx="1" fill="none" stroke="{c["wall_top"]}" stroke-width=".6" opacity=".5"/></pattern>')
    s.add(f'<rect x="{FAR_L}" y="{rail + 4}" width="{FAR_R - FAR_L}" height="{TOP_Y - rail - 4}" fill="url(#{pp})"/>')
    s.add(f'<rect x="{FAR_L}" y="{rail}" width="{FAR_R - FAR_L}" height="3.4" fill="{c["rail"]}"/>')
    s.add(f'<rect x="{FAR_L}" y="{rail}" width="{FAR_R - FAR_L}" height=".9" fill="#FFFFFF" opacity=".25"/>')
    # Soft shade under the ceiling and where the wall meets the table, for depth.
    s.lin("ceil", [(0, c["shadow"], .22), (1, c["shadow"], 0)])
    s.add(f'<rect x="{FAR_L}" y="0" width="{FAR_R - FAR_L}" height="16" fill="{s.ref("ceil")}"/>')
    s.lin("ao", [(0, c["shadow"], 0), (1, c["shadow"], .22)])
    s.add(f'<rect x="{FAR_L}" y="{TOP_Y - 10}" width="{FAR_R - FAR_L}" height="10" fill="{s.ref("ao")}"/>')


def painting(s: Svg, c, night: bool):
    """A small framed painting of the Jerusalem hills, high on the left wall."""
    x, y, w, h = 78, 8, 64, 30
    ln = c["line"]
    s.add(f'<rect x="{x - 1}" y="{y + 1.5}" width="{w + 2}" height="{h + 2}" fill="{c["shadow"]}" opacity=".25"/>')
    s.add(f'<rect x="{x - 3}" y="{y - 3}" width="{w + 6}" height="{h + 6}" rx="1" fill="{c["trim"]}" stroke="{ln}" stroke-width=".8"/>')
    s.lin("paint", [(0, c["sky_top"]), (1, c["sky_bot"])])
    s.add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{s.ref("paint")}" stroke="{ln}" stroke-width=".6"/>')
    s.add(f'<path d="M{x} {y + 20}C{x + 14} {y + 13} {x + 26} {y + 18} {x + 38} {y + 14}S{x + 56} {y + 16} {x + w} {y + 13}V{y + h}H{x}Z" fill="{c["haze"]}"/>')
    s.add(f'<path d="M{x} {y + 25}C{x + 12} {y + 21} {x + 30} {y + 24} {x + 44} {y + 20}S{x + 58} {y + 23} {x + w} {y + 22}V{y + h}H{x}Z" fill="{c["stone_shade"]}"/>')
    for k, bx in enumerate((x + 16, x + 24, x + 40)):
        s.add(f'<rect x="{bx}" y="{y + 18 - k % 2 * 2}" width="6" height="{8 + k % 2 * 2}" fill="{c["stone"]}"/>')
    s.add(f'<circle cx="{x + 48}" cy="{y + 9}" r="3" fill="{c["moon"] if night else c["sun"]}" opacity=".9"/>')


def clock(s: Svg, c, night: bool):
    """A wall clock. As day turns to night its hands sweep from late afternoon to evening."""
    x, y, rr = 604, 20, 12
    ln = c["line"]
    s.add(f'<circle cx="{x + .8}" cy="{y + 1.4}" r="{rr + 2}" fill="{c["shadow"]}" opacity=".25"/>')
    s.add(f'<circle cx="{x}" cy="{y}" r="{rr + 2}" fill="{c["trim"]}" stroke="{ln}" stroke-width=".8"/>')
    s.add(f'<circle cx="{x}" cy="{y}" r="{rr}" fill="{c["clock_face"]}" stroke="{ln}" stroke-width=".6"/>')
    for k in range(12):
        a = math.pi / 6 * k
        r0 = rr - (3 if k % 3 == 0 else 1.8)
        s.add(f'<path d="M{fmt(x + r0 * math.sin(a))} {fmt(y - r0 * math.cos(a))}L{fmt(x + (rr - .8) * math.sin(a))} {fmt(y - (rr - .8) * math.cos(a))}" stroke="{ln}" stroke-width="{1.1 if k % 3 == 0 else .6}"/>')
    # Day: 4:50, Shabbos afternoon. Night: the hands are moved by CSS to about 6:20.
    for cls, length, width, day_angle in (("hv-hour", 6, 1.6, 145), ("hv-min", 9, 1, 300)):
        rot = "" if night else f' transform="rotate({day_angle} {x} {y})"'
        s.add(f'<g class="{cls}"{rot}><circle cx="{x}" cy="{y}" r="{rr}" fill="none"/>'
              f'<path d="M{x} {y + 1.6}V{y - length}" stroke="{ln}" stroke-width="{width}" stroke-linecap="round"/></g>')
    s.add(f'<circle cx="{x}" cy="{y}" r="1.2" fill="{c["trim"]}" stroke="{ln}" stroke-width=".4"/>')


def warm_window_light(s: Svg, c, night: bool):
    """Golden afternoon light spilling around the window (day), or cool moonlight (night)."""
    col = "#BFAEF0" if night else c["warm"]
    s.rad("winlight", [(0, col, .3 if night else .5), (.5, col, .12 if night else .2), (1, col, 0)])
    s.add(f'<ellipse cx="{(WIN_L + WIN_R) / 2 + (0 if night else 20)}" cy="56" rx="170" ry="90" fill="{s.ref("winlight")}"{" style=\"mix-blend-mode:screen\"" if night else ""}/>')


def window(s: Svg, c, night: bool):
    """A six-pane sash window with sheer curtains."""
    l, r, top, sill = WIN_L, WIN_R, WIN_TOP, WIN_SILL
    w, mid = r - l, (WIN_L + WIN_R) / 2
    clip = s.id("glass")
    s.defs.append(f'<clipPath id="{clip}"><rect x="{l}" y="{top}" width="{w}" height="{sill - top}"/></clipPath>')
    s.lin("sky", [(0, c["sky_top"]), (.6, c["sky_mid"]), (1, c["sky_bot"])])
    s.add(f'<g clip-path="url(#{clip})">')
    s.add(f'<rect x="{l}" y="{top}" width="{w}" height="{sill - top}" fill="{s.ref("sky")}"/>')
    # Sun and moon: one sets behind the rooftops as the other rises.
    s.rad("sunglow", [(0, c["sun_glow"], .9), (1, c["sun_glow"], 0)])
    s.add(f'<g class="hv-celestial" data-hv-body="sun">'
          f'<circle cx="272" cy="46" r="24" fill="{s.ref("sunglow")}"/>'
          f'<circle cx="272" cy="46" r="10" fill="{c["sun"]}"/></g>')
    crescent = s.id("crescent")
    s.defs.append(f'<mask id="{crescent}"><rect x="186" y="10" width="60" height="50" fill="#fff"/><circle cx="217" cy="27" r="7.5" fill="#000"/></mask>')
    s.add(f'<g class="hv-celestial" data-hv-body="moon">'
          f'<circle cx="212" cy="30" r="14" fill="{c["moon"]}" opacity=".14"/>'
          f'<circle cx="212" cy="30" r="8.5" fill="{c["moon"]}" mask="url(#{crescent})"/></g>')
    if night:
        # Three stars, the sign that Shabbos has ended. They come out one at a time.
        for i, (x, y, rr) in enumerate([(233, 48, 3.4), (258, 25, 3.2), (284, 52, 3.4)]):
            pts = []
            for k in range(8):
                a = math.pi / 4 * k - math.pi / 2
                rad = rr if k % 2 == 0 else rr * .32
                pts.append(f"{fmt(x + rad * math.cos(a))} {fmt(y + rad * math.sin(a))}")
            s.add(f'<g class="hv-star" style="--hv-star:{i}">'
                  f'<circle cx="{x}" cy="{y}" r="{fmt(rr * 1.9)}" fill="{c["star"]}" opacity=".22"/>'
                  f'<path d="M{"L".join(pts)}Z" fill="{c["star"]}"/></g>')
    city_view(s, c, night)
    s.add('</g>')
    # Frame: two sashes of three panes each.
    s.add(f'<rect x="{l}" y="{top}" width="{w}" height="{sill - top}" fill="none" stroke="{c["frame"]}" stroke-width="4.5"/>')
    bars = (f"M{l + w / 3} {top}V{sill}M{l + 2 * w / 3} {top}V{sill}"
            f"M{l} {(top + sill) / 2}H{r}")
    s.add(f'<path d="{bars}" stroke="{c["frame"]}" stroke-width="2.4"/>')
    s.add(f'<path d="M{l} {(top + sill) / 2 + 2.6}H{r}" stroke="{c["frame"]}" stroke-width="1.4"/>')
    s.add(f'<rect x="{l - 6}" y="{sill - 1}" width="{w + 12}" height="4" rx="1.2" fill="{c["sill"]}" stroke="{c["frame"]}" stroke-width=".9"/>')
    # Sheer curtains, gathered to the sides, with a gathered valance.
    sh, op, ln = c["sheer"], c["sheer_op"], c["sheer_line"]
    for x0, side in ((l - 6, 1), (r + 6, -1)):
        x1 = x0 + side * 26
        d = (f"M{x0} {top - 4}H{x1}C{x1 - side * 6} 44 {x0 + side * 10} 66 {x0 + side * 12} {sill + 2}H{x0}Z")
        s.add(f'<g class="hv-sway" style="--hv-sway:{"1" if side > 0 else "-1"}">')
        s.add(f'<path d="{d}" fill="{sh}" opacity="{op}" stroke="{ln}" stroke-width=".7"/>')
        for k in (1, 2):
            xx = x0 + side * k * 7
            s.add(f'<path d="M{xx} {top}C{xx + side * 2} 40 {xx + side * 1} 70 {xx - side * 1} {sill}" stroke="{ln}" stroke-width=".7" fill="none" opacity=".8"/>')
        s.add('</g>')
    s.add(f'<path d="M{l - 6} {top - 6}H{r + 6}V{top + 2}' + "".join(f"Q{fmt(r + 6 - (k + .5) * (w + 12) / 6)} {top + 9} {fmt(r + 6 - (k + 1) * (w + 12) / 6)} {top + 2}" for k in range(6)) + f'Z" fill="{sh}" opacity="{min(1, float(op) + .2)}" stroke="{ln}" stroke-width=".7"/>')
    s.add(f'<rect x="{l - 10}" y="{top - 8}" width="{w + 20}" height="2.6" rx="1.3" fill="{c["trim"]}" stroke="{c["frame"]}" stroke-width=".5"/>')


def city_view(s: Svg, c, night: bool):
    """Jerusalem stone in layers: hazy hills, a back row, a cypress, a front row.
    Day: birds cross the sky. Night: once the stars are out, homes light up one by
    one as Shabbos ends across the city."""
    l, r, sill = WIN_L, WIN_R, WIN_SILL
    if not night:
        for i, (bx, by) in enumerate(((150, 34), (162, 40), (171, 31))):
            s.add(f'<path class="hv-bird" style="--hv-bird:{i}" d="M{bx} {by}q2 -2.4 4 0q2 -2.4 4 0" fill="none" stroke="{c["bird"]}" stroke-width=".9" stroke-linecap="round"/>')
    s.add(f'<path d="M{l} 74C202 66 218 72 232 68S262 62 276 68 292 66 {r} 70V{sill}H{l}Z" fill="{c["haze"]}" opacity=".85"/>')
    back = [(188, 14, 78), (200, 12, 74), (214, 16, 80), (232, 12, 76), (246, 18, 79), (266, 12, 75), (280, 20, 78)]
    for x, w, top in back:
        s.add(f'<rect x="{x}" y="{top}" width="{w}" height="{sill - top}" fill="{c["stone_back"]}"/>')
    s.add(f'<ellipse cx="241" cy="80" rx="3.4" ry="16" fill="{c["cypress"]}"/><ellipse cx="294" cy="84" rx="2.8" ry="12" fill="{c["cypress"]}"/>')
    front = [(186, 18, 84, "flat"), (205, 16, 80, "dome"), (222, 16, 86, "flat"), (246, 14, 82, "dome"), (261, 20, 87, "flat"), (282, 18, 83, "flat")]
    order = [3, 9, 0, 6, 11, 2, 7, 4, 10, 1, 8, 5]
    n = 0
    for x, w, top, kind in front:
        s.add(f'<rect x="{x}" y="{top}" width="{w}" height="{sill - top}" fill="{c["stone"]}"/>')
        s.add(f'<rect x="{x + w - 3}" y="{top}" width="3" height="{sill - top}" fill="{c["stone_shade"]}"/>')
        s.add(f'<rect x="{x - .5}" y="{top - 1}" width="{w + 1}" height="1.4" fill="{c["stone_shade"]}"/>')
        if kind == "dome":
            s.add(f'<path d="M{x + 3} {top - 1}a{w / 2 - 3} {w / 2 - 4} 0 0 1 {w - 6} 0z" fill="{c["stone_shade"]}"/>'
                  f'<path d="M{x + w / 2} {top - w / 2 + 3}v-3" stroke="{c["stone_shade"]}" stroke-width=".8"/>')
        for row in range(2):
            for col in range(2):
                wx = x + 3 + col * (w - 9) / 1 if w > 14 else x + 3 + col * 5
                wx = x + 3 + col * (w - 8)
                wy = top + 3 + row * 6
                if wy > sill - 4:
                    continue
                arch = f'M{fmt(wx)} {wy + 4}v-2.6a1.2 1.2 0 0 1 2.4 0v2.6z'
                if night:
                    k = order[n % len(order)]
                    pre = n % 5 == 0
                    cls = "hv-lit" if pre else "hv-city"
                    s.add(f'<path d="{arch}" fill="{c["stone_win"]}"/>')
                    s.add(f'<path class="{cls}" style="--hv-city:{k}" d="{arch}" fill="{c["roof_win"]}"/>')
                else:
                    s.add(f'<path d="{arch}" fill="{c["stone_win"]}" opacity=".8"/>')
                n += 1


def dust(s: Svg):
    """Dust drifting in the afternoon sunbeam."""
    pts = [(300, 70), (318, 86), (334, 60), (352, 96), (366, 78), (384, 104), (402, 88), (330, 108)]
    for i, (x, y) in enumerate(pts):
        s.add(f'<circle class="hv-mote" style="--hv-mote:{i}" cx="{x}" cy="{y}" r="{.9 if i % 2 else 1.3}" fill="#FFF6E4"/>')


def cast_shadows(s: Svg, c):
    """Candlelight throws big, wavering shadows of the tower and cup onto the wall."""
    base = TOP_Y
    tower = (f"M314 {base}V64H306l12 -30 12 30H322V{base}Z")
    cupd = (f"M432 {base}h18l-6 -4V74c10 -2 13 -10 14 -28H424c1 18 4 26 14 28v25Z")
    s.add(f'<g class="hv-cast" style="--hv-cast:0"><path d="{tower}" fill="{c["shadow"]}" opacity=".45"/></g>')
    s.add(f'<g class="hv-cast" style="--hv-cast:1"><path d="{cupd}" fill="{c["shadow"]}" opacity=".45"/></g>')


def table_folds(s: Svg, c):
    pf = s.id("folds")
    s.defs.append(
        f'<linearGradient id="{pf}-g" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".16"/>'
        f'<stop offset=".5" stop-color="#FFF" stop-opacity=".07"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>'
        f'<pattern id="{pf}" x="0" y="{EDGE_Y}" width="46" height="40" patternUnits="userSpaceOnUse"><rect width="46" height="40" fill="url(#{pf}-g)"/></pattern>')
    s.add(f'<rect x="{FAR_L}" y="{EDGE_Y + 1.4}" width="{FAR_R - FAR_L}" height="{150 - EDGE_Y}" fill="url(#{pf})"/>')


def night_dark(s: Svg, c):
    """The room is dim for Havdalah: darkness gathers away from the candle."""
    s.rad("dark", [(0, c["shadow"], 0), (.35, c["shadow"], .05), (1, c["shadow"], .7)], cx=.5, cy=.4, r=.6)
    s.add(f'<rect x="-120" y="0" width="960" height="150" fill="{s.ref("dark")}" transform="translate({CX - 360} 0)"/>')


def sunbeam(s: Svg):
    """Afternoon light through the window, falling across the table."""
    s.lin("beam", [(0, "#FFF6E4", .5), (1, "#FFF6E4", 0)], x1=0, y1=0, x2=.6, y2=1)
    s.add(f'<path class="hv-beam" d="M{WIN_L + 30} {WIN_TOP + 10}L{WIN_R} {WIN_TOP + 10}L440 {EDGE_Y}L290 {EDGE_Y}Z" fill="{s.ref("beam")}" style="mix-blend-mode:soft-light"/>')
    s.add(f'<path class="hv-beam" d="M{WIN_L + 30} {WIN_TOP + 10}L{WIN_R} {WIN_TOP + 10}L440 {EDGE_Y}L290 {EDGE_Y}Z" fill="{s.ref("beam")}" opacity=".45"/>')


def cabinet(s: Svg, c, night: bool):
    """A glass-fronted cabinet where the Havdalah set is kept during the week.
    At night its doors open and the pieces leave the shelves."""
    l, r, top = CAB_L, CAB_R, CAB_TOP
    ln = c["line"]
    w = r - l
    s.lin("wood", [(0, c["wood_dark"]), (.3, c["wood_hi"]), (1, c["wood"])], x2=1, y2=0)
    s.add(f'<rect x="{l}" y="{top}" width="{w}" height="{TOP_Y - top + 2}" fill="{s.ref("wood")}" stroke="{ln}" stroke-width=".9"/>')
    # Crown moulding.
    s.add(f'<path d="M{l - 5} {top}h{w + 10}l-3 -4h{-(w + 4)}z" fill="{c["wood_hi"]}" stroke="{ln}" stroke-width=".8" stroke-linejoin="round"/>')
    s.add(f'<rect x="{l - 6}" y="{top - 7}" width="{w + 12}" height="3.4" rx="1" fill="{c["wood"]}" stroke="{ln}" stroke-width=".8"/>')
    s.add(f'<path d="M{l - 4} {top + 1.2}H{r + 4}" stroke="{c["trim"]}" stroke-width=".9"/>')
    il, ir, it, ib = l + 5, r - 5, top + 5, TOP_Y
    s.add(f'<rect x="{il}" y="{it}" width="{ir - il}" height="{ib - it}" fill="{c["cab_back"]}"/>')
    shelf1 = 60
    s.add(f'<rect x="{il}" y="{shelf1}" width="{ir - il}" height="3" fill="{c["wood_hi"]}" stroke="{ln}" stroke-width=".6"/>')
    # The set on the shelves: tower, candle and cup on top; the tray below.
    k = .6
    shelf = '<g class="hv-shelf" style="--hv-shelf:{i}" transform="translate({tx} {ty}) scale({k})">'
    def put(i, x_from, x_to, y_to, draw):
        s.add(shelf.format(i=i, tx=fmt(x_to - k * x_from), ty=fmt(y_to - k * TABLE_Y), k=k))
        draw()
        s.add('</g>')
    put(0, 316, 470, shelf1 + .6, lambda: spice_tower(s, c, 316, False))
    put(1, CX, 496, shelf1 + .6, lambda: candle(s, c, False))
    put(2, 404, 521, shelf1 + .6, lambda: cup(s, c, 404, False))
    s.add(f'<g class="hv-shelf" style="--hv-shelf:3">'
          f'<ellipse cx="490" cy="84" rx="22" ry="12" fill="{c["silver_dark"]}" stroke="{ln}" stroke-width=".8"/>'
          f'<ellipse cx="490" cy="83.6" rx="20.4" ry="10.8" fill="{s.ref("tray")}"/>'
          f'<ellipse cx="490" cy="84" rx="15.6" ry="7.8" fill="none" stroke="{c["silver_dark"]}" stroke-width=".6"/>'
          f'<path d="M481 78.4q5 -3 12 -2" stroke="{c["silver_hi"]}" stroke-width="1.2" fill="none" stroke-linecap="round"/></g>')
    s.add(f'<g class="hv-shelf" style="--hv-shelf:4">'
          f'<rect x="515" y="91" width="11" height="7" rx=".8" fill="{c["match_box"]}" stroke="{ln}" stroke-width=".6"/>'
          f'<rect x="515" y="94" width="11" height="1.6" fill="{c["match"]}"/></g>')
    # Two glass doors; at night they swing open on their outer hinges.
    mid = (il + ir) / 2
    for side, (x0, x1) in ((-1, (il, mid)), (1, (mid, ir))):
        dw = x1 - x0
        s.add(f'<g class="hv-door" data-hv-door="{"left" if side < 0 else "right"}">')
        s.add(f'<rect x="{x0}" y="{it}" width="{dw}" height="{ib - it}" fill="{c["glass"]}" fill-opacity=".1" stroke="{c["wood"]}" stroke-width="3"/>')
        s.add(f'<rect x="{x0}" y="{it}" width="{dw}" height="{ib - it}" fill="none" stroke="{ln}" stroke-width=".7"/>')
        s.add(f'<path d="M{x0 + 6} {it + 30}l{fmt(dw * .45)} -22M{x0 + 6} {it + 40}l{fmt(dw * .3)} -14" stroke="#FFFFFF" stroke-width="1.6" opacity=".45" stroke-linecap="round"/>')
        knob = x1 - 3 if side < 0 else x0 + 3
        s.add(f'<circle cx="{knob}" cy="{shelf1 + 6}" r="1.4" fill="{c["trim"]}" stroke="{ln}" stroke-width=".4"/>')
        s.add('</g>')


def open_book(s: Svg, c, x: float):
    """Shabbos afternoon learning: an open sefer and reading glasses."""
    ln = c["line"]
    y = TABLE_Y
    shadow(s, c, x, y + 3.6, 30, 2.4, .3)
    s.add(f'<path d="M{x - 28} {y + 2}L{x - 25} {y - 7}L{x} {y - 6}L{x + 25} {y - 7}L{x + 28} {y + 2}L{x} {y + 3}Z" fill="{c["book"]}" stroke="{ln}" stroke-width=".7"/>')
    s.add(f'<path d="M{x} {y + 1}C{x - 8} {y - 2} {x - 18} {y - 1} {x - 26} {y}L{x - 23} {y - 8}C{x - 16} {y - 9} {x - 7} {y - 10} {x} {y - 7}Z" fill="{c["page"]}" stroke="{ln}" stroke-width=".6"/>')
    s.add(f'<path d="M{x} {y + 1}C{x + 8} {y - 2} {x + 18} {y - 1} {x + 26} {y}L{x + 23} {y - 8}C{x + 16} {y - 9} {x + 7} {y - 10} {x} {y - 7}Z" fill="{c["page"]}" stroke="{ln}" stroke-width=".6"/>')
    for k in range(4):
        yy = y - 6 + k * 1.7
        s.add(f'<path d="M{x - 20 + k * .4} {yy}h16M{x + 4} {yy}h{16 - k * .4}" stroke="{c["frame_hi"]}" stroke-width=".6" opacity=".7"/>')
    s.add(f'<path d="M{x} {y - 7}V{y + 1}" stroke="{ln}" stroke-width=".5"/>')
    # Glasses resting beside it.
    gx, gy = x + 34, y + 2
    s.add(f'<g fill="none" stroke="{ln}" stroke-width=".8"><ellipse cx="{gx}" cy="{gy}" rx="3.6" ry="2"/><ellipse cx="{gx + 9}" cy="{gy}" rx="3.6" ry="2"/>'
          f'<path d="M{gx + 3.6} {gy - .4}q.9 -.9 1.8 0M{gx - 3.6} {gy}l-4 -2M{gx + 12.6} {gy}l4 -2"/></g>')


def siddur(s: Svg, c, x: float):
    """A small siddur, opened to Havdalah, beside the spice tower."""
    ln = c["line"]
    y = TABLE_Y + 3
    shadow(s, c, x, y + 2.6, 20, 1.8, .32)
    s.add(f'<path d="M{x - 18} {y + 1.4}L{x - 16} {y - 5}L{x} {y - 4.4}L{x + 16} {y - 5}L{x + 18} {y + 1.4}L{x} {y + 2}Z" fill="{c["book"]}" stroke="{ln}" stroke-width=".7"/>')
    s.add(f'<path d="M{x - 17} {y + .4}H{x + 17}" stroke="{c["trim"]}" stroke-width=".7"/>')
    for side in (-1, 1):
        s.add(f'<path d="M{x} {y + .6}C{x + side * 5} {y - 1.6} {x + side * 11} {y - 1} {x + side * 16.5} {y - .2}L{x + side * 14.6} {y - 6}'
              f'C{x + side * 10} {y - 6.8} {x + side * 4.6} {y - 7.4} {x} {y - 5.2}Z" fill="{c["page"]}" stroke="{ln}" stroke-width=".55"/>')
        for k in range(3):
            yy = y - 4.4 + k * 1.5
            x0 = x + side * 3 if side > 0 else x - 13.4 + k * .3
            s.add(f'<path d="M{fmt(x0)} {fmt(yy)}h{fmt(10.4 - k * .3)}" stroke="{c["frame"]}" stroke-width=".55" stroke-dasharray="2.2 .8" opacity=".75"/>')
    # Ribbon marker and the heading of the page in gold.
    s.add(f'<path d="M{x - 9} {y - 6.4}h6" stroke="{c["trim"]}" stroke-width=".9"/>')
    s.add(f'<path d="M{x + .4} {y - 5}V{y + 4}l1.2 -1.2 1 1.4" stroke="{c["wine_hi"]}" stroke-width=".9" fill="none" stroke-linejoin="round"/>')
    s.add(f'<path d="M{x} {y - 5.2}V{y + .6}" stroke="{ln}" stroke-width=".45"/>')


def teacup(s: Svg, c, x: float):
    ln = c["line"]
    y = TABLE_Y + 1
    shadow(s, c, x, y + 2, 11, 1.8, .28)
    s.add(f'<ellipse cx="{x}" cy="{y}" rx="10" ry="2.4" fill="{c["cup_china"]}" stroke="{ln}" stroke-width=".7"/>')
    s.add(f'<path d="M{x - 6.5} {y - 10}H{x + 6.5}Q{x + 6} {y - 1} {x} {y - 1}Q{x - 6} {y - 1} {x - 6.5} {y - 10}Z" fill="{c["cup_china"]}" stroke="{ln}" stroke-width=".7"/>')
    s.add(f'<path d="M{x + 6.2} {y - 8}q4 0 3 3.4t-4 1.6" fill="none" stroke="{ln}" stroke-width=".8"/>')
    s.add(f'<ellipse cx="{x}" cy="{y - 10}" rx="6.5" ry="1.3" fill="{c["tea"]}" stroke="{ln}" stroke-width=".6"/>')
    s.add(f'<path d="M{x - 5} {y - 6}h10" stroke="{c["trim"]}" stroke-width=".8"/>')
    for i, dx in enumerate((-2, 2)):
        s.add(f'<path class="hv-tea" style="--hv-tea:{i}" d="M{x + dx} {y - 13}c-2 -3 2 -5 0 -8" fill="none" stroke="#FFFFFF" stroke-width="1" stroke-linecap="round" opacity=".8"/>')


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
    s.rad("glow", [(0, "#F9A26F", .6), (.4, "#F58B63", .22), (1, "#F58B63", 0)])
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
    s.lin("tray", [(0, c["silver_hi"]), (.5, c["silver"]), (1, c["silver_dark"])])
    wall(s, c)
    painting(s, c, night)
    clock(s, c, night)
    warm_window_light(s, c, night)
    window(s, c, night)
    cabinet(s, c, night)
    if night:
        cast_shadows(s, c)
    table(s, c)
    table_folds(s, c)
    if night:
        # The sefer is closed and put aside; the set is brought from the cabinet,
        # one piece at a time.
        books(s, c, 186)
        steps = [lambda: tray(s, c), lambda: spice_tower(s, c, 321, True), lambda: candle(s, c, True),
                 lambda: cup(s, c, 401, True), lambda: matches(s, c, 429, True),
                 lambda: siddur(s, c, 279)]
        for i, draw in enumerate(steps):
            s.add(f'<g class="hv-place" style="--hv-place:{i}">')
            draw()
            s.add('</g>')
        night_dark(s, c)
        room_glow(s)
    else:
        sunbeam(s)
        dust(s)
        open_book(s, c, 360)
        teacup(s, c, 424)
    vignette(s, c, .35 if night else .12)
    return s.render()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for mode in ("day", "night"):
        path = OUT / f"havdalah-{mode}.svg"
        path.write_text(build(mode))
        print(f"wrote {path.relative_to(ROOT)} ({path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
