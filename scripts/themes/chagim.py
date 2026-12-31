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
        s.band(0, 82, s.grad([(0, "#D6E2E8"), (.45, "#EEF1EE"), (.8, "#FBF3E0")])); s.glow(286, 19, 60, "#FFE7AE", .9, 40)
        for x, y, k in ((292, 28, 5),): s.cloud(x, y, k)
    return s


def oven(s, x, night):
    """The oven: a plastered dome, a ring of stones around the mouth, and the fire burning on both sides of the floor."""
    lit, mid, dark, line = ("#FFFDF7", "#EFE7D8", "#CFC3AE", "#A5957C") if not night else ("#8E7C6A", "#5F5147", "#362D28", "#241D1A")
    stone, stone2, joint = ("#F5ECDB", "#E3D6BF", "#9A8A72") if not night else ("#B39A7A", "#8F7961", "#352B26")
    w, top = 64, 3
    dome = f"M{x - w} 60V40C{x - w} 14 {x - 40} {top} {x} {top}S{x + w} 14 {x + w} 40V60Z"
    s.add(f'<path d="M{x + 12} 9V-3H{x + 34}V15Z" fill="{mid}" stroke="{line}" stroke-width=".6"/><path d="{dome}" fill="{s.grad([(0, dark), (.2, mid), (.42, lit), (.74, mid), (1, dark)], "h")}" stroke="{line}" stroke-width=".8"/>')
    # a few stones showing through the plaster
    for a, b, k in ((-52, 34, 9), (-47, 38.6, 8), (-55, 43.2, 8), (46, 30, 8), (42, 34.6, 10), (47, 39.2, 8), (-30, 12, 8), (24, 10.6, 8)):
        s.add(f'<rect x="{x + a}" y="{b}" width="{k}" height="3.8" rx="1.1" fill="{stone2}" stroke="{joint}" stroke-width=".4" opacity=".75"/>')
    if night: s.glow(x, 44, 92, "#FFC27A", .55, 44)
    r, R, cy, sq = 35, 43.5, 52, .84  # the mouth, the outside of its ring, and how flat they are
    arc = lambda q: f"M{x - q} 58V{cy}A{q} {n(q * sq)} 0 0 1 {x + q} {cy}V58Z"
    s.add(f'<path d="{arc(R)}" fill="{joint}"/>')
    k = 13
    for i in range(k):
        a0, a1 = math.pi * (i + .06) / k, math.pi * (i + .94) / k
        pt = lambda q, a: f"{n(x - q * math.cos(a))} {n(cy - q * sq * math.sin(a))}"
        s.add(f'<path d="M{pt(r + .6, a0)}L{pt(R - .5, a0)}A{R} {n(R * sq)} 0 0 1 {pt(R - .5, a1)}L{pt(r + .6, a1)}A{r} {n(r * sq)} 0 0 0 {pt(r + .6, a0)}Z" fill="{s.grad([(0, stone), (1, stone2)])}"/>')
    for m in (-1, 1): s.add(f'<rect x="{n(x + m * (r + R) / 2 - 3.9)}" y="{cy + .5}" width="7.8" height="6" fill="{stone2}"/>')
    # inside: black at the top, and glowing low down where the fire is
    s.add(f'<path d="{arc(r)}" fill="{s.grad([(0, "#1A1210"), (.45, "#3A1D14"), (.78, "#8C3A1A"), (1, "#D97A30")])}"/>')
    s.count += 1; clip = f"mouth{s.count}"
    s.defs.append(f'<clipPath id="{clip}"><path d="{arc(r)}"/></clipPath>'); s.add(f'<g clip-path="url(#{clip})">')
    for m in (-1, 1): s.glow(x + m * 23, 50, 24, "#FFB45A", .95, 24)
    flame, core = s.grad([(0, "#F9B95A"), (.5, "#F48A34"), (1, "#D9552A")]), s.grad([(0, "#FFF3BE"), (1, "#FFCB6A")])
    for m in (-1, 1):
        for a, h, w in ((31, 17, 4.6), (25, 25, 5.6), (18.6, 18, 4.6), (13.4, 10, 3.2)):
            fx, lean = x + m * a, -m * 2.4
            s.add(f'<path d="M{n(fx + lean)} {n(57 - h)}C{n(fx + w * .3)} {n(57 - h * .66)} {n(fx + w * 1.15)} {n(57 - h * .5)} {n(fx + w)} {n(57 - h * .2)}Q{n(fx + w * .6)} 58 {n(fx)} 58Q{n(fx - w * .6)} 58 {n(fx - w)} {n(57 - h * .2)}C{n(fx - w * 1.15)} {n(57 - h * .46)} {n(fx - w * .3)} {n(57 - h * .56)} {n(fx + lean)} {n(57 - h)}Z" fill="{flame}"/>'
                  f'<path d="M{n(fx + lean * .4)} {n(57 - h * .56)}Q{n(fx + w * .7)} {n(57 - h * .24)} {n(fx)} 57.4Q{n(fx - w * .7)} {n(57 - h * .24)} {n(fx + lean * .4)} {n(57 - h * .56)}Z" fill="{core}"/>')
        for a, t in ((26, 9), (20, -13)): s.add(f'<rect x="{n(x + m * a - 9)}" y="53.6" width="18" height="3.6" rx="1.6" transform="rotate({m * t} {n(x + m * a)} 55.4)" fill="#3B2318" stroke="#1E120D" stroke-width=".4"/>')
    s.add("</g>")


