#!/usr/bin/env python3
"""Challah theme header: a Friday kitchen, drawn as two SVG panoramas.

Day:   Friday morning. Two raw braids wait on the pastry board, with the egg
       wash and eggs beside them, while flour dust drifts in the sunbeam.
Dusk:  while it is still light they rise, go into the oven, which lights up
       with them inside, and come out golden brown and steaming. Then the
       oven is turned off and the sun sets.
Night: Shabbos. Stars over the rooftops, the oven off, and the challahs under
       their embroidered cover, as they are covered for Kiddush.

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
    # Day: the app's light Challah colours: cream, honey wood and the soft blue of its nav.
    "day": dict(
        wall_top="#F6E8CF", wall_bot="#EFDDBB",
        tile="#F9F1E3", tile_line="#E6D5B8", tile_motif="#7FA3C6", tile_motif2="#E3B877",
        counter_top="#D9AE72", counter_edge="#A8763F", cab="#CDA06A", cab_dark="#AE7F48", cab_line="#9A6C3B",
        frame="#FFFFFF", frame_shadow="#D8C6A6", sill="#F4E8D3",
        sky_top="#9CCBEB", sky_bot="#FDEBCB",
        roofs="#EBD5AA", roofs_dark="#D9BE8F", lit_window=None,
        board="#DDB47C", board_edge="#B88A52", flour="#FFFFFF",
        loaf_a="#FCEFD2", loaf_b="#F1D6A6", loaf_c="#DDB884", loaf_line="#CFA66D",
        raw_a="#FBEACB", raw_b="#EDD09C", raw_c="#D4AE74", raw_line="#9C7443",
        sack="#D9BF92", sack_dark="#B99A68", sack_tie="#8A6A43",
        bowl="#4F7FAA", bowl_dark="#355F86", bowl_rim="#8DB3D2",
        pin="#E0B77E", pin_dark="#A8773F",
        egg="#FFF8EC", egg_shade="#E7D3B3", eggbowl="#C9764B", eggbowl_dark="#A65B35", yolk="#F5BE3C",
        oven="#F5EBD8", oven_dark="#D9C7A6", oven_trim="#8C7357", knob="#5B4A3A",
        oven_glass_a="#4A3D35", oven_glass_b="#2A221E",
        pan="#C98450", pan_dark="#9E5F33",
        plant="#7FA466", plant_dark="#5D8249", pot="#C9764B",
        shadow="#7A5226", pool=None,
    ),
    # Night: the app's dark Challah colours: moonlit navy, walnut wood and honey light.
    "night": dict(
        wall_top="#1A2940", wall_bot="#24374F",
        tile="#22344B", tile_line="#1B2B40", tile_motif="#3F5A79", tile_motif2="#8A6C45",
        counter_top="#9A7048", counter_edge="#5C3F28", cab="#4A3424", cab_dark="#36261B", cab_line="#2A1D14",
        frame="#5F7795", frame_shadow="#2E4058", sill="#4F6582",
        sky_top="#081226", sky_bot="#1D2F52",
        roofs="#142036", roofs_dark="#0E182A", lit_window="#F6C46A",
        board="#A87A4C", board_edge="#6E4C2D", flour="#C9B9A0",
        loaf_a="#FFD486", loaf_b="#E2964A", loaf_c="#A65A22", loaf_line="#7E3F17",
        raw_a="#E9D9BC", raw_b="#D6C19C", raw_c="#BCA37C", raw_line="#97805E",
        sack="#5B5A60", sack_dark="#44454E", sack_tie="#2A2B33",
        bowl="#4C76A0", bowl_dark="#34597F", bowl_rim="#7EA2C6",
        pin="#A47E54", pin_dark="#77562F",
        egg="#BFAE96", egg_shade="#9E8D75", eggbowl="#A69882", eggbowl_dark="#7F725F", yolk="#C99A3A",
        oven="#3A4A60", oven_dark="#2A374A", oven_trim="#8FA3BD", knob="#141C28",
        oven_glass_a="#2E3A4C", oven_glass_b="#1A2230",
        pan="#B07648", pan_dark="#7C4F2D",
        plant="#4E7356", plant_dark="#3A5843", pot="#8A5A42",
        shadow="#050A14", pool="#F1C789",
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
    top, size = 80, 16
    s.add(f'<rect x="{FAR_L}" y="{top}" width="{FAR_R - FAR_L}" height="{COUNTER_Y - top}" fill="{c["tile"]}"/>')
    pat = s.id("tilepat")
    m1, m2 = c["tile_motif"], c["tile_motif2"]
    s.defs.append(
        f'<pattern id="{pat}" x="0" y="{top}" width="{size}" height="{size}" patternUnits="userSpaceOnUse">'
        f'<rect width="{size}" height="{size}" fill="none" stroke="{c["tile_line"]}" stroke-width=".8"/>'
        f'<path d="M{size/2} 2.6 L{size-2.6} {size/2} L{size/2} {size-2.6} L2.6 {size/2}Z" fill="none" stroke="{m1}" stroke-width=".8" opacity=".55"/>'
        f'<circle cx="{size/2}" cy="{size/2}" r="1.2" fill="{m2}" opacity=".7"/>'
        f'<path d="M0 0h1.6M0 0v1.6M{size} 0h-1.6M{size} 0v1.6M0 {size}h1.6M0 {size}v-1.6M{size} {size}h-1.6M{size} {size}v-1.6" stroke="{m1}" stroke-width=".8" opacity=".4"/>'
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
        # A couple of soft clouds.
        for (ex, ey, w) in ((326, 30, 15), (340, 27, 10), (412, 22, 9)):
            s.add(f'<ellipse cx="{ex}" cy="{ey}" rx="{w}" ry="{fmt(w * .38)}" fill="#FFFFFF" opacity=".75"/>')
        # Late Friday afternoon: the sky turns to sunset (hidden until the switch to dark).
        s.lin("dusksky", [(0, "#6F8FC4"), (.45, "#F2A777"), (1, "#FFD08A")])
        s.add(f'<rect class="cs-dusk" opacity="0" x="{x0}" y="{top}" width="{x1 - x0}" height="{bot - top}" fill="{s.ref("dusksky")}"/>')
        s.rad("sunglow", [(0, "#FFF7D6", .95), (.45, "#FFE9A6", .5), (1, "#FFE9A6", 0)])
        s.rad("duskglow", [(0, "#FFD9A0", .95), (.45, "#F7A260", .55), (1, "#F7A260", 0)])
        s.add('<g class="cs-celestial" data-cs-body="sun">'
              f'<circle cx="388" cy="40" r="22" fill="{s.ref("sunglow")}"/>'
              '<circle cx="388" cy="40" r="9" fill="#FFF3C4"/>'
              f'<g class="cs-dusk" opacity="0"><circle cx="388" cy="40" r="24" fill="{s.ref("duskglow")}"/>'
              '<circle cx="388" cy="40" r="9.5" fill="#FFC27A"/></g>'
              '</g>')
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


def board(s: Svg, c):
    """The bread board the finished challahs rest on at night."""
    x0, x1 = 238, 482
    s.lin("board", [(0, c["board"]), (1, c["board_edge"])])
    s.add(f'<rect x="{x0}" y="{COUNTER_Y - 5}" width="{x1 - x0}" height="6.5" rx="2.2" fill="{s.ref("board")}"/>')
    s.add(f'<rect x="{x0}" y="{COUNTER_Y - 5}" width="{x1 - x0}" height="1.3" rx=".65" fill="#FFFFFF" opacity=".25"/>')
    s.add(f'<circle cx="{x1 - 7}" cy="{COUNTER_Y - 1.8}" r="1.4" fill="{c["board_edge"]}"/>')


def loaves(s: Svg, c, rng: random.Random, night: bool):
    """The story on the board. The raw braids (cs-raw) rise, then leave for the
    oven; the baked ones (cs-baked) come back golden and steam (cs-rest) until
    the cover goes over them.
    Attributes give the resting look for static previews: raw and unrisen by
    day, baked at night. The stylesheet overrides them when animating."""
    base = COUNTER_Y - 4.6
    raw = dict(c, loaf_a=c["raw_a"], loaf_b=c["raw_b"], loaf_c=c["raw_c"], loaf_line=c["raw_line"])
    for k, (x0, x1) in enumerate(((248, 356), (364, 472))):
        cx = (x0 + x1) / 2
        dough = "".join(braid(s, raw, x0, x1, base, False, rng, f"rw{k}"))
        crust = "".join(braid(s, c, x0, x1, base, True, rng, f"bk{k}"))
        if night:
            s.add(f'<g class="cs-raw" opacity="0">{dough}</g><g class="cs-baked">{crust}</g>')
        else:
            unrisen = f' transform="translate({fmt(cx)} {fmt(base)}) scale(.9 .64) translate({fmt(-cx)} {fmt(-base)})"'
            s.add(f'<g class="cs-raw"{unrisen}>{dough}</g><g class="cs-baked" opacity="0">{crust}</g>')
    steam = "".join(
        f'<path class="cs-steam" style="animation-delay:{fmt(i * .9)}s" d="M{x} 80 c-3 -4 3 -7 0 -11 c-3 -4 3 -7 0 -11" '
        f'fill="none" stroke="#FFF1DC" stroke-width="2" stroke-linecap="round" opacity=".5"/>'
        for i, x in enumerate((284, 320, 400, 436)))
    s.add(f'<g class="cs-rest" opacity="0"><g class="cs-steam-hold">{steam}</g></g>')


def baking_station(s: Svg, c, rng: random.Random):
    """Daytime: the pastry board, dusted with flour, and the egg wash ready to glaze."""
    y = COUNTER_Y
    # A dark walnut pastry board so the flour, dough and eggs read against it.
    s.add(f'<rect x="238" y="{y - 3.6}" width="244" height="5" rx="2" fill="#93602F"/>')
    s.add(f'<rect x="238" y="{y - 3.6}" width="244" height="1.2" rx=".6" fill="#B98244"/>')
    # Flour scattered over the board.
    for _ in range(34):
        fx = rng.uniform(242, 478)
        s.add(f'<ellipse cx="{fmt(fx)}" cy="{fmt(y - 3.2 + rng.uniform(0, .8))}" rx="{fmt(rng.uniform(1.5, 5.5))}" ry=".6" fill="{c["flour"]}" opacity="{fmt(rng.uniform(.5, .9))}"/>')
    for cx, rx in ((209, 24), (512, 14)):
        contact_shadow(s, c, cx, rx, .18)
    # Eggs and a little dish of egg wash with a brush.
    s.add('<g transform="translate(64 0)">')
    s.add(f'<path d="M436 {y - 8} H462 C461 {y - 2} 457 {y} 449 {y} C441 {y} 437 {y - 2} 436 {y - 8} Z" fill="{c["eggbowl"]}"/>')
    s.add(f'<ellipse cx="449" cy="{y - 8}" rx="13" ry="2.3" fill="{c["eggbowl_dark"]}"/>')
    s.add(f'<ellipse cx="449" cy="{y - 8.2}" rx="10" ry="1.6" fill="{c["yolk"]}"/>')
    s.add(f'<path d="M453 {y - 9} L467 {y - 25}" stroke="{c["pin_dark"]}" stroke-width="2" stroke-linecap="round"/>')
    for (ex, ey) in ((472, y - 4.6), (482, y - 4.2)):
        s.add(f'<ellipse cx="{ex}" cy="{ey}" rx="4" ry="4.8" fill="{c["egg"]}"/>')
        s.add(f'<ellipse cx="{ex + 1.2}" cy="{ey + 1.2}" rx="2.6" ry="3.2" fill="{c["egg_shade"]}" opacity=".6"/>')
    s.add('</g>')


def left_props(s: Svg, c, rng: random.Random, night: bool):
    y = COUNTER_Y
    # Flour sack.
    s.add('<g transform="translate(-230 0)">')
    s.lin("sack", [(0, c["sack"]), (1, c["sack_dark"])], 0, 0, 1, 0)
    s.add(f'<path d="M78 {y} C72 {y - 10} 74 {y - 26} 84 {y - 32} L86 {y - 36} H112 L114 {y - 32} C124 {y - 26} 126 {y - 10} 120 {y} Z" fill="{s.ref("sack")}"/>')
    s.add(f'<path d="M84 {y - 33} H114" stroke="{c["sack_tie"]}" stroke-width="2.2" stroke-linecap="round"/>')
    if not night:
        s.add(f'<path d="M88 {y - 36} q11 -7 22 0" fill="{c["flour"]}" opacity=".95"/>')
    s.add(f'<path d="M90 {y - 20} h18 M92 {y - 15} h14" stroke="{c["sack_tie"]}" stroke-width="1.2" stroke-linecap="round" opacity=".6"/>')
    s.add(f'<path d="M96 {y - 27} l3 -3 l3 3 l-3 3Z" fill="{c["sack_tie"]}" opacity=".55"/>')
    s.add('</g>')
    # Blue bowl: a sifter full of flour by day; washed and turned over to dry at night.
    s.add('<g transform="translate(78 26.5) scale(.75)">')
    s.lin("bowl", [(0, c["bowl"]), (1, c["bowl_dark"])])
    if night:
        s.add(f'<rect x="136" y="{y - 2}" width="76" height="2" rx="1" fill="#E9DCC6"/>')
        s.add(f'<path d="M142 {y - 2} C143 {y - 16} 154 {y - 22} 174 {y - 22} C194 {y - 22} 205 {y - 16} 206 {y - 2} Z" fill="{s.ref("bowl")}"/>')
        s.add(f'<path d="M160 {y - 19} q14 -4 28 0" fill="none" stroke="#FFFFFF" stroke-width="1.2" opacity=".3"/>')
    else:
        s.add(f'<path d="M140 {y - 20} H206 C204 {y - 6} 194 {y} 173 {y} C152 {y} 142 {y - 6} 140 {y - 20} Z" fill="{s.ref("bowl")}"/>')
        s.add(f'<rect x="138" y="{y - 22}" width="70" height="3.4" rx="1.7" fill="{c["bowl_rim"]}"/>')
        for k in range(5):
            s.add(f'<circle cx="{150 + k * 11.5}" cy="{y - 11}" r="1.5" fill="#FFFFFF" opacity=".35"/>')
        s.add(f'<path d="M146 {y - 22} C154 {y - 32} 166 {y - 36} 175 {y - 34} C186 {y - 33} 197 {y - 28} 202 {y - 22} Z" fill="#FFFBF2" stroke="#B89A6E" stroke-width="1.4"/>')
    s.add('</g>')
    # Rolling pin: out on the counter by day, hung up at night.
    s.lin("pin", [(0, c["pin"]), (1, c["pin_dark"])])
    # Wall shelf with jars, between the app name and the window.
    s.add(f'<rect x="196" y="52" width="88" height="3.4" rx="1" fill="{c["counter_edge"]}"/>')
    for (jx, jw, jh, col) in ((202, 16, 22, c["bowl"]), (222, 14, 17, c["tile_motif2"]),
                              (240, 18, 25, c["bowl_rim"]), (262, 15, 19, c["pot"])):
        s.add(f'<rect x="{jx}" y="{52 - jh}" width="{jw}" height="{jh}" rx="3" fill="{col}" opacity=".9"/>')
        s.add(f'<rect x="{jx + 1.5}" y="{52 - jh - 3}" width="{jw - 3}" height="3.4" rx="1" fill="{c["oven_trim"]}"/>')


def right_props(s: Svg, c, night: bool):
    y = COUNTER_Y
    # Utensil crock and kettle (seen on wider screens), copper pans beside the window.
    s.add('<g transform="translate(150 0)">')
    s.add(f'<path d="M550 {y - 22} L564 {y - 44} M556 {y - 22} V{y - 46} M562 {y - 22} L552 {y - 42}" stroke="{c["pin_dark"]}" stroke-width="2" stroke-linecap="round"/>')
    s.add(f'<ellipse cx="564" cy="{y - 45}" rx="3" ry="5" fill="none" stroke="{c["oven_trim"]}" stroke-width="1.2"/>')
    s.add(f'<path d="M546 {y} V{y - 24} H568 V{y} Z" fill="{c["pot"]}"/>')
    s.add(f'<rect x="545" y="{y - 26}" width="24" height="3" rx="1.5" fill="{c["pan_dark"]}"/>')
    s.add('</g>')
    for cx, rx in ((707, 12), (610, 20), (668, 10)):
        contact_shadow(s, c, cx, rx, .2 if night else .14)
    s.lin("kettle", [(0, c["oven"]), (1, c["oven_dark"])])
    s.add(f'<path d="M590 {y} C588 {y - 14} 594 {y - 26} 610 {y - 26} C626 {y - 26} 632 {y - 14} 630 {y} Z" fill="{s.ref("kettle")}"/>')
    s.add(f'<path d="M628 {y - 16} l12 -8" stroke="{c["oven_dark"]}" stroke-width="3" stroke-linecap="round"/>')
    s.add(f'<path d="M598 {y - 26} q12 -12 24 0" fill="none" stroke="{c["knob"]}" stroke-width="2.2"/>')
    s.add(f'<circle cx="610" cy="{y - 28}" r="2" fill="{c["knob"]}"/>')
    for (px, pr, py) in ((470, 12, 34), (504, 9, 29)):
        s.add(f'<path d="M{px} 0 V{py - pr - 8}" stroke="{c["oven_trim"]}" stroke-width=".9"/>')
        s.add(f'<rect x="{px - 1.4}" y="{py - pr - 9}" width="2.8" height="10" rx="1.2" fill="{c["pan_dark"]}"/>')
        s.add(f'<circle cx="{px}" cy="{py}" r="{pr}" fill="{c["pan"]}"/>')
        s.add(f'<circle cx="{px}" cy="{py}" r="{pr - 2.4}" fill="{c["pan_dark"]}" opacity=".55"/>')
    if night:
        # The rolling pin, washed and hung on the wall.
        s.add(f'<path d="M520 58 v-6 M546 58 v-6" stroke="{c["oven_trim"]}" stroke-width=".9"/>')
        s.add(f'<rect x="515" y="58" width="36" height="5" rx="2.5" fill="{s.ref("pin")}"/>')
    # Potted herb.
    s.add(f'<path d="M660 {y} l-3 -14 h22 l-3 14 Z" fill="{c["pot"]}"/>')
    for a in (-40, -15, 10, 35):
        rad = math.radians(a - 90)
        lx, ly = 668 + 8 * math.cos(rad), y - 20 + 7 * math.sin(rad)
        s.add(f'<ellipse cx="{fmt(lx)}" cy="{fmt(ly)}" rx="3" ry="6" transform="rotate({a} {fmt(lx)} {fmt(ly)})" fill="{c["plant"] if a % 2 else c["plant_dark"]}"/>')


def oven(s: Svg, c, rng: random.Random, night: bool):
    """A wall oven built in under the counter. On Friday afternoon it lights up
    with the two braids inside, and it is off again before Shabbos begins.

    The lit pieces nest so transitions alone can tell the story:
      cs-oven-on    the oven lights when the braids go in
      cs-oven-load  the braids inside, gone again when they come out
      cs-oven-cool  the glow, turned off before sunset
    Both layers carry them, since the baking happens while it is still day.
    The attribute gives the resting look for static previews: oven off.
    """
    x0, x1, top = 270, 450, COUNTER_Y + 8
    s.lin("oven", [(0, c["oven"]), (1, c["oven_dark"])])
    s.rad("ovenspill", [(0, "#FF9E3D", .7), (.5, "#FF8A2A", .25), (1, "#FF8A2A", 0)])
    s.add(f'<g class="cs-oven-on" opacity="0"><g class="cs-oven-cool"><ellipse cx="360" cy="150" rx="170" ry="40" fill="{s.ref("ovenspill")}"/></g></g>')
    s.add(f'<rect x="{x0}" y="{top}" width="{x1 - x0}" height="{150 - top + 4}" rx="3" fill="{s.ref("oven")}"/>')
    s.add(f'<rect x="{x0 + 6}" y="{top + 3}" width="{x1 - x0 - 12}" height="3" rx="1.5" fill="{c["oven_trim"]}"/>')
    s.add(f'<circle cx="{x1 - 10}" cy="{top + 4.5}" r="1.5" fill="{c["knob"]}"/>')
    gx, gy, gw, gh = x0 + 12, top + 8, x1 - x0 - 24, 26
    s.add(f'<rect x="{gx - 2.5}" y="{gy - 2.5}" width="{gw + 5}" height="{gh + 5}" rx="3.5" fill="{c["oven_trim"]}"/>')
    s.lin("glass", [(0, c["oven_glass_a"]), (1, c["oven_glass_b"])])
    s.lin("hot", [(0, "#FFC45E"), (1, "#E2611E")])
    s.add(f'<rect x="{gx}" y="{gy}" width="{gw}" height="{gh}" rx="2.5" fill="{s.ref("glass")}"/>')
    base = gy + gh - 4
    inside = []
    for k, lx in enumerate((gx + 12, gx + gw / 2 + 6)):
        inside.append(f'<g transform="translate({fmt(lx)} {fmt(base)}) scale(.55)">{"".join(braid(s, PALETTES["night"], 0, 108, 0, True, rng, f"ov{k}"))}</g>')
    s.add(f'<g class="cs-oven-on" opacity="0"><g class="cs-oven-cool">'
          f'<circle cx="{x1 - 10}" cy="{top + 4.5}" r="1.6" fill="#FF6B2C"/>'
          f'<rect x="{gx}" y="{gy}" width="{gw}" height="{gh}" rx="2.5" fill="{s.ref("hot")}"/>'
          f'<g class="cs-oven-load"><path d="M{gx + 6} {base + .6} H{gx + gw - 6}" stroke="#7A3210" stroke-width="1.4"/>{"".join(inside)}</g>'
          f'</g></g>')
    s.add(f'<rect x="{gx + 4}" y="{gy + 3}" width="{fmt(gw * .3)}" height="1.6" rx=".8" fill="#FFFFFF" opacity="{".22" if night else ".12"}"/>')


def challah_cover(s: Svg, c):
    """When Shabbos begins the embroidered cover is laid over the challahs,
    as they are covered for Kiddush. The braided ends still show."""
    base = COUNTER_Y - 4.6
    l, r, top = 268, 452, base - 25
    d = (f"M{l} {base + 1} C{l - 2} {base - 10} {l + 6} {top + 4} {l + 22} {top + 2} "
         f"C{l + 60} {top - 2} {r - 60} {top - 2} {r - 22} {top + 2} "
         f"C{r - 6} {top + 4} {r + 2} {base - 10} {r} {base + 1} Z")
    s.lin("cover", [(0, "#EDE4D4"), (1, "#C9BBA0")])
    parts = [f'<path d="{d}" fill="{s.ref("cover")}" stroke="#B9A47E" stroke-width=".8"/>',
             f'<path d="M{l + 4} {base - 3} H{r - 4}" stroke="#C99A3B" stroke-width="1.4"/>',
             f'<path d="M{l + 6} {base - 6} H{r - 6}" stroke="#C99A3B" stroke-width=".6" stroke-dasharray="1.6 1.2"/>']
    for k in range(9):
        x = 304 + k * 14
        parts.append(f'<path d="M{x} {top + 10} l3 -3 l3 3 l-3 3Z" fill="#3E5F98"/>')
    for k in range(int((r - l - 8) / 4)):
        x = l + 4 + k * 4
        parts.append(f'<path d="M{x} {base} v2.4" stroke="#C99A3B" stroke-width=".7"/>')
    s.add(f'<g class="cs-cover">{"".join(parts)}</g>')


def contact_shadow(s: Svg, c, cx: float, rx: float, opacity: float = .22):
    s.add(f'<ellipse cx="{fmt(cx)}" cy="{COUNTER_Y + .4}" rx="{fmt(rx)}" ry="2.2" fill="{c["shadow"]}" opacity="{fmt(opacity)}"/>')


def night_light(s: Svg, c):
    """Moonlight falls through the window; a warm lamp pools over the bread board."""
    s.lin("moonbeam", [(0, "#BFD6F5", .22), (1, "#BFD6F5", 0)])
    s.add(f'<path d="M304 74 H416 L462 {COUNTER_Y} H258 Z" fill="{s.ref("moonbeam")}"/>')
    s.defs.append(f'<radialGradient id="{s.id("pool")}" gradientUnits="userSpaceOnUse" cx="360" cy="100" r="190" gradientTransform="translate(0 66) scale(1 .34)">'
                  f'<stop offset="0" stop-color="{c["pool"]}" stop-opacity=".34"/><stop offset=".6" stop-color="{c["pool"]}" stop-opacity=".1"/>'
                  f'<stop offset="1" stop-color="{c["pool"]}" stop-opacity="0"/></radialGradient>')
    s.add(f'<rect class="cs-pool" x="140" y="40" width="440" height="110" fill="{s.ref("pool")}"/>')


def vignette(s: Svg, c, strength: float):
    s.defs.append(f'<radialGradient id="{s.id("vig")}" gradientUnits="userSpaceOnUse" cx="360" cy="92" r="470" gradientTransform="translate(0 55) scale(1 .4)">'
                  f'<stop offset=".45" stop-color="{c["shadow"]}" stop-opacity="0"/><stop offset="1" stop-color="{c["shadow"]}" stop-opacity="{fmt(strength)}"/></radialGradient>')
    s.add(f'<rect x="{FAR_L}" y="0" width="{FAR_R - FAR_L}" height="150" fill="{s.ref("vig")}"/>')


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
    oven(s, c, rng, night)
    if night:
        night_light(s, c)
        contact_shadow(s, c, 360, 126, .35)
        board(s, c)
        loaves(s, c, rng, night)
        challah_cover(s, c)
    else:
        sunbeam(s, rng)
        baking_station(s, c, rng)
        loaves(s, c, rng, night)
    if not night:
        # Golden-hour light washes the whole kitchen as the sun goes down.
        s.add(f'<rect class="cs-dusk cs-dusk-room" opacity="0" x="{FAR_L}" y="0" width="{FAR_R - FAR_L}" height="150" fill="#E8894A" style="mix-blend-mode:multiply"/>')
    vignette(s, c, .55 if night else .12)
    return s.render()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for mode in ("day", "night"):
        path = OUT / f"challah-{mode}.svg"
        path.write_text(build(mode))
        print(f"wrote {path.relative_to(ROOT)} ({path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
