"""Draws the Matza, Arba Minim, Apple & Honey and Chanukah headers into public/themes/<name>/: the skies (sky-*.svg), the sun and moon that trade places,
the scene in front of them (day.svg, night.svg), the picker tiles (preview-*.svg) and the ten little pictures (counter.svg).
The page puts them together in src/themes/horizon.css. The menorah and the apple and honey are finished drawings, kept in pieces/.

The scene is 1950 wide so it fills any screen, and 82 high. A phone shows about -40 to 430, with the name over the left and the
buttons over the right, so what matters sits between 108 and 300. Run from any directory: python3 scripts/themes/chagim.py
"""
from importlib import import_module
from pathlib import Path
import math
import random
import re
import sys

THEMES = Path(__file__).resolve().parents[2] / "public/themes"
LEFT, RIGHT = -780, 1170
sys.path.insert(0, str(Path(__file__).parent))
skies = import_module("city-skies")


def n(v): return f"{v:.2f}".rstrip("0").rstrip(".")


class Scene:
    def __init__(self, seed): self.defs, self.body, self.rng, self.count, self.stamps = [], [], random.Random(seed), 0, set()

    def add(self, *parts): self.body.extend(parts)

    def grad(self, colors, kind="v", extra=""):
        self.count += 1
        tag = "radialGradient" if kind == "r" else "linearGradient"
        self.defs.append(f'<{tag} id="g{self.count}"{" x2=" + chr(34) + "0" + chr(34) + " y2=" + chr(34) + "1" + chr(34) if kind == "v" else ""} {extra}>'
                         + "".join(f'<stop offset="{c[0]}" stop-color="{c[1]}"' + (f' stop-opacity="{c[2]}"' if len(c) > 2 else "") + "/>" for c in colors) + f"</{tag}>")
        return f"url(#g{self.count})"

    def band(self, y, h, fill): self.add(f'<rect x="{LEFT}" y="{n(y)}" width="{RIGHT - LEFT}" height="{n(h)}" fill="{fill}"/>')

    def glow(self, x, y, r, color, strength, ry=None):
        self.add(f'<ellipse cx="{n(x)}" cy="{n(y)}" rx="{n(r)}" ry="{n(ry or r)}" fill="{self.grad([(0, color, strength), (.45, color, strength * .4), (1, color, 0)], "r")}"/>')

    def cloud(self, x, y, s, color="#FFFFFF", under="#FFFFFF", a=.95):
        s *= 1.5
        g = self.grad([(0, color, a), (.6, color, a * .8), (1, under, .1)])
        d, px = f"M{n(x - 2 * s)} {n(y)}", None
        for dx, r in ((-1.5, .34), (-.95, .66), (-.2, 1), (.5, .76), (1.1, .46), (1.62, .25)): d += f"A{n(r * s)} {n(r * s)} 0 0 1 {n(x + dx * s + r * s * .8)} {n(y)}"
        self.add(f'<path d="{d}Q{n(x + 2 * s)} {n(y + .2 * s)} {n(x + 1.4 * s)} {n(y + .2 * s)}H{n(x - 1.6 * s)}Q{n(x - 2.2 * s)} {n(y + .2 * s)} {n(x - 2 * s)} {n(y)}Z" fill="{g}"/>')

    def hills(self, base, height, step, color, seed):
        r, d, x = random.Random(seed), f"M{LEFT} 82V{n(base)}", LEFT
        while x < RIGHT:
            w = step * (.8 + r.random() * .5)
            d += f"Q{n(x + w / 2)} {n(base - height * (.6 + r.random() * .7))} {n(x + w)} {n(base)}"
            x += w
        self.add(f'<path d="{d}V82Z" fill="{color}"/>')

    def stars(self, count, low, color="#FFF7E2"):
        for i in range(count):
            x, y, r = LEFT + (i + self.rng.random()) * (RIGHT - LEFT) / count, 1 + self.rng.random() * low, .3 + self.rng.random() * .45
            self.add(f'<circle cx="{n(x)}" cy="{n(y)}" r="{n(r)}" fill="{color}" opacity="{n(.45 + self.rng.random() * .5)}"/>')

    def twinkle(self, x, y, r, color="#FFFFFF"):
        k = r * .13
        self.add(f'<path d="M{n(x)} {n(y - r)}Q{n(x + k)} {n(y - k)} {n(x + r)} {n(y)}Q{n(x + k)} {n(y + k)} {n(x)} {n(y + r)}Q{n(x - k)} {n(y + k)} {n(x - r)} {n(y)}Q{n(x - k)} {n(y - k)} {n(x)} {n(y - r)}Z" fill="{color}"/>')

    def cloth(self, y, night, trim, warm=False):
        """The white tablecloth, with a stitched border along the bottom."""
        white = [(0, "#FFFDF5"), (.35, "#FFF6E0"), (1, "#F6E2B6")] if not night else [(0, "#F9DDC4"), (.35, "#E3AF9F"), (1, "#A9606B")]
        self.band(y, 82 - y, self.grad(white if warm else [(0, "#FFFFFF"), (.35, "#FBFAFD"), (1, "#E6E8F4")] if not night else [(0, "#E2E2F6"), (.35, "#BDBFE2"), (1, "#8488BC")]))
        self.add(f'<path d="M{LEFT} {n(y)}H{RIGHT}" stroke="{"#FFFFFF" if not night else "#F4EEFF"}" stroke-width=".9"/>')
        d = "".join(f"M{x} 76.6q3.5 -3.4 7 0q3.5 3.4 7 0" for x in range(LEFT, RIGHT, 14))
        dots = "".join(f"M{x + 3.5} 78.4h.01M{x + 10.5} 74.8h.01" for x in range(LEFT, RIGHT, 14))
        self.add(f'<path d="{d}" fill="none" stroke="{trim}" stroke-width=".7" opacity=".8"/>', f'<path d="{dots}" stroke="{trim}" stroke-width="1.5" stroke-linecap="round" opacity=".7"/>',
                 f'<path d="M{LEFT} 80.6H{RIGHT}" stroke="{trim}" stroke-width=".6" opacity=".6"/>')

    def shadow(self, x, y, rx, ry, night): self.glow(x, y, rx, "#3A3F78" if not night else "#1C1D52", .34 if not night else .55, ry)

    def svg(self): return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{RIGHT - LEFT}" height="82" viewBox="{LEFT} 0 {RIGHT - LEFT} 82"><defs>{"".join(self.defs)}</defs>{"".join(self.body)}</svg>\n')


# ─── Matza ────────────────────────────────────────────────────────────────────