def peel(s, x, night):
    """The long board coming out of the fire toward us, with a matza on it. This is what the picture is about."""
    wood, light, edge = ("#D9C29A", "#F0DFC0", "#8E7450") if not night else ("#A88C68", "#D9BC90", "#4E3D2E")
    s.shadow(x, 73, 46, 5, night)
    s.add(f'<path d="M{x - 25} 55H{x + 25}L{x + 34} 70Q{x + 34} 73 {x + 27} 73.4L{x + 9} 74.6L{x + 11} 84H{x - 11}L{x - 9} 74.6L{x - 27} 73.4Q{x - 34} 73 {x - 34} 70Z" fill="{s.grad([(0, wood), (1, light)])}" stroke="{edge}" stroke-width=".7" stroke-linejoin="round"/>'
          f'<path d="M{x - 15} 55.6L{x - 21} 72.6M{x - 5} 55.6L{x - 6} 74M{x + 5} 55.6L{x + 6} 74M{x + 15} 55.6L{x + 21} 72.6M{x - 3} 75V83M{x + 4} 75V83" stroke="{edge}" stroke-width=".4" opacity=".45"/>')
    s.add(f'<ellipse cx="{x}" cy="65.6" rx="29" ry="8" fill="#2D2622" opacity=".24"/><g transform="translate({x} 63.6) scale(1 .3)">'); matza(s, 0, 0, 28, .4, 5, night); s.add("</g>")


def pile(s, x, y, r, count, night, seed):
    """Matzos in a stack, seen a little from above."""
    s.shadow(x, y + r * .22, r * 1.25, r * .26, night)
    for i in range(count):
        s.add(f'<g transform="translate({n(x + (i * 37 % 5 - 2) * .5)} {n(y - i * 2.7)}) scale(1 .3)">')
        if i == count - 1: matza(s, 0, 0, r, .9, seed, night)
        else: baked(s, 0, 0, r, i * .8, seed + i, night)
        s.add("</g>")


