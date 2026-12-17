#!/usr/bin/env python3
"""Challah theme header: a Friday kitchen, drawn as two SVG panoramas.

Day:   morning light through an arched window, two braided loaves of raw dough
       on a floured board, flour dust drifting in the sunbeam, the oven still off.
Night: the same counter after baking: two glossy golden challahs with sesame,
       steam rising, the oven window glowing, stars over the rooftops.

The component (src/components/layout/challah-scene.tsx) cross-fades the two
layers and app/challah-scene.css animates the pieces tagged with cs-* classes.

Run:  python3 scripts/themes/challah-kitchen.py
Writes public/themes/challah-day.svg and public/themes/challah-night.svg.

The art is drawn on a 720 x 150 canvas centred on x = 360. The header widens
the viewBox on wide screens, so the wall, tiles and counter run far past both
edges; anything important sits between x = 40 and x = 680.
"""
from __future__ import annotations

import math
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "themes"

FAR_L, FAR_R = -2200, 2920  # wall/counter extent for very wide headers
COUNTER_Y = 106             # top of the counter surface

PALETTES = {
    "day": dict(
        wall_top="#F8EEDC", wall_bot="#EFDDBF",
        tile="#FBF5EA", tile_line="#E6D6BC", tile_motif="#6F95B5", tile_motif2="#D9A45B",
        counter_top="#E2BC86", counter_edge="#B98B55", cab="#C79B66", cab_dark="#A97A45", cab_line="#9C6E3E",
        frame="#FFFDF8", frame_shadow="#D9C7A8", sill="#F3E6CF",
        sky_top="#9ED3EE", sky_bot="#FCE8C6",
        roofs="#EAD3A8", roofs_dark="#D7BC8E", lit_window=None,
        board="#DDB47C", board_edge="#B88A52", flour="#FFFDF7",
        loaf_a="#FCEFD2", loaf_b="#F1D6A6", loaf_c="#DDB884", loaf_line="#D2AC77",
        sack="#D9BF92", sack_dark="#B99A68", sack_tie="#8A6A43",
        bowl="#5E89AE", bowl_dark="#3F6A8F", bowl_rim="#8DB3D2",
        pin="#E0B77E", pin_dark="#B98A50",
        egg="#FFF6E8", egg_shade="#EAD8BC", eggbowl="#F6EFE4", eggbowl_dark="#D7C8B0", yolk="#F7C64C",
        oven="#F3E7D1", oven_dark="#D6C3A3", oven_trim="#8C7357", knob="#5B4A3A",
        oven_glass_a="#4A3D35", oven_glass_b="#2F2622",
        pan="#C98450", pan_dark="#9E5F33",
        plant="#7FA466", plant_dark="#5D8249", pot="#C9764B",
    ),
    "night": dict(
        wall_top="#2C211C", wall_bot="#3A2B22",
        tile="#45372E", tile_line="#382C25", tile_motif="#6C819A", tile_motif2="#9C7445",
        counter_top="#7A5636", counter_edge="#553A24", cab="#5C412A", cab_dark="#47321F", cab_line="#3B2918",
        frame="#8C7B68", frame_shadow="#5E5040", sill="#6E5E4D",
        sky_top="#0F1C38", sky_bot="#2E3B60",
        roofs="#24263C", roofs_dark="#1B1C2E", lit_window="#F6C46A",
        board="#8A6440", board_edge="#634529", flour="#C9B9A0",
        loaf_a="#F6C26E", loaf_b="#D7893D", loaf_c="#9C531F", loaf_line="#7E3F17",
        sack="#7A6447", sack_dark="#5D4B33", sack_tie="#3E2F1E",
        bowl="#3F5D79", bowl_dark="#2C445C", bowl_rim="#5E7F9C",
        pin="#8C6A44", pin_dark="#6B4E2F",
        egg="#BFAE96", egg_shade="#9E8D75", eggbowl="#A69882", eggbowl_dark="#7F725F", yolk="#C99A3A",
        oven="#57483D", oven_dark="#40342C", oven_trim="#B39A78", knob="#2A211B",
        oven_glass_a="#FFC45E", oven_glass_b="#E2611E",
        pan="#8F5A35", pan_dark="#6B4024",
        plant="#4E6A45", plant_dark="#3A5134", pot="#83503A",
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

    def lin(self, name, stops, x1=0, y1=0, x2=0, y2=1):
        st = "".join(f'<stop offset="{fmt(o)}" stop-color="{c}"{f" stop-opacity={chr(34)}{fmt(a)}{chr(34)}" if a is not None else ""}/>'
                     for o, c, a in [(s + (None,))[:3] for s in stops])
        self.defs.append(f'<linearGradient id="{self.id(name)}" x1="{fmt(x1)}" y1="{fmt(y1)}" x2="{fmt(x2)}" y2="{fmt(y2)}">{st}</linearGradient>')

    def rad(self, name, stops, cx=.5, cy=.5, r=.5, fx=None, fy=None):
        st = "".join(f'<stop offset="{fmt(o)}" stop-color="{c}"{f" stop-opacity={chr(34)}{fmt(a)}{chr(34)}" if a is not None else ""}/>'
                     for o, c, a in [(s + (None,))[:3] for s in stops])
        f = f' fx="{fmt(fx)}" fy="{fmt(fy)}"' if fx is not None else ""
        self.defs.append(f'<radialGradient id="{self.id(name)}" cx="{fmt(cx)}" cy="{fmt(cy)}" r="{fmt(r)}"{f}>{st}</radialGradient>')

    def add(self, s: str):
        self.body.append(s)

    def render(self, view="0 0 720 150") -> str:
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" preserveAspectRatio="xMidYMid slice">'
                f'<defs>{"".join(self.defs)}</defs>{"".join(self.body)}</svg>\n')


# ── pieces ──────────────────────────────────────────────────────────────────

def wall_and_tiles(s: Svg, c):
    s.lin("wall", [(0, c["wall_top"]), (1, c["wall_bot"])])
    s.add(f'<rect x="{FAR_L}" y="0" width="{FAR_R - FAR_L}" height="150" fill="{s.ref("wall")}"/>')
    # Backsplash: a band of painted tiles behind the counter.
    top, size = 80, 13
    s.add(f'<rect x="{FAR_L}" y="{top}" width="{FAR_R - FAR_L}" height="{COUNTER_Y - top}" fill="{c["tile"]}"/>')
    pat = s.id("tilepat")
    m1, m2 = c["tile_motif"], c["tile_motif2"]
    s.defs.append(
        f'<pattern id="{pat}" x="0" y="{top}" width="{size}" height="{size}" patternUnits="userSpaceOnUse">'
        f'<rect width="{size}" height="{size}" fill="none" stroke="{c["tile_line"]}" stroke-width=".8"/>'
        f'<path d="M{size/2} 2.6 L{size-2.6} {size/2} L{size/2} {size-2.6} L2.6 {size/2}Z" fill="none" stroke="{m1}" stroke-width=".9" opacity=".75"/>'
        f'<circle cx="{size/2}" cy="{size/2}" r="1.3" fill="{m2}" opacity=".85"/>'
        f'<path d="M0 0h1.6M0 0v1.6M{size} 0h-1.6M{size} 0v1.6M0 {size}h1.6M0 {size}v-1.6M{size} {size}h-1.6M{size} {size}v-1.6" stroke="{m1}" stroke-width=".9" opacity=".6"/>'
        f'</pattern>')
    s.add(f'<rect x="{FAR_L}" y="{top}" width="{FAR_R - FAR_L}" height="{COUNTER_Y - top}" fill="url(#{pat})"/>')
    # Soft shadow line where the tiles meet the plaster.
    s.add(f'<rect x="{FAR_L}" y="{top - 1.2}" width="{FAR_R - FAR_L}" height="1.2" fill="{c["tile_line"]}" opacity=".9"/>')


def counter(s: Svg, c):
    s.lin("cab", [(0, c["cab"]), (1, c["cab_dark"])])
    s.add(f'<rect x="{FAR_L}" y="{COUNTER_Y + 6}" width="{FAR_R - FAR_L}" height="{150 - COUNTER_Y - 6}" fill="{s.ref("cab")}"/>')
    # Cabinet doors every 92 units, centred on the board.
    for i in range(-26, 34):
        x = 360 - 46 + i * 92
        s.add(f'<rect x="{fmt(x + 5)}" y="{COUNTER_Y + 13}" width="82" height="40" rx="2.5" fill="none" stroke="{c["cab_line"]}" stroke-width="1.1" opacity=".7"/>')
        s.add(f'<rect x="{fmt(x + 42)}" y="{COUNTER_Y + 17}" width="8" height="2.2" rx="1.1" fill="{c["oven_trim"]}" opacity=".8"/>')
    s.add(f'<rect x="{FAR_L}" y="{COUNTER_Y}" width="{FAR_R - FAR_L}" height="4" fill="{c["counter_top"]}"/>')
    s.add(f'<rect x="{FAR_L}" y="{COUNTER_Y + 4}" width="{FAR_R - FAR_L}" height="2.6" fill="{c["counter_edge"]}"/>')
    s.add(f'<rect x="{FAR_L}" y="{COUNTER_Y + 6.6}" width="{FAR_R - FAR_L}" height="2" fill="#000" opacity=".12"/>')


def window(s: Svg, c, night: bool, rng: random.Random):
    x0, x1, top, bot = 296, 424, 10, 74
    cx, r = (x0 + x1) / 2, (x1 - x0) / 2
    arch_y = top + r * .62
    path = (f"M{x0} {bot} V{fmt(arch_y)} A{fmt(r)} {fmt(r * .62)} 0 0 1 {x1} {fmt(arch_y)} V{bot} Z")
    clip = s.id("winclip")
    s.defs.append(f'<clipPath id="{clip}"><path d="{path}"/></clipPath>')
    s.lin("sky", [(0, c["sky_top"]), (1, c["sky_bot"])])
    # Outer frame and its shadow on the wall.
    s.add(f'<path d="{path}" transform="translate(2.5 2.5)" fill="#000" opacity=".08"/>')
    s.add(f'<path d="{path}" fill="none" stroke="{c["frame"]}" stroke-width="9" stroke-linejoin="round"/>')
    s.add(f'<g clip-path="url(#{clip})">')
    s.add(f'<rect x="{x0}" y="{top}" width="{x1 - x0}" height="{bot - top}" fill="{s.ref("sky")}"/>')
    if night:
        for _ in range(16):
            sx, sy = rng.uniform(x0 + 4, x1 - 4), rng.uniform(top + 4, 52)
            s.add(f'<circle class="cs-twinkle" style="animation-delay:{fmt(rng.uniform(0, 4))}s" cx="{fmt(sx)}" cy="{fmt(sy)}" r="{fmt(rng.uniform(.45, 1.05))}" fill="#FFF6DA"/>')
        s.rad("moonglow", [(0, "#FFF4D2", .55), (1, "#FFF4D2", 0)])
        s.add('<g class="cs-celestial" data-cs-body="moon">'
              f'<circle cx="338" cy="34" r="17" fill="{s.ref("moonglow")}"/>'
              '<circle cx="338" cy="34" r="8.5" fill="#FFF3CF"/>'
              f'<circle cx="342.5" cy="31" r="7.6" fill="{c["sky_top"]}"/>'
              '</g>')
    else:
        s.rad("sunglow", [(0, "#FFF7D6", .95), (.45, "#FFE9A6", .5), (1, "#FFE9A6", 0)])
        s.add('<g class="cs-celestial" data-cs-body="sun">'
              f'<circle cx="388" cy="40" r="22" fill="{s.ref("sunglow")}"/>'
              '<circle cx="388" cy="40" r="9" fill="#FFF3C4"/>'
              '</g>')
        # A couple of soft clouds.
        for (ex, ey, w) in ((326, 30, 15), (340, 27, 10), (412, 22, 9)):
            s.add(f'<ellipse cx="{ex}" cy="{ey}" rx="{w}" ry="{fmt(w * .38)}" fill="#FFFFFF" opacity=".75"/>')
    # Jerusalem-stone rooftops and a dome.
    roofs = "M296 74 V60 H310 V55 H322 V62 H333 V52 L340 47 L347 52 V64 H356 V58 H368 V63 H380 V54 H392 V60 H404 V50 H414 V60 H424 V74 Z"
    s.add(f'<path d="{roofs}" fill="{c["roofs"]}"/>')
    s.add(f'<path d="M384 54 a9 8 0 0 1 18 0 Z" fill="{c["roofs_dark"]}"/>')
    s.add(f'<rect x="392.3" y="42" width="1.4" height="5" fill="{c["roofs_dark"]}"/>')
    s.add(f'<path d="M296 74 V68 H424 V74Z" fill="{c["roofs_dark"]}" opacity=".6"/>')
    if c["lit_window"]:
        for (wx, wy) in ((315, 63), (337, 57), (359, 66), (371, 66), (408, 63), (318, 67)):
            s.add(f'<rect class="cs-lit" style="animation-delay:{fmt(rng.uniform(0, 3))}s" x="{wx}" y="{wy}" width="2.4" height="3" fill="{c["lit_window"]}"/>')
    s.add('</g>')
    # Inner frame: mullions and the sill.
    s.add(f'<path d="{path}" fill="none" stroke="{c["frame"]}" stroke-width="4"/>')
    s.add(f'<path d="M{cx} {fmt(top + 1)} V{bot} M{x0} 47 H{x1}" stroke="{c["frame"]}" stroke-width="2.6"/>')
    s.add(f'<rect x="{x0 - 10}" y="{bot}" width="{x1 - x0 + 20}" height="5" rx="1.5" fill="{c["sill"]}"/>')
    s.add(f'<rect x="{x0 - 10}" y="{bot + 5}" width="{x1 - x0 + 20}" height="1.6" fill="{c["frame_shadow"]}"/>')
    # Herb pot on the sill.
    s.add(f'<path d="M403 {bot} l1.5 -7 h9 l1.5 7 Z" fill="{c["pot"]}"/>')
    for a in (-35, -15, 5, 25, 45):
        rad = math.radians(a - 90)
        s.add(f'<ellipse cx="{fmt(409 + 6 * math.cos(rad))}" cy="{fmt(bot - 8 + 5 * math.sin(rad))}" rx="2.4" ry="4.4" transform="rotate({a} {fmt(409 + 6 * math.cos(rad))} {fmt(bot - 8 + 5 * math.sin(rad))})" fill="{c["plant"] if a % 2 else c["plant_dark"]}"/>')


def sunbeam(s: Svg, rng: random.Random):
    s.lin("beam", [(0, "#FFF8E2", .75), (1, "#FFF8E2", 0)])
    s.add(f'<path class="cs-beam" d="M304 74 H416 L470 {COUNTER_Y} H262 Z" fill="{s.ref("beam")}"/>')
    for i in range(22):
        t = rng.random()
        y = 76 + t * (COUNTER_Y - 80)
        half = 56 + t * 48
        x = 360 + rng.uniform(-half, half) * .9
        s.add(f'<circle class="cs-dust" style="animation-delay:-{fmt(rng.uniform(0, 9))}s;animation-duration:{fmt(rng.uniform(7, 11))}s" '
              f'cx="{fmt(x)}" cy="{fmt(y)}" r="{fmt(rng.uniform(.45, 1.1))}" fill="#FFFFFF" opacity=".9"/>')


def braid(s: Svg, c, x0: float, x1: float, base: float, baked: bool, rng: random.Random, name: str):
    """A plaited loaf seen from the side, sitting on y = base.

    The loaf is a low dome; on top of it two rows of plaits lean in opposite
    directions, like a herringbone, which is how a braid reads at this size.
    """
    s.lin(f"{name}-dough", [(0, c["loaf_a"]), (.5, c["loaf_b"]), (1, c["loaf_c"])])
    s.lin(f"{name}-body", [(0, c["loaf_b"]), (1, c["loaf_c"])])
    width = x1 - x0
    cx = (x0 + x1) / 2
    H = 21
    parts = [f'<ellipse cx="{fmt(cx)}" cy="{fmt(base + .8)}" rx="{fmt(width / 2 + 3)}" ry="2.6" fill="#000" opacity=".2"/>']
    # Body: a dome with rounded, tapering ends.
    body = (f"M{fmt(x0)} {fmt(base)} C{fmt(x0 - 1)} {fmt(base - H * .55)} {fmt(x0 + width * .16)} {fmt(base - H)} {fmt(cx)} {fmt(base - H)} "
            f"C{fmt(x1 - width * .16)} {fmt(base - H)} {fmt(x1 + 1)} {fmt(base - H * .55)} {fmt(x1)} {fmt(base)} Z")
    parts.append(f'<path d="{body}" fill="{s.ref(f"{name}-body")}"/>')
    n = 6
    step = (width - 14) / n
    def lobe(x, y, rx, ry, ang):
        out = [f'<ellipse cx="{fmt(x)}" cy="{fmt(y)}" rx="{fmt(rx)}" ry="{fmt(ry)}" transform="rotate({ang} {fmt(x)} {fmt(y)})" '
               f'fill="{s.ref(f"{name}-dough")}" stroke="{c["loaf_line"]}" stroke-width=".8"/>']
        if baked:
            out.append(f'<ellipse cx="{fmt(x - 1)}" cy="{fmt(y - ry * .35)}" rx="{fmt(rx * .55)}" ry="{fmt(ry * .28)}" '
                       f'transform="rotate({ang} {fmt(x)} {fmt(y)})" fill="#FFF6DE" opacity=".5"/>')
            for _ in range(3):
                sx = x + rng.uniform(-rx * .55, rx * .55)
                sy = y + rng.uniform(-ry * .6, ry * .2)
                out.append(f'<ellipse cx="{fmt(sx)}" cy="{fmt(sy)}" rx="1" ry=".55" transform="rotate({rng.randint(-60, 60)} {fmt(sx)} {fmt(sy)})" fill="#FFF3D9"/>')
        else:
            out.append(f'<ellipse cx="{fmt(x - 1)}" cy="{fmt(y - ry * .4)}" rx="{fmt(rx * .5)}" ry="{fmt(ry * .25)}" '
                       f'transform="rotate({ang} {fmt(x)} {fmt(y)})" fill="#FFFFFF" opacity=".35"/>')
        return out
    # Lower row leans left, upper row leans right; each overlaps the previous.
    for i in range(n):
        t = (i + .5) / n
        taper = .62 + .38 * math.sin(math.pi * t)
        x = x0 + 7 + (i + .5) * step
        parts += lobe(x, base - 7.5 * taper - 1, step * .8, 6.6 * taper, -32)
    for i in range(n - 1):
        t = (i + 1) / n
        taper = .62 + .38 * math.sin(math.pi * t)
        x = x0 + 7 + (i + 1) * step
        parts += lobe(x, base - 17.5 * taper - 1.5, step * .76, 7 * taper, 32)
    # Small knot at each end where the strands are pinched together.
    for ex, a in ((x0 + 5, -20), (x1 - 5, 20)):
        parts += lobe(ex, base - 5.5, 5.2, 3.6, a)
    return parts


def board(s: Svg, c, rng: random.Random, night: bool):
    x0, x1 = 238, 482
    s.lin("board", [(0, c["board"]), (1, c["board_edge"])])
    s.add(f'<rect x="{x0}" y="{COUNTER_Y - 5}" width="{x1 - x0}" height="6.5" rx="2.2" fill="{s.ref("board")}"/>')
    s.add(f'<rect x="{x0}" y="{COUNTER_Y - 5}" width="{x1 - x0}" height="1.3" rx=".65" fill="#FFFFFF" opacity=".25"/>')
    s.add(f'<circle cx="{x1 - 7}" cy="{COUNTER_Y - 1.8}" r="1.4" fill="{c["board_edge"]}"/>')
    # Flour dusted across the board (left from the day's work at night too).
    for _ in range(26 if not night else 10):
        fx = rng.uniform(x0 + 6, x1 - 6)
        s.add(f'<ellipse cx="{fmt(fx)}" cy="{fmt(COUNTER_Y - 4.6 + rng.uniform(0, .6))}" rx="{fmt(rng.uniform(1.5, 5))}" ry=".55" fill="{c["flour"]}" opacity="{fmt(rng.uniform(.4, .85))}"/>')


def loaves(s: Svg, c, rng: random.Random, baked: bool):
    base = COUNTER_Y - 4.6
    a = braid(s, c, 248, 356, base, baked, rng, "la")
    b = braid(s, c, 364, 472, base, baked, rng, "lb")
    cls = ' class="cs-rise"' if baked else ' class="cs-proof"'
    s.add(f'<g{cls}>{"".join(a)}{"".join(b)}</g>')


def steam(s: Svg):
    for i, x in enumerate((284, 320, 400, 436)):
        d = f"M{x} 80 c-3 -4 3 -7 0 -11 c-3 -4 3 -7 0 -11"
        s.add(f'<path class="cs-steam" style="animation-delay:{fmt(i * .9)}s" d="{d}" fill="none" stroke="#FFF1DC" stroke-width="2" stroke-linecap="round" opacity=".5"/>')


def left_props(s: Svg, c, rng: random.Random, night: bool):
    y = COUNTER_Y
    # Flour sack.
    s.lin("sack", [(0, c["sack"]), (1, c["sack_dark"])], 0, 0, 1, 0)
    s.add(f'<path d="M78 {y} C72 {y - 10} 74 {y - 26} 84 {y - 32} L86 {y - 36} H112 L114 {y - 32} C124 {y - 26} 126 {y - 10} 120 {y} Z" fill="{s.ref("sack")}"/>')
    s.add(f'<path d="M84 {y - 33} H114" stroke="{c["sack_tie"]}" stroke-width="2.2" stroke-linecap="round"/>')
    s.add(f'<path d="M88 {y - 36} q11 -7 22 0" fill="{c["flour"]}" opacity=".95"/>')
    s.add(f'<path d="M90 {y - 20} h18 M92 {y - 15} h14" stroke="{c["sack_tie"]}" stroke-width="1.2" stroke-linecap="round" opacity=".6"/>')
    s.add(f'<path d="M96 {y - 27} l3 -3 l3 3 l-3 3Z" fill="{c["sack_tie"]}" opacity=".55"/>')
    # Mixing bowl with a heap of flour (by day) or a towel over rising dough (at night).
    s.lin("bowl", [(0, c["bowl"]), (1, c["bowl_dark"])])
    s.add(f'<path d="M140 {y - 20} H206 C204 {y - 6} 194 {y} 173 {y} C152 {y} 142 {y - 6} 140 {y - 20} Z" fill="{s.ref("bowl")}"/>')
    s.add(f'<rect x="138" y="{y - 22}" width="70" height="3.4" rx="1.7" fill="{c["bowl_rim"]}"/>')
    for k in range(5):
        s.add(f'<circle cx="{150 + k * 11.5}" cy="{y - 11}" r="1.5" fill="#FFFFFF" opacity=".35"/>')
    if night:
        s.add(f'<path d="M140 {y - 22} C150 {y - 33} 196 {y - 33} 206 {y - 22} L210 {y - 12} L203 {y - 19} L199 {y - 11} L193 {y - 20} Z" fill="#E9DCC6"/>')
        s.add(f'<path d="M150 {y - 27} H198" stroke="#B5473F" stroke-width="1.4" opacity=".8"/>')
        s.add(f'<path d="M147 {y - 24.5} H201" stroke="#B5473F" stroke-width="1" opacity=".6"/>')
    else:
        s.add(f'<path d="M146 {y - 22} C154 {y - 32} 166 {y - 36} 175 {y - 34} C186 {y - 33} 197 {y - 28} 202 {y - 22} Z" fill="{c["flour"]}"/>')
        s.add(f'<path d="M158 {y - 26} q8 -6 16 -3" fill="none" stroke="#E9DCC6" stroke-width="1" />')
    # Rolling pin resting on the counter.
    s.lin("pin", [(0, c["pin"]), (1, c["pin_dark"])])
    s.add(f'<rect x="196" y="{y - 6}" width="40" height="6" rx="3" fill="{s.ref("pin")}"/>')
    s.add(f'<rect x="188" y="{y - 4.3}" width="9" height="2.6" rx="1.3" fill="{c["pin_dark"]}"/>')
    s.add(f'<rect x="235" y="{y - 4.3}" width="9" height="2.6" rx="1.3" fill="{c["pin_dark"]}"/>')
    # Wall shelf with jars (mostly visible on wider screens).
    s.add(f'<rect x="20" y="52" width="150" height="3.4" rx="1" fill="{c["counter_edge"]}"/>')
    for (jx, jw, jh, col) in ((30, 16, 20, c["bowl_rim"]), (52, 14, 16, c["sack"]), (72, 18, 23, c["tile_motif2"]),
                              (98, 14, 18, c["bowl"]), (120, 20, 14, c["egg"]), (146, 15, 21, c["tile_motif"])):
        s.add(f'<rect x="{jx}" y="{52 - jh}" width="{jw}" height="{jh}" rx="3" fill="{col}" opacity=".9"/>')
        s.add(f'<rect x="{jx + 1.5}" y="{52 - jh - 3}" width="{jw - 3}" height="3.4" rx="1" fill="{c["oven_trim"]}"/>')


def right_props(s: Svg, c, night: bool):
    y = COUNTER_Y
    # Egg-wash bowl, two eggs and a pastry brush.
    s.add(f'<path d="M490 {y - 8} H516 C515 {y - 2} 511 {y} 503 {y} C495 {y} 491 {y - 2} 490 {y - 8} Z" fill="{c["eggbowl"]}"/>')
    s.add(f'<ellipse cx="503" cy="{y - 8}" rx="13" ry="2.3" fill="{c["eggbowl_dark"]}"/>')
    s.add(f'<ellipse cx="503" cy="{y - 8.2}" rx="10" ry="1.6" fill="{c["yolk"]}"/>')
    s.add(f'<path d="M507 {y - 9} L521 {y - 25}" stroke="{c["pin_dark"]}" stroke-width="2" stroke-linecap="round"/>')
    s.add(f'<path d="M505 {y - 7} l-1 -5 l5 -1Z" fill="{c["sack"]}"/>')
    for (ex, ey) in ((526, y - 4.6), (536, y - 4.2)):
        s.add(f'<ellipse cx="{ex}" cy="{ey}" rx="4" ry="4.8" fill="{c["egg"]}"/>')
        s.add(f'<ellipse cx="{ex + 1.2}" cy="{ey + 1.2}" rx="2.6" ry="3.2" fill="{c["egg_shade"]}" opacity=".6"/>')
    # Copper pans hanging over the oven.
    for (px, pr, py) in ((612, 11, 26), (646, 8.5, 22)):
        s.add(f'<path d="M{px} 0 V{py - pr - 8}" stroke="{c["oven_trim"]}" stroke-width=".9"/>')
        s.add(f'<rect x="{px - 1.4}" y="{py - pr - 9}" width="2.8" height="10" rx="1.2" fill="{c["pan_dark"]}"/>')
        s.add(f'<circle cx="{px}" cy="{py}" r="{pr}" fill="{c["pan"]}"/>')
        s.add(f'<circle cx="{px}" cy="{py}" r="{pr - 2.4}" fill="{c["pan_dark"]}" opacity=".55"/>')
        s.add(f'<path d="M{px - pr * .55} {py - pr * .4} a{pr * .7} {pr * .7} 0 0 1 {pr * .7} -{pr * .35}" stroke="#FFFFFF" stroke-width="1" opacity=".35" fill="none"/>')


def oven(s: Svg, c, night: bool):
    x0, x1, top = 560, 696, 64
    s.lin("oven", [(0, c["oven"]), (1, c["oven_dark"])])
    if night:
        s.rad("ovenspill", [(0, "#FF9E3D", .55), (.5, "#FF8A2A", .18), (1, "#FF8A2A", 0)])
        s.add(f'<ellipse class="cs-oven-spill" cx="628" cy="118" rx="140" ry="52" fill="{s.ref("ovenspill")}"/>')
    s.add(f'<rect x="{x0}" y="{top}" width="{x1 - x0}" height="{150 - top}" rx="5" fill="{s.ref("oven")}"/>')
    s.add(f'<rect x="{x0 - 3}" y="{top - 3}" width="{x1 - x0 + 6}" height="5" rx="2" fill="{c["oven_trim"]}"/>')
    # Control strip.
    s.add(f'<rect x="{x0 + 6}" y="{top + 5}" width="{x1 - x0 - 12}" height="12" rx="3" fill="{c["oven_dark"]}"/>')
    for k in range(5):
        kx = x0 + 22 + k * 23
        s.add(f'<circle cx="{kx}" cy="{top + 11}" r="3.6" fill="{c["knob"]}"/>')
        s.add(f'<rect x="{kx - .6}" y="{top + 7.6}" width="1.2" height="3" fill="{c["oven"]}"/>')
    s.add(f'<circle class="cs-oven-light" cx="{x1 - 14}" cy="{top + 11}" r="1.6" fill="{"#FF6B2C" if night else c["knob"]}"/>')
    # Door with handle and glass window.
    s.add(f'<rect x="{x0 + 8}" y="{top + 30}" width="{x1 - x0 - 16}" height="2.6" rx="1.3" fill="{c["oven_trim"]}"/>')
    s.lin("glass", [(0, c["oven_glass_a"]), (1, c["oven_glass_b"])])
    gx, gy, gw, gh = x0 + 18, top + 40, x1 - x0 - 36, 32
    s.add(f'<rect x="{gx - 3}" y="{gy - 3}" width="{gw + 6}" height="{gh + 6}" rx="4" fill="{c["oven_trim"]}"/>')
    s.add(f'<rect class="{"cs-oven-glow" if night else ""}" x="{gx}" y="{gy}" width="{gw}" height="{gh}" rx="2.5" fill="{s.ref("glass")}"/>')
    # The rack and a tray inside.
    s.add(f'<path d="M{gx + 4} {gy + gh - 9} H{gx + gw - 4}" stroke="{c["oven_glass_b"] if not night else "#9C3E12"}" stroke-width="1.2" opacity=".8"/>')
    if night:
        s.add(f'<path d="M{gx + 18} {gy + gh - 10} c4 -7 8 -7 12 0 c4 -7 8 -7 12 0 c4 -7 8 -7 12 0 c4 -7 8 -7 12 0 Z" fill="#9C4A1A" opacity=".8"/>')
    s.add(f'<rect x="{gx + 4}" y="{gy + 3}" width="{gw * .35}" height="2" rx="1" fill="#FFFFFF" opacity="{".25" if night else ".12"}"/>')
    s.add(f'<rect x="{x0 + 6}" y="{150 - 8}" width="{x1 - x0 - 12}" height="2" fill="{c["oven_dark"]}"/>')


def embroidered_cover(s: Svg, c):
    """At night the challah cover lies folded at the end of the board, ready for the table."""
    y = COUNTER_Y - 5
    s.add(f'<path d="M468 {y} l6 -9 h30 l4 9 Z" fill="#F7F0E2"/>')
    s.add(f'<path d="M471 {y - 3} h33" stroke="#C99A3B" stroke-width="1.1"/>')
    for k in range(5):
        s.add(f'<path d="M{477 + k * 6} {y - 6.4} l1.6 -1.6 l1.6 1.6 l-1.6 1.6Z" fill="#3E5F98"/>')


def build(mode: str) -> str:
    night = mode == "night"
    c = PALETTES[mode]
    rng = random.Random(7 if night else 3)
    s = Svg("cn" if night else "cd")
    wall_and_tiles(s, c)
    window(s, c, night, rng)
    left_props(s, c, rng, night)
    right_props(s, c, night)
    counter(s, c)
    oven(s, c, night)
    board(s, c, rng, night)
    if not night:
        sunbeam(s, rng)
    loaves(s, c, rng, baked=night)
    if night:
        embroidered_cover(s, c)
        steam(s)
    return s.render()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for mode in ("day", "night"):
        path = OUT / f"challah-{mode}.svg"
        path.write_text(build(mode))
        print(f"wrote {path.relative_to(ROOT)} ({path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