def matza(s, cx, cy, r, turn, seed, night, broken=False):
    """A round hand-made matza: thin, flat and pale, with rows of little holes, bubbles charred on top and an edge that caught the fire. If it
    looks puffy or evenly golden it is a cookie."""
    q = random.Random(seed)
    flat, warm, edge, brown, char = ("#FBEFD2", "#F3DDAE", "#D9B071", "#B9783A", "#6E4021") if not night else ("#F7E6C4", "#EACF9C", "#C99F66", "#A9693A", "#5C3524")
    out = [(math.cos(a) * r * k, math.sin(a) * r * k) for a, k in ((2 * math.pi * i / 26 + turn, .955 + q.random() * .06) for i in range(26))]
    if broken:  # torn straight across, as jagged as it breaks
        out = [p for p in out if p[0] > -r * .12]
        out.sort(key=lambda p: math.atan2(p[1], p[0]))
        low, high = out[-1], out[0]
        out += [(-r * (.12 + (.13 if i % 2 else -.02) + q.random() * .05), low[1] + (high[1] - low[1]) * i / 9) for i in range(1, 9)]
        d = "M" + "L".join(f"{n(cx + x)} {n(cy + y)}" for x, y in out) + "Z"
    else:
        mid = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in zip(out, out[1:] + out[:1])]
        d = f"M{n(cx + mid[-1][0])} {n(cy + mid[-1][1])}" + "".join(f"Q{n(cx + p[0])} {n(cy + p[1])} {n(cx + m[0])} {n(cy + m[1])}" for p, m in zip(out, mid)) + "Z"
    s.count += 1
    clip = f"c{s.count}"
    s.defs.append(f'<clipPath id="{clip}"><path d="{d}"/></clipPath>')
    s.add(f'<path d="{d}" transform="translate(.7 .9)" fill="{edge}"/>', f'<path d="{d}" fill="{s.grad([(0, flat), (1, warm)])}" stroke="{edge}" stroke-width=".7"/>', f'<g clip-path="url(#{clip})">')
    for i in range(9):  # where the fire reached the edge
        a = q.random() * 6.28
        s.add(f'<ellipse cx="{n(cx + math.cos(a) * r * .98)}" cy="{n(cy + math.sin(a) * r * .98)}" rx="{n(r * (.1 + q.random() * .16))}" ry="{n(r * .055)}" transform="rotate({n(math.degrees(a) + 90)} {n(cx + math.cos(a) * r * .98)} {n(cy + math.sin(a) * r * .98)})" fill="{brown if i % 3 else char}" opacity="{n(.42 + q.random() * .25)}"/>')
    gap = r / 8.5
    holes = "".join(f"M{n(cx + x)} {n(cy + y)}h.01" for y in [i * gap - r for i in range(18)] for x in [i * gap * .8 - r + (gap * .4 if round(y / gap) % 2 else 0) for i in range(23)])
    s.add(f'<path transform="rotate({n(math.degrees(turn))} {cx} {cy})" d="{holes}" stroke="{brown}" stroke-width="{n(r * .022)}" stroke-linecap="round" opacity=".55"/>')
    spots, tries = [], 0
    while len(spots) < 24 and tries < 600:  # bubbles, apart from each other: pale and raised, and charred on top
        tries += 1
        a, k, w = q.random() * 6.28, math.sqrt(q.random()) * .84, r * (.028 + q.random() ** 1.9 * .085)
        x, y = cx + math.cos(a) * r * k, cy + math.sin(a) * r * k
        if all(math.hypot(x - u, y - v) > (w + z) * 1.35 for u, v, z in spots): spots.append((x, y, w))
    for x, y, w in spots:
        h, t = w * (.62 + q.random() * .3), q.random() * 80 - 40
        s.add(f'<g transform="translate({n(x)} {n(y)}) rotate({n(t)})"><ellipse cx="{n(-w * .2)}" cy="{n(h * .3)}" rx="{n(w)}" ry="{n(h)}" fill="{flat}"/><ellipse rx="{n(w * .95)}" ry="{n(h * .86)}" fill="{brown}" opacity=".4"/>'
              f'<path d="M{n(-w * .8)} {n(-h * .1)}Q{n(-w * .3)} {n(-h * 1.1)} {n(w * .5)} {n(-h * .7)}Q{n(w * 1.02)} {n(-h * .3)} {n(w * .8)} {n(h * .2)}Q{n(w * .2)} {n(-h * .4)} {n(-w * .8)} {n(-h * .1)}Z" fill="{char if w > r * .06 else brown}" opacity=".5"/></g>')
    s.add("</g>")


def baked(s, cx, cy, r, turn, seed, night):
    """A matza that is drawn once and then used again, so a full bakery stays a small file."""
    name = f"m{seed % 3}"
    if name not in s.stamps:
        s.stamps.add(name)
        one = Scene("baked " + name); one.defs, one.count = s.defs, s.count
        matza(one, 0, 0, 14, 0, seed % 3 + 2, night)
        s.count = one.count
        s.defs.append(f'<g id="{name}">{"".join(one.body)}</g>')
    s.add(f'<use href="#{name}" transform="translate({n(cx)} {n(cy)}) rotate({n(turn * 57.3)}) scale({n(r / 14)})"/>')


def tile(s, width, draw):
    """Draws one stretch of a street or a shop, and repeats it to both sides for a wide screen."""
    start = len(s.body); draw()
    body = "".join(s.body[start:]); del s.body[start:]
    name = f"tile{len(s.defs)}"
    s.defs.append(f'<g id="{name}">{body}</g>')
    return lambda ks: s.add("".join(f'<use href="#{name}" x="{k * width}"/>' for k in ks))


def matza_sky(night):
    """Morning outside the bakery's windows, or the night before Pesach."""
    s = Scene("matza sky")
    if night:
        s.band(0, 82, s.grad([(0, "#0F1119"), (.5, "#1C1F2B"), (1, "#33333D")])); s.stars(230, 60)
        for x, y, r in ((268, 14, 1.8), (294, 34, 1.5), (-96, 16, 1.8), (640, 18, 1.8)): s.twinkle(x, y, r)
    else:
        s.band(0, 82, s.grad([(0, "#D6E2E8"), (.45, "#EEF1EE"), (.8, "#FBF3E0")])); s.glow(279, 19, 60, "#FFE7AE", .9, 40)
        for x, y, k in ((262, 30, .5), (300, 13, .42), (-110, 18, .6), (636, 20, .6), (900, 16, .6)): s.cloud(x, y, k)
    return s


def bricks(s, d, face, line, x0, x1, y0, y1, size=3.6):
    """Bricks inside a shape."""
    s.count += 1
    s.defs.append(f'<clipPath id="b{s.count}"><path d="{d}"/></clipPath>')
    rows = "".join(f"M{n(x0)} {n(y)}H{n(x1)}" for y in [y0 + i * size for i in range(int((y1 - y0) / size) + 1)])
    ends = "".join(f"M{n(x0 + k * size * 2.2 + (size * 1.1 if i % 2 else 0))} {n(y0 + i * size)}v{size}" for i in range(int((y1 - y0) / size) + 1) for k in range(int((x1 - x0) / size / 2.2) + 2))
    s.add(f'<path d="{d}" fill="{face}"/><g clip-path="url(#b{s.count})"><path d="{rows}{ends}" fill="none" stroke="{line}" stroke-width=".6" opacity=".75"/></g>')


def oven(s, x, night):
    """The brick oven, with the fire in the back and a matza baking in front of it."""
    face, line, lip, dark = ("#E9E0CF", "#C9BCA6", "#F8F2E5", "#231C19") if not night else ("#66554A", "#40342D", "#A08669", "#0E0B0A")
    dome = f"M{x - 38} 66V34C{x - 38} 12 {x - 22} 3 {x} 3S{x + 38} 12 {x + 38} 34V66Z"
    bricks(s, dome, face, line, x - 40, x + 40, 3, 68)
    bricks(s, f"M{x + 6} 8V-2H{x + 24}V10Z", face, line, x + 4, x + 26, -2, 12)
    s.add(f'<path d="{dome}" fill="none" stroke="{line}" stroke-width="1"/>')
    fire = s.grad([(0, "#FFDE9C"), (.22, "#F59A45"), (.5, "#A6431F"), (.8, "#3A2119"), (1, dark)], "r", 'cx=".5" cy=".78" r=".78"')
    s.add(f'<path d="M{x - 26} 56V40C{x - 26} 25 {x - 14} 18 {x} 18S{x + 26} 25 {x + 26} 40V56Z" fill="{lip}" stroke="{line}" stroke-width=".7"/><path d="M{x - 21} 55V41C{x - 21} 29 {x - 11} 23 {x} 23S{x + 21} 29 {x + 21} 41V55Z" fill="{fire}"/>')
    for i in range(7):  # the stones around the mouth
        a = math.pi * (i + .5) / 7
        s.add(f'<path d="M{n(x - 21.4 * math.cos(a - .22))} {n(41 - 18.4 * math.sin(a - .22))}L{n(x - 25.6 * math.cos(a - .22))} {n(41 - 22.6 * math.sin(a - .22))}" stroke="{line}" stroke-width=".7"/>')
    for a, h, w in ((-13, 15, 4), (-6, 20, 5), (3, 17, 4.6), (11, 21, 5), (16, 12, 3.4)):
        s.add(f'<path d="M{x + a} {54 - h}C{x + a + w * .5} {54 - h * .62} {x + a + w * 1.1} {54 - h * .5} {x + a + w * .9} {54 - h * .2}Q{x + a} {55} {x + a - w * .9} {54 - h * .2}C{x + a - w * 1.1} {54 - h * .5} {x + a - w * .3} {54 - h * .6} {x + a} {54 - h}Z" fill="#F9A03C"/><path d="M{x + a} {54 - h * .58}Q{x + a + w * .7} {54 - h * .28} {x + a} 54Q{x + a - w * .7} {54 - h * .28} {x + a} {54 - h * .58}Z" fill="#FFE9A2"/>')
    s.add(f'<path d="M{x - 30} 55H{x + 30}V60H{x - 30}Z" fill="{lip}" stroke="{line}" stroke-width=".7"/>')
    if night: s.glow(x, 44, 74, "#FFB868", .62, 44)