def matza_front(night):
    """A hand matza bakery, and one matza coming out of the fire. One oven, one board, one window, and a quiet wall. The windowpane is
    really open, so the sky, the sun and the moon behind it show through."""
    s = Scene("bakery")
    OVEN, WIN = 195, 286
    pane = lambda x: f"M{x - 17} 42V21A17 17 0 0 1 {x + 17} 21V42Z"
    wall = s.grad([(0, "#EAE3D5"), (.6, "#F8F4EA"), (1, "#EFE8DA")] if not night else [(0, "#171311"), (.6, "#2A221E"), (1, "#392D26")])
    s.add(f'<path fill-rule="evenodd" d="M{LEFT} 0H{RIGHT}V82H{LEFT}Z{pane(WIN)}" fill="{wall}"/>')
    q, stone, edge = random.Random(5), *(("#EFE8DA", "#D5CAB5") if not night else ("#332A25", "#443830"))
    for x in range(LEFT + 20, RIGHT, 96):  # old stones, far apart
        a, b = x + q.uniform(0, 40), q.uniform(10, 44)
        if 96 < a < 312: continue
        s.add("".join(f'<rect x="{n(a + dx)}" y="{n(b + dy)}" width="{w}" height="4.6" rx="1.3" fill="{stone}" stroke="{edge}" stroke-width=".5"/>' for dx, dy, w in ((0, 0, 11), (12, 0, 8), (5, 5.6, 12))[:q.choice((2, 3))]))
    wood, dark = ("#6A5B50", "#40352F") if not night else ("#7A6A5C", "#2A221D")
    if not night: s.add(f'<path d="M{WIN - 15} 44L{WIN - 62} 62H{WIN - 12}L{WIN + 15} 44Z" fill="#FFFFFF" opacity=".5"/>')
    s.add(f'<path d="{pane(WIN)}" fill="none" stroke="{dark}" stroke-width="4.4"/><path d="{pane(WIN)}" fill="none" stroke="{wood}" stroke-width="3"/><path d="M{WIN} 30.6V42M{WIN - 17} 30.6H{WIN + 17}" stroke="{wood}" stroke-width="1.5"/><rect x="{WIN - 22}" y="41.6" width="44" height="3.6" rx="1" fill="{wood}" stroke="{dark}" stroke-width=".6"/>')
    # one shelf of matzos on each side, for a wide screen
    for x in (-86, 452):
        for k in range(5): baked(s, x - 34 + k * 17, 30.4, 10.6, k * .9, k, night)
        s.add(f'<rect x="{x - 50}" y="40.6" width="100" height="3.4" rx=".8" fill="{wood}" stroke="{dark}" stroke-width=".5"/><path d="M{x - 38} 44v5l6 -5M{x + 38} 44v5l-6 -5" fill="none" stroke="{dark}" stroke-width="1.3"/>')
    oven(s, OVEN, night)
    top, low, line = ("#FFFFFF", "#E9E1D1", "#CFC3AE") if not night else ("#CDB594", "#7A6754", "#5A4A3E")
    s.add(f'<rect x="{LEFT}" y="58" width="{RIGHT - LEFT}" height="24" fill="{s.grad([(0, top), (1, low)])}"/><path d="M{LEFT} 58H{RIGHT}" stroke="{line}" stroke-width=".8"/>')
    if night: s.glow(OVEN, 71, 130, "#FFE9C4", .8, 13)
    flour = s.grad([(0, "#FFFFFF", .95 if not night else .5), (.7, "#FFFFFF", .6 if not night else .25), (1, "#FFFFFF", 0)], "r")
    s.add(f'<ellipse cx="{OVEN + 74}" cy="75" rx="40" ry="6" fill="{flour}"/><ellipse cx="{OVEN - 80}" cy="76" rx="44" ry="6" fill="{flour}"/>')
    peel(s, OVEN, night)
    pile(s, OVEN + 68, 73, 21, 5, night, 8)
    # dough, rolled out and full of holes, waiting its turn
    raw, rim = ("#FFFCF3", "#CDBE9F") if not night else ("#EBDCC0", "#9A8568")
    x = OVEN - 66
    s.shadow(x, 74, 25, 4, night)
    s.add(f'<ellipse cx="{x}" cy="72.4" rx="21" ry="6.2" fill="{raw}" stroke="{rim}" stroke-width=".7"/><path d="{"".join(f"M{n(x + a + (b % 2) * 1.7)} {n(72.4 + b * 1.5)}h.01" for b in range(-3, 4) for a in range(-17, 18, 3) if (a / 19) ** 2 + (b * 1.5 / 5.6) ** 2 < .9)}" stroke="{rim}" stroke-width=".8" stroke-linecap="round"/>')
    pin, pl = ("#E6D2AC", "#8E7450") if not night else ("#C2A57C", "#4E3D2E")
    s.add(f'<g transform="translate({x - 8} 66.4) rotate(-7)"><path d="M-25 0H25" stroke="{pl}" stroke-width="3" stroke-linecap="round"/><rect x="-18" y="-3" width="36" height="6" rx="2.6" fill="{s.grad([(0, "#FFF4DC" if not night else "#E3C79C"), (1, pin)])}" stroke="{pl}" stroke-width=".6"/></g>')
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
    """Broad low down, narrowing to a shoulder, a short neck and the pitam, with soft ridges running down it. Round with dots is a lemon, and
    many round bumps are a pineapple."""
    fill = s.grad([(0, "#FFFBCB"), (.28, "#FFEE7A"), (.62, "#F8D53F"), (.88, "#E9B42C"), (1, "#C98E1E")] if not night else [(0, "#FFF8BE"), (.28, "#FCE673"), (.62, "#EBC548"), (.88, "#CB9C36"), (1, "#9C7428")], "r", 'cx=".34" cy=".46" r=".72"')
    line, low, high = ("#A8741A", "#B9801C", "#FFFBD0") if not night else ("#75581E", "#8A6820", "#FFF6BE")
    d = "M-1.8 -17.2C-4.6 -17 -6.6 -15.6 -8 -13.2C-8.9 -11.4 -10.6 -9.8 -11.7 -7C-12.6 -4.6 -13.4 -2.4 -13.3 .8C-13.3 3.4 -13.2 6.4 -11.4 9.6C-9.8 12.8 -6.4 14.6 -3.8 15.6C-1.4 16.6 1.8 16.6 4.2 15.6C7.4 14.6 10.2 12.4 11.6 9.2C12.8 6.6 13.5 3.6 13.2 .6C13 -2.2 12.5 -4.8 11.2 -7.4C10.2 -9.6 9 -11.2 8 -13.2C6.6 -15.6 4.6 -17 1.8 -17.2Z"
    s.count += 1; clip = f"e{s.count}"
    s.defs.append(f'<clipPath id="{clip}"><path d="{d}"/></clipPath>')
    ridges = "".join(f"M{n(a * .3)} -15.6C{n(a * .52)} -11 {n(a * .96)} -7 {n(a)} 0S{n(a * .8)} 12 {n(a * .34)} 16.4" for a in (-9.4, -4.6, .6, 5.4, 9.8))
    lights = "".join(f"M{n(a * .3 - 1)} -14.6C{n(a * .52 - 1.2)} -11 {n(a * .96 - 1.5)} -7 {n(a - 1.6)} 0S{n(a * .8 - 1.3)} 11 {n(a * .34 - .8)} 15" for a in (-9.4, -4.6, .6, 5.4, 9.8))
    dents = "".join(f'<ellipse cx="{a}" cy="{b}" rx="1.5" ry="1" transform="rotate({t} {a} {b})" fill="{low}" opacity=".24"/><path d="M{n(a - 1.5)} {n(b - 1)}q1.3 -1 2.6 -.3" stroke="{high}" stroke-width=".6" fill="none" opacity=".7" stroke-linecap="round"/>'
                    for a, b, t in ((-2.6, -9.6, 20), (3.8, -8, -20), (-8, -2.4, 40), (-1.6, -2.6, 0), (6.2, -1, -30), (-5.6, 4.6, 20), (2.4, 4.2, -10), (9.2, 5, -40), (-2, 10.6, 10), (5.4, 10.6, -20), (-8.4, 9, 40)))
    s.add(f'<g transform="translate({x} {y}) rotate({turn}) scale({k})"><path d="M-1.7 16Q-1.2 19.4 0 19.4Q1.3 19.4 1.8 16Z" fill="#7C9A45" stroke="#55702C" stroke-width=".4"/>',
          f'<path d="M-1.5 -17L-1 -21.4Q0 -22 1 -21.4L1.5 -17Z" fill="#D9B45A" stroke="{line}" stroke-width=".4"/><ellipse cy="-22" rx="2" ry="1.3" fill="#A87A34" stroke="#6E4E1C" stroke-width=".4"/>',
          f'<path d="{d}" fill="{fill}" stroke="{line}" stroke-width=".6"/><g clip-path="url(#{clip})"><path d="{ridges}" fill="none" stroke="{low}" stroke-width="1.3" opacity=".12"/><path d="{lights}" fill="none" stroke="{high}" stroke-width="1" opacity=".22"/>{dents}</g>',
          f'<path d="M-8.6 6C-10.6 1 -9.4 -3.6 -7 -7" fill="none" stroke="#FFFFFF" stroke-width="1.7" stroke-linecap="round" opacity=".7"/></g>')


def palm(s, x, y, k, night):
    """The date palm the lulav comes from."""
    dark, light, trunk = ("#3E8F4B", "#74B96B", "#B58C5E") if not night else ("#1F5F63", "#36807D", "#5C5674")
    s.add(f'<g transform="translate({x} {y}) scale({k})"><path d="M-1.8 2Q-.4 -18 .4 -36H2.6Q2.6 -18 3 2Z" fill="{trunk}"/><path d="{"".join(f"M-1.4 {-3 - i * 4.6:.1f}h4" for i in range(7))}" stroke="#00000022" stroke-width=".7"/>'
          + "".join(f'<path d="M1.4 -36Q{1.4 + 11 * math.sin(math.radians(a)):.1f} {-36 - 13 * math.cos(math.radians(a * .72)):.1f} {1.4 + 19 * math.sin(math.radians(a)):.1f} {-36 - 15 * math.cos(math.radians(a)) + 4:.1f}Q{1.4 + 10 * math.sin(math.radians(a)):.1f} {-36 - 7.6 * math.cos(math.radians(a * .72)):.1f} 1.4 -36Z" fill="{dark if i % 2 else light}"/>' for i, a in enumerate((-118, 118, -88, 88, -58, 58, -28, 28, 0))) + "</g>")


def minim_sky(night):
    s = Scene("arba minim sky")
    if night:
        s.band(0, 82, s.grad([(0, "#04211F"), (.5, "#0F4A44"), (.75, "#3C7F68")])); s.stars(170, 34)
        for x, y, r in ((128, 16, 1.6), (252, 8, 1.7), (-130, 14, 2), (560, 16, 2)): s.twinkle(x, y, r)
        s.glow(150, 18, 44, "#FFF2C4", .32, 34)
    else:
        s.band(0, 82, s.grad([(0, "#A9D8EE"), (.42, "#DDEEE4"), (.72, "#FFF6CE")])); s.glow(150, 18, 84, "#FFEFA6", .95, 44)
        for x, y, k in ((52, 14, 1), (330, 19, 1.1), (-190, 20, 1.3), (560, 15, 1.2), (860, 21, 1.1)):  # long and flat, as in Fig and Vineyard
            s.add(f'<path transform="translate({x} {y}) scale({k})" d="M-36 4C-24 2.6 -20 -.6 -11 -.4C-6 -4.6 4 -5 9 -1.4C15 -3 20 -1.6 22 .6C30 .8 34 2.6 40 3.4C22 5.8 -14 5.6 -36 4Z" fill="#FFFFFF" opacity=".82"/>')
    return s