def peel(s, x, y, length, turn, seed, night):
    """The long pole that takes a matza in and out of the fire."""
    wood, edge = ("#DCC7A2", "#A08866") if not night else ("#A8937A", "#66574A")
    s.add(f'<g transform="translate({x} {y}) rotate({turn})"><rect x="12" y="-1.2" width="{length}" height="2.4" rx="1.2" fill="{wood}" stroke="{edge}" stroke-width=".5"/><ellipse rx="15" ry="5.4" fill="{wood}" stroke="{edge}" stroke-width=".6"/>')
    s.add('<g transform="translate(0 -1.8) scale(1 .36)">'); baked(s, 0, 0, 12.6, .3, seed, night); s.add("</g></g>")


def opening(x, w, top, low): return f"M{x - w} {low}V{top + w}A{w} {w} 0 0 1 {x + w} {top + w}V{low}Z"


def frame(s, x, w, top, low, night):
    a, b = ("#5A4D45", "#3A302B") if not night else ("#6E635B", "#3A3430")
    s.add(f'<path d="{opening(x, w, top, low)}" fill="none" stroke="{b}" stroke-width="4.2"/><path d="{opening(x, w, top, low)}" fill="none" stroke="{a}" stroke-width="3"/><path d="M{x} {top}V{low}M{x - w} {top + w}H{x + w}" stroke="{a}" stroke-width="1.5"/><rect x="{x - w - 4}" y="{low - 1}" width="{2 * w + 8}" height="3.4" rx="1" fill="{a}" stroke="{b}" stroke-width=".5"/>')


def sack(s, x, y, k, night, water=False):
    """Flour, or a jug with the water that stayed overnight."""
    if water:
        a, b, c = ("#D9DEDF", "#8E9799", "#FFFFFF") if not night else ("#8B9094", "#4B4F53", "#D9DDDD")
        s.add(f'<g transform="translate({x} {y}) scale({k})"><path d="M-5 -19H5L4 -15.4C10 -12 10 -3 6.4 0H-6.4C-10 -3 -10 -12 -4 -15.4Z" fill="{a}" stroke="{b}" stroke-width=".8" stroke-linejoin="round"/><path d="M7 -13Q13.6 -12 11 -5.6Q10 -3.6 7.8 -3.4" fill="none" stroke="{b}" stroke-width="1.7"/><path d="M-6 -10Q-7 -6 -5 -3" fill="none" stroke="{c}" stroke-width="1.5" stroke-linecap="round"/></g>')
        return
    a, b, c = ("#F1E7D2", "#BFAE90", "#6B594A") if not night else ("#A2937F", "#62574C", "#3E352F")
    s.add(f'<g transform="translate({x} {y}) scale({k})"><path d="M-10 0C-13 -8 -12 -16 -8 -21L-9.6 -25Q0 -22.4 9.6 -25L8 -21C12 -16 13 -8 10 0Q0 2 -10 0Z" fill="{a}" stroke="{b}" stroke-width=".8" stroke-linejoin="round"/><path d="M-8 -21Q0 -18.6 8 -21" fill="none" stroke="{c}" stroke-width="1.5"/><path d="M0 -4.4V-14M0 -7L-3 -9.4M0 -7L3 -9.4M0 -10.4L-3 -12.8M0 -10.4L3 -12.8M0 -13.6L0 -16" stroke="{c}" stroke-width="1" fill="none" stroke-linecap="round"/></g>')


def rack(s, x, night, seed):
    """Baked matzos, cooling on shelves."""
    a, b = ("#5A4D45", "#3A302B") if not night else ("#6E635B", "#3A3430")
    s.add(f'<path d="M{x - 31} 6V66M{x + 31} 6V66" stroke="{b}" stroke-width="3"/><path d="M{x - 31} 6V66M{x + 31} 6V66" stroke="{a}" stroke-width="2"/>')
    for r, y in enumerate((23, 43, 62)):
        for k in range(4): baked(s, x - 21 + k * 14, y - 8.4, 8.6, k * .8, seed + r * 7 + k, night)
        s.add(f'<rect x="{x - 34}" y="{y}" width="68" height="2.8" rx=".8" fill="{a}" stroke="{b}" stroke-width=".5"/>')


def timer(s, x, y, r, night):
    """Eighteen minutes, from the water to the oven."""
    face, line, red = ("#FFFEFA", "#40352F", "#DDBC88") if not night else ("#F2E7D0", "#3A3430", "#D9A25E")
    t = 18 * 6 * math.pi / 180
    s.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{face}" stroke="{line}" stroke-width="1.7"/><path d="M{x} {y}V{n(y - r * .8)}A{n(r * .8)} {n(r * .8)} 0 0 1 {n(x + r * .8 * math.sin(t))} {n(y - r * .8 * math.cos(t))}Z" fill="{red}" opacity=".85"/>'
          + "".join(f'<path d="M{n(x + r * .74 * math.sin(k * math.pi / 6))} {n(y - r * .74 * math.cos(k * math.pi / 6))}L{n(x + r * .88 * math.sin(k * math.pi / 6))} {n(y - r * .88 * math.cos(k * math.pi / 6))}" stroke="{line}" stroke-width=".7"/>' for k in range(12)) + f'<circle cx="{x}" cy="{y}" r="1" fill="{line}"/>')