def grove(s, night):
    """Hills behind the table, with esrog trees near and palms further away. Quiet, so the four species stand out."""
    far, mid, near = ("#D3E3B4", "#C0D98C", "#A9CB72") if not night else ("#1F5A4C", "#1A5044", "#14443A")
    # smooth hills, one behind the other
    ridge = lambda base, h, w, off: f"M{LEFT} 82V{base}" + "".join(f"L{x} {n(base - h * (.5 + .34 * math.sin((x + off) / w) + .16 * math.sin((x + off) / w * 2.3 + 1)))}" for x in range(LEFT, RIGHT + 1, 6)) + "V82Z"
    for base, h, w, off, color in ((50, 15, 62, 20, far), (54, 11, 48, 150, mid)): s.add(f'<path d="{ridge(base, h, w, off)}" fill="{color}"/>')
    q = random.Random(4)
    trunk, crown, light = ("#B79B66", "#8FB765", "#BBD68C") if not night else ("#3E5B40", "#246250", "#317862")
    for x in range(LEFT, RIGHT, 64):
        a, y, k = x + q.uniform(0, 30), q.uniform(50, 53), q.uniform(.8, 1.1)
        if 104 < a < 300: continue
        if q.random() < .4:  # a palm
            s.add(f'<path d="M{n(a)} {n(y + 4)}Q{n(a + 1.4 * k)} {n(y - 10 * k)} {n(a)} {n(y - 21 * k)}" fill="none" stroke="{trunk}" stroke-width="{n(1.7 * k)}" stroke-linecap="round"/>'
                  + "".join(f'<path d="M{n(a)} {n(y - 21 * k)}Q{n(a + dx * .6 * k)} {n(y - (25 + up) * k)} {n(a + dx * k)} {n(y - (18 - down) * k)}Q{n(a + dx * .5 * k)} {n(y - (21 + up * .6) * k)} {n(a)} {n(y - 21 * k)}Z" fill="{crown}"/>' for dx, up, down in ((-12, 3, 4), (12, 3, 4), (-10, 7, -1), (10, 7, -1), (-5, 10, -9), (5, 10, -9))))
        else:  # an esrog tree
            s.add(f'<path d="M{n(a)} {n(y + 4)}V{n(y - 5 * k)}" stroke="{trunk}" stroke-width="{n(1.8 * k)}"/><path d="M{n(a - 11 * k)} {n(y - 4 * k)}a{n(5 * k)} {n(5 * k)} 0 0 1 {n(2 * k)} {n(-8.4 * k)}a{n(7 * k)} {n(6.6 * k)} 0 0 1 {n(14 * k)} {n(-1 * k)}a{n(5.4 * k)} {n(5.2 * k)} 0 0 1 {n(4 * k)} {n(9.4 * k)}Z" fill="{crown}"/>'
                  + "".join(f'<ellipse cx="{n(a + dx * k)}" cy="{n(y + dy * k)}" rx="{n(w * k)}" ry="{n(w * .56 * k)}" fill="{light}" opacity=".8"/>' for dx, dy, w in ((-5, -10, 3), (3, -12.6, 3.2), (6, -7.4, 2.6)))
                  + "".join(f'<ellipse cx="{n(a + dx * k)}" cy="{n(y + dy * k)}" rx="{n(1.25 * k)}" ry="{n(1.6 * k)}" fill="{"#F4CE3C" if not night else "#E3C65A"}"/>' for dx, dy in ((-7, -6), (0, -8), (4.4, -4.8))))
    s.add(f'<path d="{ridge(57.4, 5, 80, 60)}" fill="{near}"/>')


def blade(length, width, turn, fill, line, vein, x=0, y=0):
    """A leaf with its outline, a vein, and light on one side."""
    d = f"M0 0C{n(width)} {n(-length * .28)} {n(width * .82)} {n(-length * .74)} 0 {-length}C{n(-width * .82)} {n(-length * .74)} {n(-width)} {n(-length * .28)} 0 0Z"
    return f'<g transform="translate({n(x)} {n(y)}) rotate({n(turn)})"><path d="{d}" fill="{fill}" stroke="{line}" stroke-width=".32" stroke-linejoin="round"/><path d="M0 -.6V{n(-length * .84)}" stroke="{vein}" stroke-width=".38" opacity=".9"/></g>'


def bundle(s, x, y, turn, k, night):
    """The four species as they are held: the lulav with its closed tip, three hadassim on its right, two aravos on its left, a little lower."""
    hadas, hline, hvein = (s.grad([(0, "#7DBE6A"), (.5, "#3F8F4B"), (1, "#246A3B")]) if not night else s.grad([(0, "#6FBE84"), (.5, "#35835A"), (1, "#1D5C45")])), *(("#1C5430", "#B7E2A2") if not night else ("#0F4033", "#B2E4BC"))
    arava, aline, avein = (s.grad([(0, "#C6E28C"), (.6, "#97C35C"), (1, "#719F43")]) if not night else s.grad([(0, "#B9DC96"), (.6, "#85B473"), (1, "#5C8F5E")])), *(("#5B8436", "#EEF8CC") if not night else ("#3F6F4C", "#E1F3CC"))
    red, twig = ("#A9503C", "#80613A") if not night else ("#B06A52", "#6E6242")
    s.add(f'<g transform="translate({x} {y}) rotate({turn}) scale({k})">')
    for a, length, bend in ((-16, 60, -7), (-7.5, 69, -4)):
        out = [f'<path d="M0 0Q{bend * .2} {-length * .5} {bend * .5} {-length}" fill="none" stroke="{red}" stroke-width="1.1" stroke-linecap="round"/>']
        for i in range(int((length - 12) / 4.1)):
            t = (13 + i * 4.1) / length
            out.append(blade(14 - i * .28, 1.75, (-1 if i % 2 else 1) * (37 - i * 1.3), arava, aline, avein, bend * .5 * t * t, -length * t))
        out.append(blade(10, 1.5, -4, arava, aline, avein, bend * .5, -length + 1))
        s.add(f'<g transform="translate(-2.4 -10) rotate({a})">{"".join(out)}</g>')
    for a, length in ((25, 56), (15.4, 66), (6.4, 73)):
        out = [f'<path d="M0 0V{-length}" stroke="{twig}" stroke-width="1.1"/>']
        for i in range(int((length - 11) / 5.8)):  # three leaves from each place on the stem
            h = -12 - i * 5.8
            out += [blade(7.8, 2, -43, hadas, hline, hvein, 0, h), blade(7.8, 2, 43, hadas, hline, hvein, 0, h), blade(6.6, 1.8, 0, hadas, hline, hvein, 0, h + .6)]
        out.append(blade(6.6, 1.8, 0, hadas, hline, hvein, 0, -length + 1))
        s.add(f'<g transform="translate(2.4 -10) rotate({a})">{"".join(out)}</g>')
    # the lulav: long narrow leaves lying tight along each other, all of them closing at the top
    body = s.grad([(0, "#5F9A3E"), (.2, "#8CBD50"), (.42, "#CFE58F"), (.5, "#F4F8CC"), (.58, "#C6DE86"), (.8, "#7FB246"), (1, "#4F8636")] if not night else [(0, "#3F7F50"), (.2, "#6CAC66"), (.42, "#B7DB92"), (.5, "#EEF5C6"), (.58, "#AFD488"), (.8, "#5F9E5C"), (1, "#356F48")], "h")
    line = "#3F6E2C" if not night else "#1F523A"
    for m, a, h in ((-1, -3.4, 74), (1, 3.2, 80), (-1, -1.8, 88)):  # a few leaves that are not quite closed
        s.add(f'<path d="M{m * 2.4} -40C{m * 4.6} -56 {n(m * 4.4)} -66 {n(a * 1.5)} {-h}C{n(a * .6)} -66 0 -56 0 -40Z" fill="{body}" stroke="{line}" stroke-width=".4"/>')
    s.add(f'<path d="M-3 -4L-3.7 -40C-3.6 -66 -1.7 -88 0 -106C1.7 -88 3.6 -66 3.7 -40L3 -4Z" fill="{body}" stroke="{line}" stroke-width=".5" stroke-linejoin="round"/>'
          + '<path d="' + "".join(f"M{n(m * w)} -20C{n(m * (w + .5))} -46 {n(m * (w * .8 + .2))} {-top + 18} {n(m * .25)} {-top}" for w, top in ((.7, 101), (1.5, 92), (2.3, 80)) for m in (-1, 1)) + f'" fill="none" stroke="{line}" stroke-width=".36" opacity=".75"/>')
    band, bl = ("#E2D08A", "#8A7436") if not night else ("#CDBE7E", "#5E5A34")
    for h in (-31, -42, -54): s.add(f'<path d="M-3.9 {h - .6}Q0 {h + 1.2} 3.9 {h - .6}" fill="none" stroke="{bl}" stroke-width="2" stroke-linecap="round"/><path d="M-3.9 {h - .6}Q0 {h + 1.2} 3.9 {h - .6}" fill="none" stroke="{band}" stroke-width="1.3" stroke-linecap="round"/>')
    # the holder: braided from its own leaves, close around the stems, and the three stems coming out of its end
    s.add(f'<path d="M-3.4 -4L-3.8 7M0 -4V9M3.2 -4L3.7 6.4" stroke="{line}" stroke-width="2.3" stroke-linecap="round"/><path d="M-6.4 -21Q0 -18.6 6.4 -21L4.9 0Q0 1.8 -4.9 0Z" fill="{s.grad([(0, "#8FA84A"), (.4, "#E6EBAA"), (1, "#7F963C")] if not night else [(0, "#5F8A50"), (.4, "#CBDCA0"), (1, "#4C7444")], "h")}" stroke="{line}" stroke-width=".55" stroke-linejoin="round"/>'
          + '<path d="' + "".join(f"M{n(-6.2 + i * .28)} {-17.6 + i * 3.6}Q-2.6 {-13.6 + i * 3.6} 0 {-17 + i * 3.6}Q2.6 {-13.6 + i * 3.6} {n(6.2 - i * .28)} {-17.6 + i * 3.6}" for i in range(5)) + f'M0 -19V1" fill="none" stroke="{line}" stroke-width=".5" opacity=".75"/></g>')