def matza_front(night):
    """A matza bakery before Pesach: the fire, the long poles, dough being rolled and matzos cooling. The windows are really open, so the sky,
    the sun and the moon behind them show through."""
    s = Scene("bakery")
    # what repeats on a wide screen: (what, where)
    plan = [(k * 390 + a, what) for k in range(-3, 4) for a, what in ((160, "oven"), (279, "window"), (355, "rack"), (229, "timer"), (478, "window2"))]
    gaps = "".join(opening(x, 19 if w == "window" else 15, 4, 42) for x, w in plan if w.startswith("window"))
    wall = s.grad([(0, "#EFEADF"), (.6, "#FAF7F0"), (1, "#F1EBDE")] if not night else [(0, "#171311"), (.55, "#29211D"), (1, "#3B2F28")])
    s.add(f'<path fill-rule="evenodd" d="M{LEFT} 0H{RIGHT}V82H{LEFT}Z{gaps}" fill="{wall}"/>')
    # stones here and there in the plaster, and a beam along the top
    q, stone = random.Random(12), "#E3DBCB" if not night else "#4A3C33"
    s.add("".join(f'<rect x="{n(q.uniform(LEFT, RIGHT))}" y="{n(q.uniform(44, 58))}" width="{n(q.uniform(5, 10))}" height="3.4" rx="1" fill="{stone}" opacity=".7"/>' for _ in range(110)))
    beam, bl = ("#5A4D45", "#3A302B") if not night else ("#4A423D", "#1D1A18")
    s.add(f'<rect x="{LEFT}" y="-1" width="{RIGHT - LEFT}" height="4" fill="{beam}"/><path d="M{LEFT} 3H{RIGHT}" stroke="{bl}" stroke-width=".7"/>')
    def shop():
      for x, what in [(160, "oven"), (279, "window"), (355, "rack"), (229, "timer"), (478, "window2")]:
        if what == "oven": oven(s, x, night)
        elif what.startswith("window"): frame(s, x, 19 if what == "window" else 15, 4, 42, night)
        elif what == "rack": rack(s, x, night, int(x) % 97)
        else: timer(s, x, 25, 11, night)
    tile(s, 390, shop)(range(-3, 4))
    if not night: s.add("".join(f'<path d="M{x - 17} 42L{x - 60} 66H{x - 16}L{x + 17} 42Z" fill="#FFF6DA" opacity=".4"/>' for x, w in plan if w.startswith("window")))
    # the long table: white paper, flour, and dough on its way to the oven
    top, edge, leg = ("#FFFFFF", "#DED5C3", "#A08866") if not night else ("#E8D9BE", "#A08A6C", "#4A423D")
    s.add(f'<rect x="{LEFT}" y="63" width="{RIGHT - LEFT}" height="19" fill="{s.grad([(0, top), (.5, top), (1, edge)])}"/><path d="M{LEFT} 63H{RIGHT}" stroke="{edge}" stroke-width=".9"/>')
    raw, rim = ("#FAF3E2", "#D2C19C") if not night else ("#E6D8BE", "#9A8A72")
    def table():
        at = k = 0
        s.add("".join(f'<ellipse cx="{at + x}" cy="{y}" rx="{r}" ry="{n(r * .3)}" fill="#FFFFFF" opacity="{.9 if not night else .3}"/>' for x, y, r in ((214, 74, 34), (330, 75, 40), (440, 74, 36))))
        for x, r in ((226, 15), (398, 14), (434, 13)):
            s.add(f'<ellipse cx="{at + x}" cy="72" rx="{r}" ry="{n(r * .3)}" fill="{raw}" stroke="{rim}" stroke-width=".7"/><path d="{"".join(f"M{n(at + x + a)} {n(72 + b)}h.01" for a in range(-r + 5, r - 3, 3) for b in (-1.6, 0, 1.6))}" stroke="{rim}" stroke-width=".7" stroke-linecap="round"/>')
        pin, pl = ("#DCC7A2", "#A08866") if not night else ("#A8937A", "#66574A")
        for x, t in ((250, -9), (416, 7)): s.add(f'<g transform="translate({at + x} 69.4) rotate({t})"><rect x="-15" y="-2.3" width="30" height="4.6" rx="2.2" fill="{pin}" stroke="{pl}" stroke-width=".6"/><path d="M-19 0h4M15 0h4" stroke="{pl}" stroke-width="1.8" stroke-linecap="round"/></g>')
        sack(s, at + 318, 70, .92, night); sack(s, at + 336, 72, .82, night); sack(s, at + 462, 72, .9, night); sack(s, at + 306, 74, .74, night, True); sack(s, at + 480, 74, .8, night, True)
        s.shadow(at + 200, 77, 24, 3, night)
        peel(s, at + 180, 57.6, 76, 6, 40 + k, night)
        for i in range(5): s.add(f'<g transform="translate({at + 198 + (i % 2) * 1.6} {n(75.6 - i * 2.2)}) scale(1 .3)">'); baked(s, 0, 0, 14.6, i * .7, 60 + i, night); s.add("</g>")
    tile(s, 390, table)(range(-3, 4))
    return s


# ─── Arba Minim ───────────────────────────────────────────────────────────────────

def leaf(x, y, length, width, turn, fill, vein=None):
    return (f'<g transform="translate({n(x)} {n(y)}) rotate({n(turn)})"><path d="M0 0C{n(width)} {n(-length * .3)} {n(width * .8)} {n(-length * .72)} 0 {n(-length)}C{n(-width * .8)} {n(-length * .72)} {n(-width)} {n(-length * .3)} 0 0Z" fill="{fill}"/>'
            + (f'<path d="M0 -.4V{n(-length * .86)}" stroke="{vein}" stroke-width=".28"/>' if vein else "") + "</g>")


def lulav(s, x, y, turn, night):
    """The lulav in the middle with its back to us, three hadassim on the right and two aravos, a little lower, on the left."""
    H, V, H2 = ("#3E8F4B", "#A9DB9A", "#2F7A41") if not night else ("#3F8C62", "#A5D9AE", "#2F7455")
    A, AV, STEM = ("#8DBB62", "#DDF0B4", "#B8614A") if not night else ("#7FB077", "#CFEBBE", "#A56273")
    s.add(f'<g transform="translate({x} {y}) rotate({turn})">')
    for a, length in ((-20, 47), (-10.5, 53)):  # aravos: red stem, long narrow leaves
        s.add(f'<g transform="translate(-2 -6) rotate({a})"><path d="M0 0Q-1 {n(-length * .5)} -.4 {-length}" fill="none" stroke="{STEM}" stroke-width=".95"/>'
              + "".join(leaf(-.6, -12 - i * 5, 12, 1.75, (-31 if i % 2 else 25) * (1 - i * .02), A, AV) for i in range(int((length - 12) / 5) + 1)) + leaf(-.4, -length + 2, 9.5, 1.6, -4, A, AV) + "</g>")
    for a, length in ((25, 55), (16.5, 60), (8.5, 64)):  # hadassim: leaves in threes, from the same height on the stem
        s.add(f'<g transform="translate(2 -6) rotate({a})"><path d="M0 0V{-length}" stroke="#8A6A45" stroke-width="1"/>'
              + "".join(leaf(0, -10 - i * 5.2, 7.4, 2.1, -44, H2, V) + leaf(0, -10 - i * 5.2, 7.4, 2.1, 44, H2, V) + leaf(0, -9.4 - i * 5.2, 7, 2, 0, H, V) for i in range(int((length - 10) / 5.2) + 1)) + "</g>")
    spine = s.grad([(0, "#7FA84A"), (.36, "#A9CC68"), (.5, "#EFF3B8"), (.64, "#A9CC68"), (1, "#6F9A40")] if not night else [(0, "#6B9A5C"), (.36, "#93C07A"), (.5, "#E6F0B8"), (.64, "#93C07A"), (1, "#5C8C55")], "h")
    s.add(f'<path d="M-2.7 -4L-3.6 -34Q-3.5 -66 0 -88Q3.5 -66 3.6 -34L2.7 -4Z" fill="{spine}" stroke="#5F8A3A" stroke-width=".4"/>',
          '<path d="' + "".join(f"M-.7 {-18 - i * 7}L{n(-3.2 + i * .16)} {-25 - i * 7}M.7 {-18 - i * 7}L{n(3.2 - i * .16)} {-25 - i * 7}" for i in range(8)) + '" stroke="#5F8A3A" stroke-width=".45" opacity=".75" fill="none"/>')
    for yy in (-25, -36): s.add(f'<path d="M-3.9 {yy}Q0 {yy + 1.7} 3.9 {yy}" fill="none" stroke="#E7D48A" stroke-width="1.5" stroke-linecap="round"/>')
    weave = s.grad([(0, "#C9B65E"), (.5, "#F6E9A6"), (1, "#C2AC55")], "h")
    s.add(f'<path d="M-6.6 -19Q0 -16.6 6.6 -19L4.4 1Q0 2.6 -4.4 1Z" fill="{weave}" stroke="#A8924A" stroke-width=".5"/>',
          '<path d="M-6.2 -14.5L0 -9.5L6.2 -14.5M-5.7 -9.5L0 -4.5L5.7 -9.5M-5.2 -4.5L0 .6L5.2 -4.5M-6.4 -17L-1.6 -13L4.6 -1M6.4 -17L1.6 -13L-4.6 -1" fill="none" stroke="#A8924A" stroke-width=".5" opacity=".8"/></g>')