def dish(s, x, y, w, night):
    """The same white dish as in Fig and Vineyard, with flax in it for the esrog to lie on."""
    line, dot = ("#B09A56", "#CDB66C") if not night else ("#8E8A5C", "#A39C68")
    glaze = s.grad([(0, "#FFFEF6"), (.5, "#F6EFD6"), (1, "#CDC092")] if not night else [(0, "#F2EFD6"), (.5, "#BFC2A2"), (1, "#6B7F6A")])
    s.shadow(x, y + 13, w * 1.05, 4, night)
    s.add(f'<ellipse cx="{x}" cy="{y}" rx="{w}" ry="4.4" fill="{"#D9CB9C" if not night else "#7E8A6C"}" stroke="{line}" stroke-width=".7"/>')
    flax, fl = ("#F4E6B4", "#CDB878") if not night else ("#D8D09C", "#8E8C5E")
    q = random.Random(2)
    s.add(f'<path d="M{x - w + 3} {y}Q{x - w * .6} {y - 6} {x - w * .2} {y - 3.6}T{x + w * .5} {y - 4.4}T{x + w - 3} {y}Q{x} {y + 6} {x - w + 3} {y}Z" fill="{flax}"/><path d="' + "".join(f"M{n(x + a)} {n(y - 1.6 + q.uniform(-1.6, 1.6))}q{n(q.uniform(2, 5))} {n(q.uniform(-4, -1))} {n(q.uniform(5, 9))} {n(q.uniform(-1, 1.6))}" for a in [q.uniform(-w + 4, w - 11) for _ in range(26)]) + f'" fill="none" stroke="{fl}" stroke-width=".5"/>')
    return lambda: s.add(f'<path d="M{x - w} {y}Q{x} {y + 8.6} {x + w} {y}C{x + w * .9} {y + 9} {x + w * .5} {y + 12} {x} {y + 12.6}S{x - w * .9} {y + 9} {x - w} {y}Z" fill="{glaze}" stroke="{line}" stroke-width=".7" stroke-linejoin="round"/><path d="M{x - w * .34} {y + 12}H{x + w * .34}L{x + w * .3} {y + 14}H{x - w * .3}Z" fill="{glaze}" stroke="{line}" stroke-width=".6"/><path d="M{x - w + 1.6} {y + 1.8}Q{x} {y + 10} {x + w - 1.6} {y + 1.8}" fill="none" stroke="{line}" stroke-width=".6"/><path d="'
                         + "".join(f"M{n(x + t * w * .7)} {n(y + 8.4 - abs(t) ** 2 * 3)}h.01" for t in [i / 6 for i in range(-6, 7)]) + f'" stroke="{dot}" stroke-width="1.3" stroke-linecap="round"/>')


def minim_front(night):
    """The four species on a table: the lulav bundle across the picture, and the esrog in a dish of flax under it."""
    s = Scene("arba minim")
    grove(s, night)
    MIDDLE = 206
    s.band(56, 26, s.grad([(0, "#E9EDB0"), (1, "#CBD382")] if not night else [(0, "#1F5B4B"), (1, "#0D3A30")]))
    s.add(f'<path d="M{LEFT} 56H{RIGHT}" stroke="{"#F8FAD8" if not night else "#2F705C"}" stroke-width=".7"/>')
    linen, line = (s.grad([(0, "#FFFFF8"), (1, "#F1EED6")]), "#C9B95E") if not night else (s.grad([(0, "#CFDCC4"), (1, "#7E9C88")]), "#B9B374")
    side = lambda m, a: f"M{n(MIDDLE + m * (92 - a))} 56L{n(MIDDLE + m * (124 - a * 1.3))} 82"
    s.add(f'<path d="M{MIDDLE - 92} 56H{MIDDLE + 92}L{MIDDLE + 124} 82H{MIDDLE - 124}Z" fill="{linen}"/><path d="' + "".join(f"M{MIDDLE + t * 14} 56L{MIDDLE + t * 19} 82" for t in range(-6, 7)) + f'" stroke="{line}" stroke-width=".3" opacity=".3"/><path d="{side(-1, 4)}{side(1, 4)}{side(-1, 7)}{side(1, 7)}" stroke="{line}" stroke-width=".7"/>')
    front = dish(s, 240, 62, 30, night)
    s.glow(190, 72, 80, "#5C6B2A" if not night else "#04201B", .3 if not night else .5, 6)
    bundle(s, 122, 69, 69, 1.56, night)
    esrog(s, 240, 47.6, 1.2, 14, night)
    front()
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
    scenes = {"matza": (matza_sky, matza_front, gold, full, 286, 19, 58), "arba-minim": (minim_sky, minim_front, gold, full, 150, 18, 52),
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