def esrog(s, x, y, k, turn, night):
    """Broad low down, narrowing to a shoulder and the pitam, with soft uneven bumps. Not a lemon, not a pear."""
    fill = s.grad([(0, "#FFFAC2"), (.35, "#FFEC6E"), (.75, "#F7D040"), (1, "#DDA62A")] if not night else [(0, "#FFF6B4"), (.35, "#FBE16A"), (.75, "#E6BC44"), (1, "#BD8A32")], "r", 'cx=".36" cy=".42" r=".74"')
    # half the outline, from the shoulder down: (how far out, how far down)
    half = [(3.4, -16.8), (7.6, -15), (9.2, -11.8), (11.2, -8.6), (11.4, -5.2), (13, -2), (12.8, 2), (13.5, 5.6), (12.3, 9.6), (10.6, 12.8), (6.6, 15.6), (2.6, 16.4)]
    pts = half + [(-px + (.5 if i % 2 else -.3), py + (.7 if i % 3 else -.5)) for i, (px, py) in reversed(list(enumerate(half)))]
    mid = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in zip(pts, pts[1:] + pts[:1])]
    d = f"M{n(mid[-1][0])} {n(mid[-1][1])}" + "".join(f"Q{n(p[0])} {n(p[1])} {n(m[0])} {n(m[1])}" for p, m in zip(pts, mid)) + "Z"
    s.add(f'<g transform="translate({x} {y}) rotate({turn}) scale({k})"><path d="M-1.6 15.4Q-1 18.4 0 18.6Q1.2 18.4 1.6 15.4Z" fill="#7C9A45"/>',
          f'<path d="M-1.5 -15.6L-.8 -20.2H.8L1.5 -15.6Z" fill="#CDA54E"/><ellipse cy="-20.6" rx="1.7" ry="1.2" fill="#A87A34"/>', f'<path d="{d}" fill="{fill}" stroke="#CF9A2C" stroke-width=".6"/>')
    # bumps: few, uneven, each a soft shadow with light on its upper left
    for px, py, r in ((-2.4, -12.2, 1.5), (3.2, -10.4, 1.7), (-5.6, -7, 1.7), (.4, -6, 1.9), (6, -4.6, 1.7), (-8.4, -.6, 1.8), (-2.6, 0, 2.1), (3.4, .8, 2.1), (9, 2.2, 1.7), (-6, 5.4, 2.1), (.6, 6.2, 2.3), (6.4, 7.2, 2), (-9.4, 6.6, 1.5), (-2.8, 11.2, 1.9), (3.4, 12, 1.7)):
        s.add(f'<ellipse cx="{n(px + .5)}" cy="{n(py + .7)}" rx="{n(r)}" ry="{n(r * .8)}" fill="#C98F22" opacity=".26"/><ellipse cx="{px}" cy="{py}" rx="{n(r * .86)}" ry="{n(r * .68)}" fill="#FFF6AE" opacity=".5"/>')
    s.add('<ellipse cx="-5.4" cy="-1" rx="1.8" ry="5.4" fill="#FFFFFF" opacity=".4" transform="rotate(16 -5.4 -1)"/></g>')


def willow(s, x, length, night, seed):
    """Aravos hanging down from the top edge."""
    q, green, vein, stem = random.Random(seed), *(("#93C46B", "#DDF0B4", "#B8614A") if not night else ("#5F9A8C", "#B5DCC4", "#8A5F80"))
    s.add(f'<path d="M{x} -2Q{x + 3} {length * .5:.1f} {x + 1} {length}" fill="none" stroke="{stem}" stroke-width=".8"/>'
          + "".join(leaf(x + 2.2 * math.sin(i / 3), 1 + i * 3.6, 9 + q.random() * 2.4, 1.5, 180 + (-34 if i % 2 else 30) + q.random() * 8, green, vein) for i in range(int(length / 3.6))))


def palm(s, x, y, k, night):
    """The date palm the lulav comes from."""
    dark, light, trunk = ("#3E8F4B", "#74B96B", "#B58C5E") if not night else ("#1F5F63", "#36807D", "#5C5674")
    s.add(f'<g transform="translate({x} {y}) scale({k})"><path d="M-1.8 2Q-.4 -18 .4 -36H2.6Q2.6 -18 3 2Z" fill="{trunk}"/><path d="{"".join(f"M-1.4 {-3 - i * 4.6:.1f}h4" for i in range(7))}" stroke="#00000022" stroke-width=".7"/>'
          + "".join(f'<path d="M1.4 -36Q{1.4 + 11 * math.sin(math.radians(a)):.1f} {-36 - 13 * math.cos(math.radians(a * .72)):.1f} {1.4 + 19 * math.sin(math.radians(a)):.1f} {-36 - 15 * math.cos(math.radians(a)) + 4:.1f}Q{1.4 + 10 * math.sin(math.radians(a)):.1f} {-36 - 7.6 * math.cos(math.radians(a * .72)):.1f} 1.4 -36Z" fill="{dark if i % 2 else light}"/>' for i, a in enumerate((-118, 118, -88, 88, -58, 58, -28, 28, 0))) + "</g>")


def minim_sky(night):
    s = Scene("arba minim sky")
    if night:
        s.band(0, 82, s.grad([(0, "#04201F"), (.55, "#0E4440"), (1, "#3C7A68")])); s.stars(230, 50)
        for x, y, r in ((262, 12, 2), (300, 26, 1.7), (-130, 14, 2), (660, 16, 2)): s.twinkle(x, y, r)
    else:
        s.band(0, 82, s.grad([(0, "#8FCBF4"), (.5, "#CDE8F8"), (.85, "#FFF3D2")])); s.glow(281, 20, 80, "#FFE9AE", .9, 46)
        for x, y, k in ((258, 26, .56), (306, 14, .5), (-130, 20, .7), (640, 18, .7), (890, 22, .7)): s.cloud(x, y, k)
    return s


def alley(s, night):
    """Old stone houses behind the stalls, with arched windows and domes."""
    q = random.Random(8)
    tones = ("#F1DFBB", "#E9D2A6", "#F6E8CB") if not night else ("#2A6159", "#22544E", "#337066")
    line, shade, warm = ("#CFAF7C", "#C79F6A", "#8FB6CE") if not night else ("#123A36", "#123A36", "#FFD98C")
    x = LEFT
    while x < RIGHT:
        w = q.uniform(34, 58); mid = x + w / 2
        h = q.uniform(8, 20) if not 236 < mid < 322 else 34  # low by the sun and the moon
        s.add(f'<path d="M{n(x)} 82V{n(h)}H{n(x + w)}V82Z" fill="{q.choice(tones)}" stroke="{line}" stroke-width=".6"/>')
        if q.random() < .4 and h < 30: s.add(f'<path d="M{n(x + w * .2)} {n(h)}A{n(w * .3)} {n(w * .24)} 0 0 1 {n(x + w * .8)} {n(h)}Z" fill="{q.choice(tones)}" stroke="{line}" stroke-width=".6"/>')
        for k in range(int(w // 17)):
            a = x + 10 + k * 17
            s.add(f'<path d="M{n(a - 3.4)} {n(h + 17)}V{n(h + 9)}a3.4 3.4 0 0 1 6.8 0V{n(h + 17)}Z" fill="{warm if q.random() < .75 or not night else shade}" stroke="{line}" stroke-width=".7"/>')
        s.add("".join(f'<path d="M{n(x + q.uniform(2, w - 8))} {n(q.uniform(h + 3, 60))}h{n(q.uniform(3, 6))}" stroke="{line}" stroke-width=".7" opacity=".7"/>' for _ in range(7)))
        x += w


def awning(s, x0, x1, y, drop, colors, night):
    a, b, line = colors
    k = max(4, round((x1 - x0) / 11)); w = (x1 - x0) / k
    for i in range(k):
        l, r = x0 + i * w, x0 + (i + 1) * w
        tl, tr = x0 + 5 + (l - x0) * (x1 - x0 - 10) / (x1 - x0), x0 + 5 + (r - x0) * (x1 - x0 - 10) / (x1 - x0)
        s.add(f'<path d="M{n(tl)} {y}H{n(tr)}L{n(r)} {y + drop}A{n(w / 2)} {n(w * .42)} 0 0 1 {n(l)} {y + drop}Z" fill="{a if i % 2 == 0 else b}" stroke="{line}" stroke-width=".5"/>')
    s.add(f'<path d="M{n(x0 + 5)} {y}H{n(x1 - 5)}" stroke="{line}" stroke-width="1.4" stroke-linecap="round"/>')


def esrog_box(s, x, y, k, night, seed):
    """An esrog on flax in its open white box."""
    a, b, c = ("#FFFFFF", "#C9BFA8", "#FBEFC9") if not night else ("#E9EFDC", "#8FA88C", "#F6E6C4")
    s.add(f'<g transform="translate({x} {y}) scale({k})"><path d="M-11 -20L-9 -9H9L11 -20Z" fill="{a}" stroke="{b}" stroke-width=".7" stroke-linejoin="round"/><path d="M-9 -9V1H9V-9Z" fill="{a}" stroke="{b}" stroke-width=".7"/>')
    esrog(s, 0, -9.4, .46, (seed % 5 - 2) * 7, night)
    s.add(f'<path d="M-9 -4.4Q-6 -7.4 -3 -4.6T3 -4.6T9 -4.4V1H-9Z" fill="{c}"/><path d="M-9 -3.4H9V1H-9Z" fill="{a}" stroke="{b}" stroke-width=".7"/></g>')


def bucket(s, x, y, k, night, what):
    """A tin bucket of aravos, or of hadassim."""
    a = s.grad([(0, "#8FA0B4"), (.3, "#EDF2F7"), (.6, "#B9C5D3"), (1, "#7F90A6")] if not night else [(0, "#4E7A78"), (.3, "#D3E6DE"), (.6, "#8DB0A8"), (1, "#3F6664")], "h")
    green, vein, stem = (("#8FC466", "#DDF0B4", "#B8614A") if what == "willow" else ("#2F8B4C", "#8ED08C", "#5E7A3C")) if not night else (("#7FB98E", "#CDEBC8", "#B07A5E") if what == "willow" else ("#2C8A72", "#8AD0B0", "#4E7058"))
    s.add(f'<g transform="translate({x} {y}) scale({k})">')
    for i, t in enumerate((-30, -19, -8, 4, 15, 27)):
        s.add(f'<g transform="translate({n(t * .14)} -10) rotate({t})"><path d="M0 0V-25" stroke="{stem}" stroke-width="1"/>' + "".join(leaf(0, -3 - j * 3, 8.4 if what == "willow" else 5.2, 1.6 if what == "willow" else 2, (-1 if j % 2 else 1) * (36 if what == "willow" else 52), green, vein) for j in range(8)) + leaf(0, -24, 7, 1.7, 0, green, vein) + "</g>")
    s.add(f'<path d="M-9 -13H9L6.8 1H-6.8Z" fill="{a}" stroke="#6E7F96" stroke-width=".6" stroke-linejoin="round"/><path d="M-9.6 -13H9.6" stroke="#6E7F96" stroke-width="1.4" stroke-linecap="round"/></g>')


def upright(s, x, y, h, night, t=0):
    """A lulav standing by itself."""
    a, b, c = ("#5DAE55", "#2F7D45", "#D9F0B4") if not night else ("#4FA77E", "#246B5C", "#CDEBC8")
    s.add(f'<g transform="translate({x} {y}) rotate({t})"><path d="M-2 0C-3 {n(-h * .5)} -1.8 {n(-h * .85)} 0 {-h}C1.8 {n(-h * .85)} 3 {n(-h * .5)} 2 0Z" fill="{a}" stroke="{b}" stroke-width=".6"/><path d="M0 -1V{n(-h * .9)}" stroke="{c}" stroke-width=".7"/><path d="M-2.3 {n(-h * .2)}h4.6M-2.5 {n(-h * .3)}h5" stroke="{b}" stroke-width="1"/></g>')


def lights(s, x0, x1, y, night):
    """Bulbs on a string between the stalls."""
    wire = "#8A7350" if not night else "#8FB79F"
    s.add(f'<path d="M{x0} {y}Q{(x0 + x1) / 2} {y + 9} {x1} {y}" fill="none" stroke="{wire}" stroke-width=".6"/>')
    k = max(3, int((x1 - x0) / 11))
    for i in range(1, k):
        t = i / k; x, yy = x0 + (x1 - x0) * t, y + 18 * t * (1 - t)
        if night: s.glow(x, yy + 2, 8, "#FFE39A", .8)
        s.add(f'<ellipse cx="{n(x)}" cy="{n(yy + 1.9)}" rx="1.5" ry="2" fill="{"#FFF0C0" if not night else "#FFF3C4"}" stroke="{"#D9B25F" if not night else "#FFD98C"}" stroke-width=".5"/>')


def stall(s, x0, x1, colors, goods, night, seed):
    """One stall: posts, an awning, a back wall in the shade, and what it sells on a wooden counter."""
    wood, edge, back = ("#D7A468", "#9E6B38", "#8C6A4A") if not night else ("#A07E50", "#5C4427", "#143F39")
    s.add(f'<rect x="{x0 + 3}" y="14" width="{x1 - x0 - 6}" height="44" fill="{back}" opacity="{.62 if not night else .9}"/>')
    if night: s.glow((x0 + x1) / 2, 36, (x1 - x0) * .6, "#FFCF86", .75, 32)
    s.add(f'<path d="M{x0 + 4} 10V80M{x1 - 4} 10V80" stroke="{edge}" stroke-width="3.2"/><path d="M{x0 + 4} 10V80M{x1 - 4} 10V80" stroke="{wood}" stroke-width="2.2"/>')
    goods()
    s.add(f'<rect x="{x0 - 2}" y="64" width="{x1 - x0 + 4}" height="18" fill="{s.grad([(0, "#E3B478"), (1, "#C08A4E")] if not night else [(0, "#B08D5C"), (1, "#6E5230")])}" stroke="{edge}" stroke-width=".7"/><path d="M{x0 - 2} 68.4H{x1 + 2}M{x0 - 2} 75H{x1 + 2}" stroke="{edge}" stroke-width=".6" opacity=".7"/><rect x="{x0 - 4}" y="61.6" width="{x1 - x0 + 8}" height="3.6" rx="1" fill="{wood}" stroke="{edge}" stroke-width=".6"/>')
    awning(s, x0 - 5, x1 + 5, 3, 12, colors, night)


def glass(s, x, y, night):
    """A magnifying glass, for checking the pitam."""
    a = "#8A5A34" if not night else "#C79A64"
    s.add(f'<path d="M{x + 5.6} {y + 5.6}l8 8" stroke="{a}" stroke-width="2.6" stroke-linecap="round"/><circle cx="{x}" cy="{y}" r="7.6" fill="#EAF7FF" fill-opacity=".34" stroke="{"#B98A34" if not night else "#FFD98C"}" stroke-width="1.7"/><path d="M{x - 4.6} {y - 1}a4.8 4.8 0 0 1 3 -3.6" fill="none" stroke="#FFFFFF" stroke-width="1.2" stroke-linecap="round"/>')


def minim_front(night):
    """The arba minim shuk: esrogim in their boxes, lulavim standing in rows, buckets of hadassim and aravos, and a glass to check with.
    The sky is open over the houses, for the sun and the moon."""
    s = Scene("arba minim")
    alley(s, night)
    ground = s.grad([(0, "#EAD3A6"), (1, "#D4B57E")] if not night else [(0, "#1F4F47"), (1, "#0E342F")])
    s.band(66, 16, ground)
    green = ("#3E9A5A", "#FFFBEA", "#2A7442") if not night else ("#2F8068", "#EDF2DC", "#1C5450")
    yellow = ("#F4CB46", "#FFFBEA", "#C99A20") if not night else ("#D9AE52", "#F6F1D6", "#8F6E40")
    wood, edge = ("#C08A4E", "#8A5C30") if not night else ("#8E6E44", "#523C22")
    def esrogim(x0, x1):
        def draw():
            a = int((x1 - x0 - 14) / 17)
            s.add(f'<rect x="{x0 + 5}" y="42" width="{x1 - x0 - 10}" height="2.4" fill="{wood}" stroke="{edge}" stroke-width=".5"/>')
            for i in range(a): esrog_box(s, x0 + 15 + i * 17, 41.6, .72, night, i + 1)
            for i in range(a): esrog_box(s, x0 + 15 + i * 17, 61.4, .84, night, i + 3)
        return draw
    def lulavim(x0, x1):
        def draw():
            a = x0 + 9
            i = 0
            while a < x1 - 38: upright(s, a, 62, 40 + (i * 7) % 6, night, (i % 3 - 1) * 2.6); a += 6.4; i += 1
            s.add(f'<rect x="{x0 + 5}" y="50" width="{n(a - x0 - 6)}" height="12" fill="{wood}" stroke="{edge}" stroke-width=".6"/><path d="M{x0 + 5} 54h{n(a - x0 - 6)}M{x0 + 5} 58h{n(a - x0 - 6)}" stroke="{edge}" stroke-width=".5"/>')
            bucket(s, x1 - 25, 61, .8, night, "hadas"); bucket(s, x1 - 11, 61.4, .7, night, "willow")
        return draw
    def side():
        at, k = 0, 2
        stall(s, at + 338, at + 440, yellow, esrogim(at + 338, at + 440), night, k)
        lights(s, at + 445, at + 508, 16, night); lights(s, at + 258, at + 334, 3.4, night)  # above the sun and the moon
        bucket(s, at + 460, 80, 1.1, night, "hadas"); bucket(s, at + 486, 81, 1.05, night, "willow")
    def ours():  # the one a phone shows, with the best of everything on its counter
            def best():
                for i in range(5): upright(s, 124 + i * 6.6, 62, 44 - (i * 7) % 6, night, (i % 3 - 1) * 2.4)
                s.add(f'<rect x="119" y="50" width="36" height="12" fill="{wood}" stroke="{edge}" stroke-width=".6"/><path d="M119 54h36M119 58h36" stroke="{edge}" stroke-width=".5"/>')
                s.add(f'<rect x="160" y="40.6" width="88" height="2.2" fill="{wood}" stroke="{edge}" stroke-width=".5"/>')
                for i in range(5): esrog_box(s, 169 + i * 17, 40.2, .7, night, i + 1)
                esrog_box(s, 172, 61.4, 1.05, night, 2); esrog_box(s, 196, 61.4, 1.05, night, 4)
                bucket(s, 240, 61.2, .84, night, "hadas")
            stall(s, 114, 254, green, best, night, 1)
            esrog(s, 218, 53.4, .52, 6, night); glass(s, 221, 52, night)
            bucket(s, 268, 80, 1.15, night, "willow"); bucket(s, 296, 81, 1, night, "hadas")
    def other():
        stall(s, 114, 254, green, lulavim(114, 254), night, 1); bucket(s, 270, 80, 1.1, night, "willow"); bucket(s, 296, 81, 1, night, "hadas")
    tile(s, 410, side)(range(-3, 4))
    tile(s, 410, other)((-3, -2, -1, 1, 2, 3))
    ours()
    return s


def piece(name): return (Path(__file__).parent / "pieces" / f"{name}.svg").read_text().strip()


def tree(s, x, y, k, night):
    """An apple tree: one round green top, a lighter side, and apples."""
    dark, light, trunk, red = ("#86B06A", "#A2C67E", "#A98467", "#D8434B") if not night else ("#5E1C38", "#742645", "#4A142B", "#F0797C")
    s.add(f'<g transform="translate({n(x)} {n(y)}) scale({n(k)})"><path d="M-1 0L-.7 -7H.7L1 0Z" fill="{trunk}"/><path d="M-7.6 -8.4C-9.4 -13.6 -4.6 -18.6 .4 -17.8C5.6 -18.4 9.4 -13.4 7.6 -8.6C6 -4.6 -5.8 -4.6 -7.6 -8.4Z" fill="{dark}"/>'
          f'<path d="M-6.4 -9.8C-7 -13.8 -3.6 -17 0 -16.6C2.4 -13.4 .6 -8.6 -3 -7.4C-5 -7.2 -6 -8.2 -6.4 -9.8Z" fill="{light}"/><path d="M-4 -10.4h.01M.8 -13.6h.01M4.4 -10.4h.01M.6 -8h.01" stroke="{red}" stroke-width="2" stroke-linecap="round"/></g>')


def bough(s, x, flip, night, seed):
    """A leafy branch with two apples, hanging in from above."""
    q, side = random.Random(seed), -1 if flip else 1
    s.add(f'<g transform="translate({x} 0) scale({side} 1)"><path d="M-8 -2Q14 1 44 6" fill="none" stroke="{"#A98467" if not night else "#7E3148"}" stroke-width="1.4" stroke-linecap="round"/>')
    for i in range(13):
        t = i / 12
        px, py, a = -4 + 48 * t, -1.4 + 7.4 * t, (35 if i % 2 else -30) + q.randint(-10, 10)
        c = (("#7DBB6E", "#5FA25B") if not night else ("#8A3350", "#712843"))[i % 2]
        s.add(f'<path d="M0 0Q3 -2.6 7 0Q3 2.6 0 0Z" fill="{c}" transform="translate({n(px)} {n(py)}) rotate({a})"/>')
    for px, py in ((14, 3.4), (33, 6.2)):
        s.add(f'<path d="M{px} {py - 2}v2.4" stroke="#8A6A4F" stroke-width=".6"/><path d="M{px} {py + .8}c-3.6 -1.9 -5.2 1.4 -4 4c1 2.6 2.6 2.9 4 2.1c1.4 .8 3 .5 4 -2.1c1.2 -2.6 -.4 -5.9 -4 -4Z" fill="{"#DB3F48" if not night else "#E0555E"}"/><path d="M{px - 2.2} {py + 2.4}q-.8 1.2 0 2.4" fill="none" stroke="#FFFFFF" stroke-width=".7" stroke-linecap="round" opacity=".6"/>')
    s.add("</g>")


def apple_sky(night):
    s = Scene("apple sky")
    if night:
        s.band(0, 82, s.grad([(0, "#3A0D22"), (.32, "#661A35"), (.62, "#B0485A"), (1, "#B0485A")])); s.stars(200, 32)
        for x, y in ((130, 9), (330, 12), (-120, 11), (560, 8), (820, 14), (-400, 9)): s.twinkle(x, y, 2.3, "#FFE9D0")
    else:
        s.band(0, 82, s.grad([(0, "#FBD581"), (.34, "#FDE5AE"), (.62, "#FFF7E3"), (1, "#FFF7E3")])); s.glow(276, 20, 74, "#FFF0C0", .8, 36)
        for x, y, k in ((140, 21, 3.2), (320, 25, 3), (-90, 18, 4), (-300, 22, 4), (-560, 17, 4), (470, 19, 4), (690, 23, 4), (930, 17, 4)): s.cloud(x, y, k)
    return s


def apple_front(night):
    s = Scene("apple")
    s.hills(47, 12, 190, "#D3DDA0" if not night else "#7A2440", 13); s.hills(55, 9, 130, "#B4CD86" if not night else "#631B35", 18)
    q = random.Random(4)
    for i, x in enumerate(range(-770, 1170, 27)):
        if not 140 < x < 262: tree(s, x + q.randint(-4, 4), 60 + q.random() * 3, .95 + q.random() * .35, night)
    for x, flip in ((104, False), (322, True), (-330, False), (-560, True), (560, False), (840, True), (1040, False)): bough(s, x, flip, night, x)
    s.cloth(62, night, "#CF4A52" if not night else "#8A2438", warm=True)
    s.shadow(195, 78, 60, 4.5, night)
    s.add(piece("apple-and-honey"))
    return s


CENTERS = range(195 - 230 * 5, 1300, 230)  # Chanukah's windows


def chanukah_sky(night):
    s = Scene("chanukah sky")
    if night:
        s.band(0, 82, s.grad([(0, "#0A1650"), (.5, "#1C3390"), (.85, "#4560BE"), (1, "#4560BE")])); s.stars(230, 44)
        for x, y in ((139, 24), (265, 34), (-60, 14), (400, 18), (640, 12), (880, 20), (-290, 16), (-520, 12)): s.twinkle(x, y, 2.4)
    else:
        s.band(0, 82, s.grad([(0, "#83BDF4"), (.5, "#BEDDFB"), (.85, "#F2F7FF"), (1, "#F2F7FF")])); s.glow(272, 22, 66, "#FFFBEA", .8, 34)
        for x, y, k in ((139, 27, 3), (262, 37, 2.6), (-40, 20, 4), (420, 23, 4), (650, 18, 4), (870, 24, 4), (-270, 19, 4), (-500, 23, 4)): s.cloud(x, y, k)
    return s


def chanukah_front(night):
    s, q = Scene("chanukah"), random.Random(11)
    # The rooftops across the street, with a menorah's light in some of the windows.
    far, near, dome, lit = ("#D3E1F6", "#E9F0FC", "#F3E2B8", "#B4C9EA") if not night else ("#25398F", "#1B2D7C", "#33489F", "#FFE7AE")
    for layer, (color, low, tall, wide) in enumerate(((far, 47, 9, 21), (near, 54, 9, 25))):
        x = LEFT
        while x < RIGHT:
            w, top = wide * (.75 + q.random() * .6), low - q.random() * tall
            if q.random() < .3: s.add(f'<path d="M{n(x + w * .2)} {n(top)}A{n(w * .3)} {n(w * .32)} 0 0 1 {n(x + w * .8)} {n(top)}Z" fill="{dome}"/>')
            s.add(f'<path d="M{n(x)} {n(top)}H{n(x + w)}V74H{n(x)}Z" fill="{color}"/>')
            if layer:
                for k in range(int(w // 9)):
                    on = not night or q.random() < .6
                    s.add(f'<path d="M{n(x + 4 + k * 9)} {n(top + 12)}V{n(top + 7.4)}a1.7 1.9 0 0 1 3.4 0V{n(top + 12)}Z" fill="{lit if on else "#2A3F9A"}"/>')
            x += w + .4
    # The wall, with arched windows cut out of it.
    wall, line, frame, shade = ("#C4D8F5", "#AFC7EC", "#FFFFFF", "#DCE8FB") if not night else ("#16277A", "#22368F", "#7F97E6", "#4259B4")
    arch = lambda c, g: f"M{c - 88 + g} 72V34C{c - 88 + g} {4 + g} {c - 50} {2 + g} {c} {2 + g}S{c + 88 - g} {4 + g} {c + 88 - g} 34V72Z"
    s.add(f'<path d="M{LEFT} 0H{RIGHT}V72H{LEFT}Z{"".join(arch(c, 0) for c in CENTERS)}" fill="{wall}" fill-rule="evenodd"/>')
    s.add(f'<path d="{"".join(f"M{c + 93} {y}h44" for c in CENTERS for y in (15, 29, 43, 57))}{"".join(f"M{c + 115 + (7 if i % 2 else -7)} {y}v14" for c in CENTERS for i, y in enumerate((1, 15, 29, 43, 57)))}" stroke="{line}" stroke-width=".9" fill="none"/>')
    for c in CENTERS:
        s.add(f'<path d="{arch(c, 0)}" fill="none" stroke="{shade}" stroke-width="4.4"/><path d="{arch(c, 1)}" fill="none" stroke="{frame}" stroke-width="2"/><path d="M{c} 3V72M{c - 87} 36H{c + 87}" stroke="{frame}" stroke-width="1.3"/>')
    s.band(71, 11, s.grad([(0, "#FFFFFF"), (.4, "#EDF3FE"), (1, "#CFDDF5")] if not night else [(0, "#93A8EC"), (.35, "#5D76CC"), (1, "#32479F")]))
    s.add(f'<path d="M{LEFT} 71H{RIGHT}" stroke="{"#FFFFFF" if not night else "#C3D0FF"}" stroke-width=".9"/>')
    if night: s.glow(195, 18, 74, "#FFE6A8", .55, 40)
    s.shadow(195, 75, 34, 3.4, night)
    s.add(piece("menorah-night" if night else "menorah-day"))
    return s


def apple(s, x, y, k):
    s.add(f'<g transform="translate({x} {y}) scale({k})"><path d="M0 -8Q-.6 -12 1.6 -14" fill="none" stroke="#8A6A4F" stroke-width="1.6" stroke-linecap="round"/><path d="M1 -10Q4 -15.4 9.4 -13Q7.4 -8.4 1 -10Z" fill="#6FB06A"/>'
          f'<path d="M0 -8.2C-7.6 -12.4 -13.4 -7 -12.2 .4C-11 9 -6 13.4 0 10.8C6 13.4 11 9 12.2 .4C13.4 -7 7.6 -12.4 0 -8.2Z" fill="{s.grad([(0, "#F0686B"), (.55, "#D93A44"), (1, "#B92B3A")])}"/><path d="M-8 -4.4Q-10 .4 -7.6 4.6" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity=".55"/></g>')


def main():
    for name, k, draw in (("matza", 1.02, lambda c: matza(c, 0, 0, 14.2, .3, 11, False)), ("arba-minim", .96, lambda c: esrog(c, 0, 1.4, 1, 8, False)), ("apple-honey", 1, lambda c: apple(c, 0, 0, 1.06))):
        # The page draws the row lower than it is here, so each picture is stretched taller to come out right.
        c = Scene(name + " counter")
        draw(c)
        (THEMES / name).mkdir(parents=True, exist_ok=True)
        (THEMES / name / "counter.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 54" preserveAspectRatio="none"><defs>' + "".join(c.defs) + '<g id="one">' + "".join(c.body) + "</g></defs>"
            + "".join(f'<use href="#one" transform="translate({16 + 32 * i} {24.5 if i % 2 else 29.5}) scale({k} {n(k * 1.42)})"/>' for i in range(10)) + "</svg>\n")
    # The moon is the one you'd see: full on the 15th for Pesach and Sukkos, a sliver on Rosh Hashanah and at the end of Kislev.
    gold, full = skies.sun("#FFDA7A", "#FFF3C6", 11), skies.moon("#FBEACB", "#FFEBC0", 11, "full", "#EBD3A8")
    pale, sliver, cool = skies.sun("#FFE9AE", "#FFFFFF", 11), skies.moon("#FFE9C4", "#FFEBC0", 11, "new"), skies.moon("#EEF2FF", "#DDE6FF", 10, "new")
    inside = lambda text: re.sub(r"^<svg[^>]*>|</svg>\s*$", "", text.strip())
    # name: (sky, front, sun, moon, where they sit and how big their pictures are)
    scenes = {"matza": (matza_sky, matza_front, gold, full, 279, 19, 58), "arba-minim": (minim_sky, minim_front, gold, full, 281, 20, 52),
              "apple-honey": (apple_sky, apple_front, gold, sliver, 278, 24, 58), "chanukah": (chanukah_sky, chanukah_front, pale, cool, 268, 24, 58)}
    for name, (sky, front, day_sun, night_moon, x, y, size) in scenes.items():
        folder = THEMES / name
        folder.mkdir(parents=True, exist_ok=True)
        for mode, preview, body in (("day", "light", day_sun), ("night", "dark", night_moon)):
            back, face = sky(mode == "night").svg(), front(mode == "night").svg()
            (folder / f"sky-{mode}.svg").write_text(back)
            (folder / f"{mode}.svg").write_text(face)
            own = inside(back).replace('id="', 'id="s').replace("url(#", "url(#s").replace('href="#', 'href="#s')
            orb = inside(body).replace('id="', 'id="b').replace("url(#", "url(#b")
            (folder / f"preview-{preview}.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="122 0 180 82" preserveAspectRatio="xMidYMid slice">'
                f'{own}<g transform="translate({n(x - size / 2)} {n(y - size / 2)}) scale({n(size / 100)})">{orb}</g>{inside(face)}</svg>\n')
        (folder / "sun.svg").write_text(day_sun)
        (folder / "moon.svg").write_text(night_moon)


if __name__ == "__main__":
    main()
