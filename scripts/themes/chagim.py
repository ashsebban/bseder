"""Draws the Matza, Sukkos, Apple & Honey and Chanukah headers into public/themes/<name>/: the skies (sky-*.svg), the sun and moon that trade places,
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
    def __init__(self, seed): self.defs, self.body, self.rng, self.count = [], [], random.Random(seed), 0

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

def matza(s, cx, cy, r, turn, seed, night):
    """A round hand-made matza: golden, blistered, with rows of little holes."""
    q = random.Random(seed)
    pts = [(cx + math.cos(a) * r * k, cy + math.sin(a) * r * k) for a, k in ((2 * math.pi * i / 17, .925 + q.random() * .125) for i in range(17))]
    mid = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in zip(pts, pts[1:] + pts[:1])]
    d = f"M{n(mid[-1][0])} {n(mid[-1][1])}" + "".join(f"Q{n(p[0])} {n(p[1])} {n(m[0])} {n(m[1])}" for p, m in zip(pts, mid)) + "Z"
    fill = s.grad([(0, "#FFF6DE"), (.6, "#FCE6B4"), (.88, "#F4CD86"), (1, "#E3A95A")] if not night else [(0, "#FFF0CF"), (.6, "#F7D99C"), (.88, "#E8B76F"), (1, "#CF8F4C")], "r")
    s.count += 1
    clip = f"c{s.count}"
    s.defs.append(f'<clipPath id="{clip}"><path d="{d}"/></clipPath>')
    s.add(f'<path d="{d}" fill="{fill}" stroke="#D2924A" stroke-width=".6"/>', f'<g clip-path="url(#{clip})"><g transform="rotate({turn} {cx} {cy})">')
    holes = "".join(f"M{n(cx + x + q.random() * .5)} {n(cy + y + math.sin(x * .16 + y) * 1.1 + q.random() * .7)}h.01" for y in [i * 4.6 - r for i in range(int(r / 2.2) + 2)] for x in [i * 3 - r for i in range(int(r * .7) + 1)] if q.random() > .12)
    s.add(f'<path d="{holes}" stroke="#C98D47" stroke-width=".8" stroke-linecap="round" opacity=".62"/></g>')
    for i in range(26):  # blisters: toasted on the high side, light underneath
        a, k = q.random() * 6.28, math.sqrt(q.random()) * .92
        x, y, w, h, t = cx + math.cos(a) * r * k, cy + math.sin(a) * r * k, 1 + q.random() ** 2 * 3.6, .8 + q.random() ** 2 * 2, q.random() * 90 - 45
        s.add(f'<g transform="rotate({n(t)} {n(x)} {n(y)})"><ellipse cx="{n(x)}" cy="{n(y + .5)}" rx="{n(w)}" ry="{n(h)}" fill="#FFF7E0" opacity=".8"/><ellipse cx="{n(x)}" cy="{n(y)}" rx="{n(w * .86)}" ry="{n(h * .8)}" fill="{("#E2A558", "#C9793A", "#DD9A4C", "#9C5527")[i % 4]}" opacity="{n((.6, .72, .62, .7)[i % 4])}"/></g>')
    s.add("</g>")


def becher(s, x, y, h, night):
    """A silver kiddush cup, full of red wine. y is where it stands."""
    w = h * .36
    silver = s.grad([(0, "#8F9BB8"), (.2, "#F7F9FF"), (.42, "#C2CBDF"), (.62, "#FFFFFF"), (.82, "#A9B4CD"), (1, "#7C88A8")] if not night else [(0, "#6F78A4"), (.2, "#F3F1FF"), (.42, "#A6AED2"), (.62, "#FFF4DC"), (.82, "#8D96C0"), (1, "#5F6896")], "h")
    top, bowl = y - h, y - h * .38
    s.shadow(x + 2, y, w * 1.9, 3.2, night)
    s.add(f'<path d="M{n(x - w * .74)} {n(y)}Q{n(x - w * .7)} {n(y - 2.4)} {n(x - w * .16)} {n(y - 3.4)}V{n(bowl + 3)}H{n(x + w * .16)}V{n(y - 3.4)}Q{n(x + w * .7)} {n(y - 2.4)} {n(x + w * .74)} {n(y)}Q{n(x)} {n(y + 2.4)} {n(x - w * .74)} {n(y)}Z" fill="{silver}" stroke="#7D89A8" stroke-width=".4"/>',
          f'<ellipse cx="{n(x)}" cy="{n(bowl + 5.4)}" rx="{n(w * .27)}" ry="1.5" fill="{silver}" stroke="#7D89A8" stroke-width=".35"/>',
          f'<path d="M{n(x - w)} {n(top)}C{n(x - w * .98)} {n(top + h * .34)} {n(x - w * .72)} {n(bowl + 3.4)} {n(x)} {n(bowl + 4)}C{n(x + w * .72)} {n(bowl + 3.4)} {n(x + w * .98)} {n(top + h * .34)} {n(x + w)} {n(top)}Z" fill="{silver}" stroke="#7D89A8" stroke-width=".45"/>')
    for k in (.2, .245): s.add(f'<path d="M{n(x - w * .985)} {n(top + h * k)}Q{n(x)} {n(top + h * k + 3.4)} {n(x + w * .985)} {n(top + h * k)}" fill="none" stroke="#7D89A8" stroke-width=".45" opacity=".8"/>')
    vine = "".join(f"M{n(x + t * w)} {n(top + h * .33 + 3 * (1 - t * t))}m-1.3 0a1.3 1.1 0 1 0 2.6 0a1.3 1.1 0 1 0 -2.6 0" for t in (-.62, -.31, 0, .31, .62))
    s.add(f'<path d="{vine}" fill="none" stroke="#7D89A8" stroke-width=".5" opacity=".75"/>',
          f'<ellipse cx="{n(x)}" cy="{n(top)}" rx="{n(w)}" ry="{n(w * .27)}" fill="{silver}" stroke="#7D89A8" stroke-width=".45"/>',
          f'<ellipse cx="{n(x)}" cy="{n(top + .5)}" rx="{n(w * .87)}" ry="{n(w * .2)}" fill="{s.grad([(0, "#6E1230"), (1, "#C22F55")])}"/>',
          f'<ellipse cx="{n(x - w * .3)}" cy="{n(top + .3)}" rx="{n(w * .3)}" ry=".5" fill="#F58CA5" opacity=".7"/>')


def seder_plate(s, x, y, w, night):
    silver = s.grad([(0, "#FFFFFF"), (.5, "#D5DCEB"), (1, "#A8B3CC")] if not night else [(0, "#F4F0FF"), (.5, "#B4BADB"), (1, "#7F88B6")])
    s.shadow(x, y + 3.5, w * 1.15, 4, night)
    s.add(f'<ellipse cx="{x}" cy="{y + 1.3}" rx="{w}" ry="{n(w * .31)}" fill="#8C98B8"/>', f'<ellipse cx="{x}" cy="{y}" rx="{w}" ry="{n(w * .31)}" fill="{silver}" stroke="#8C98B8" stroke-width=".4"/>',
          f'<ellipse cx="{x}" cy="{y}" rx="{n(w * .8)}" ry="{n(w * .235)}" fill="none" stroke="#8C98B8" stroke-width=".4" opacity=".7"/>')
    k = w / 22
    s.add(f'<g transform="translate({x} {y}) scale({n(k)})">'
          '<path d="M-15.5 -.6C-17 -5 -13 -8.4 -10 -5.6C-9 -8.8 -4.6 -7.6 -5.4 -3.6C-4.4 -1.6 -7 .8 -10 .2C-12.6 1 -15 .6 -15.5 -.6Z" fill="#6FB04E"/><path d="M-14 -1C-12.6 -3 -11 -4 -9.6 -4.6M-9.8 -.6C-9.4 -2.6 -8.4 -4 -7 -5" stroke="#CDE8A4" stroke-width=".7" fill="none" stroke-linecap="round"/>'
          '<ellipse cx="0" cy="-3.4" rx="3.3" ry="4.2" fill="#FFF3E0" stroke="#E0C7A2" stroke-width=".4"/><ellipse cx="-1" cy="-4.8" rx="1" ry="1.4" fill="#FFFFFF"/>'
          '<path d="M6 -2.2C8 -5.6 12.6 -6.6 15 -4.4C17 -5.4 18.2 -3.4 16.8 -2.4C17 -.8 15 -.2 14.2 -1.4C11.6 .4 8 .6 6 -2.2Z" fill="#E2A062" stroke="#B9713C" stroke-width=".4"/>'
          '<ellipse cx="-3.8" cy="2.6" rx="4.2" ry="1.9" fill="#A84B52"/><circle cx="-5.2" cy="1.8" r=".7" fill="#D98880"/><circle cx="-3" cy="2.6" r=".7" fill="#D98880"/>'
          '<path d="M4 3.4C3.6 .4 6 -.6 7.4 .8C8.6 -.8 11.4 .4 10.6 2.6C10 4.6 5 5 4 3.4Z" fill="#8CC65E"/></g>')


def blossom(s, x, y, r, turn, night):
    if not any('id="blossom"' in d for d in s.defs):
        petal, edge = ("#FFFFFF", "#F3C3D3") if not night else ("#E6E3FA", "#B9AEE0")
        s.defs.append('<g id="blossom">' + "".join(f'<ellipse cy="-.62" rx=".42" ry=".56" fill="{petal}" stroke="{edge}" stroke-width=".09" transform="rotate({72 * i})"/>' for i in range(5))
                      + f'<circle r=".3" fill="{"#F08FAE" if not night else "#C48BC0"}"/><circle r=".13" fill="#FFD76B"/></g>')
    s.add(f'<use href="#blossom" transform="translate({n(x)} {n(y)}) rotate({turn}) scale({n(r)})"/>')


def branch(s, x, y, length, dip, flip, night, seed):
    """An almond branch in flower, coming down from the top edge."""
    q, k = random.Random(seed), -1 if flip else 1
    at = lambda t: (x + k * length * t, y + dip * math.sin(t * 2.2) * .9)
    a, b, c, e = at(0), at(.33), at(.66), at(1)
    s.add(f'<path d="M{n(a[0])} {n(a[1])}C{n(b[0])} {n(b[1])} {n(c[0])} {n(c[1])} {n(e[0])} {n(e[1])}" fill="none" stroke="{"#A9785C" if not night else "#6B5C93"}" stroke-width="1.5" stroke-linecap="round"/>')
    for i in range(int(length / 4.6)):
        t = (i + .4) / (length / 4.6)
        px, py = at(t)
        px, py = px + q.random() * 3 - 1.5, py + q.random() * 7 - 3.2
        if i % 3 == 1: s.add(f'<ellipse cx="{n(px)}" cy="{n(py)}" rx="2.6" ry="1" fill="{"#9CCB74" if not night else "#6D8F94"}" transform="rotate({n(q.random() * 120 - 60)} {n(px)} {n(py)})"/>')
        blossom(s, px + q.random() * 2, py, 2.2 + q.random() * 1.4, int(q.random() * 72), night)


def matza_sky(night):
    s = Scene("matza sky")
    if night:  # the night of the Seder is always a full moon
        s.band(0, 82, s.grad([(0, "#1B1F55"), (.38, "#3B3A80"), (.64, "#7D6AA8"), (1, "#7D6AA8")]))
        s.stars(190, 36)
        for x, y, r in ((120, 9, 2.4), (228, 8, 2), (-60, 12, 2.4), (470, 9, 2.4), (690, 14, 2.2), (-320, 10, 2.4)): s.twinkle(x, y, r)
    else:
        s.band(0, 82, s.grad([(0, "#86C6F2"), (.36, "#C3E4FA"), (.62, "#F1F8FB"), (1, "#F1F8FB")]))
        s.glow(262, 10, 100, "#FFF3C4", .75, 44)
        for x, y, r in ((222, 19, 7), (128, 14, 5.6), (-90, 17, 7), (-330, 14, 8), (-560, 19, 6), (400, 17, 6), (600, 13, 8), (830, 18, 7), (1060, 14, 6)): s.cloud(x, y, r)
    return s


def matza_front(night):
    s = Scene("matza")
    s.hills(48, 13, 170, "#B4DCB0" if not night else "#4F4C93", 3); s.hills(54, 9, 120, "#93CB8E" if not night else "#3F3F82", 8)
    for x, length, dip, flip, seed in ((106, 58, 9, False, 1), (330, 52, 12, True, 2), (-250, 110, 14, False, 5), (-420, 90, 12, True, 6), (560, 110, 14, False, 7), (520, 90, 12, True, 8), (900, 100, 12, False, 9), (-640, 90, 12, False, 10)): branch(s, x, -1, length, dip, flip, night, seed)
    s.cloth(56, night, "#C58F3C" if not night else "#F3D699")
    if night: s.glow(196, 50, 105, "#FFDFA0", .5, 42)
    s.shadow(192, 70, 52, 6, night)
    tray = s.grad([(0, "#FFFFFF"), (.5, "#CFD7E8"), (1, "#98A4C0")] if not night else [(0, "#F6EFFF"), (.5, "#A9B0D6"), (1, "#7079AA")])
    matza(s, 173, 42, 25, -14, 4, night); matza(s, 209, 43, 24, 20, 9, night); matza(s, 191, 41, 26.5, 6, 2, night)
    s.add(f'<path d="M147 66.4Q191 78 235 66.4L230 71.4Q191 81 152 71.4Z" fill="{tray}" stroke="#8C98B8" stroke-width=".5"/>', '<path d="M151 68.6Q191 78.4 231 68.6" fill="none" stroke="#FFFFFF" stroke-width=".6" opacity=".8"/>')
    seder_plate(s, 129, 69, 21, night); becher(s, 263, 75, 41, night)
    for x in (-90, -330, -600, 520, 800, 1050):  # the rest of the table, on wide screens
        becher(s, x, 74, 32, night)
    return s


# ─── Sukkos ───────────────────────────────────────────────────────────────────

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


def lantern(s, x, y, night):
    """A brass lantern on a chain. Lit at night."""
    brass = s.grad([(0, "#B9842F"), (.4, "#FFE49A"), (.7, "#D9A443"), (1, "#8F6424")], "h")
    if night: s.glow(x, y + 10, 34, "#FFD98A", .85)
    s.add(f'<path d="M{x} 11V{y - 3.4}" stroke="#D9B25A" stroke-width=".8" stroke-dasharray="1.6 .8"/><circle cx="{x}" cy="{y - 2.2}" r="1.5" fill="none" stroke="#D9A443" stroke-width=".8"/>',
          f'<path d="M{x - 6.6} {y + 4}Q{x - 4} {y + .4} {x} {y - .8}Q{x + 4} {y + .4} {x + 6.6} {y + 4}Z" fill="{brass}"/><path d="M{x - 5.4} {y + 4}H{x + 5.4}L{x + 4.2} {y + 17}H{x - 4.2}Z" fill="{"#FFF3C8" if night else "#E9F4FB"}" opacity="{".97" if night else ".85"}"/>')
    if night: s.add(f'<path d="M{x} {y + 6.4}C{x + 2.6} {y + 10} {x + 2} {y + 13} {x} {y + 13.4}C{x - 2} {y + 13} {x - 2.6} {y + 10} {x} {y + 6.4}Z" fill="#FFB347"/><path d="M{x} {y + 9.4}C{x + 1.2} {y + 11.2} {x + 1} {y + 12.8} {x} {y + 13}C{x - 1} {y + 12.8} {x - 1.2} {y + 11.2} {x} {y + 9.4}Z" fill="#FFF7DC"/>')
    s.add(f'<path d="M{x} {y + 13.2}V{y + 17}" stroke="#F4ECD8" stroke-width="2"/><path d="M{x - 5.4} {y + 4}L{x - 4.2} {y + 17}M{x + 5.4} {y + 4}L{x + 4.2} {y + 17}M{x - 1.9} {y + 4}L{x - 1.5} {y + 17}M{x + 1.9} {y + 4}L{x + 1.5} {y + 17}" stroke="#A97A2E" stroke-width=".8" fill="none"/>',
          f'<path d="M{x - 6.4} {y + 3.4}H{x + 6.4}V{y + 5}H{x - 6.4}ZM{x - 5} {y + 16.6}H{x + 5}V{y + 18.6}H{x - 5}Z" fill="{brass}"/><path d="M{x - 2.4} {y + 18.6}H{x + 2.4}L{x} {y + 21}Z" fill="{brass}"/>')


def schach(s, night):
    """Bamboo poles and palm branches, with the sky (and at night the stars) showing between them."""
    P, P2 = ("#D9B36A", "#B98C46") if not night else ("#9C8462", "#77654F")
    greens = ("#5E9F4A", "#7BB85C", "#4A8A41", "#94C76E") if not night else ("#3E7D5C", "#55936C", "#2F6A4F", "#6CA87C")
    q, wide, parts = random.Random(11), 325, []
    for x in range(0, wide, 65): parts.append(f'<path d="M{x} 1.5L{x + 62} 3.4" stroke="{P2}" stroke-width="3"/><path d="M{x} 1L{x + 62} 2.9" stroke="{P}" stroke-width="1.8"/>')
    x = 4.0
    while x < wide:
        length, droop, k, c = 30 + q.random() * 20, 4 + q.random() * 7, q.choice((-1, 1)), q.choice(greens)
        y0 = q.random() * 3 - 1
        parts.append(f'<path d="M{n(x)} {n(y0)}Q{n(x + k * length * .5)} {n(y0 + droop * .3)} {n(x + k * length)} {n(y0 + droop)}" fill="none" stroke="{c}" stroke-width=".9"/>')
        for i in range(1, 12):
            t = i / 11
            px, py = x + k * length * t, y0 + droop * (.6 * t * (1 - t) + t * t)
            size = 9 * math.sin(math.pi * (.16 + t * .74))
            for side in (1, -1): parts.append(f'<path d="M{n(px)} {n(py)}q{n(k * size * .55)} {n(side * size * .28 + .5)} {n(k * size)} {n(side * size * .62 + 1)}q{n(-k * size * .62)} {n(-side * size * .1)} {n(-k * size)} {n(-side * size * .62 - 1)}Z" fill="{c}"/>')
        x += 17 + q.random() * 9
    s.defs.append(f'<g id="schach">{"".join(parts)}</g>')
    s.add(*(f'<use href="#schach" x="{x}"/>' for x in range(LEFT, RIGHT, wide)))
    s.add(f'<path d="M{LEFT} 11.6H{RIGHT}" stroke="{P2}" stroke-width="2.6"/><path d="M{LEFT} 11H{RIGHT}" stroke="{P}" stroke-width="1.5"/>')


def fruit(s, x, y, kind, night):
    s.add(f'<path d="M{x} 11V{n(y - 4)}" stroke="{"#FFFFFF" if not night else "#C9C2E6"}" stroke-width=".5" opacity=".8"/>')
    if kind == "pomegranate":
        s.add(f'<circle cx="{x}" cy="{y}" r="4.8" fill="{s.grad([(0, "#FF8C86"), (.5, "#DE3F4F"), (1, "#A8213D")], "r", chr(99) + "x=" + chr(34) + ".36" + chr(34) + " cy=" + chr(34) + ".34" + chr(34))}"/><path d="M{x - 1.8} {y + 4.2}L{x - 2.4} {y + 7}L{x - .8} {y + 5.8}L{x} {y + 7.4}L{x + .8} {y + 5.8}L{x + 2.4} {y + 7}L{x + 1.8} {y + 4.2}Z" fill="#B92C43"/>')
    elif kind == "grapes":
        for i, (dx, dy) in enumerate(((-3, 0), (0, 0), (3, 0), (-1.6, 2.7), (1.6, 2.7), (0, 5.3))): s.add(f'<circle cx="{x + dx}" cy="{n(y - 2 + dy)}" r="1.9" fill="{("#8E5CC2", "#A274D4", "#7A48B0")[i % 3]}"/>')
        s.add(leaf(x, y - 3, 5, 1.8, 60, "#6FB04E"))
    else:
        s.add(f'<circle cx="{x}" cy="{y}" r="4.4" fill="{s.grad([(0, "#FFD59A"), (.6, "#F99A45"), (1, "#E27426")], "r", chr(99) + "x=" + chr(34) + ".36" + chr(34) + " cy=" + chr(34) + ".34" + chr(34))}"/>', leaf(x, y - 4, 4.4, 1.5, 65, "#6FB04E"))


def chain(s, x1, x2, sag, night):
    """A paper chain, the kind children make."""
    colors, count = ("#EF6A7A", "#FFC94F", "#5DB8E8", "#8ACB6A", "#B78BE0"), round((x2 - x1) / 5)
    for i in range(count):
        t = (i + .5) / count
        s.add(f'<ellipse cx="{n(x1 + (x2 - x1) * t)}" cy="{n(12.5 + sag * 4 * t * (1 - t))}" rx="3" ry="1.9" fill="none" stroke="{colors[i % 5]}" stroke-width="1.15" transform="rotate({n((1 - 2 * t) * sag * 1.6 + (12 if i % 2 else -12))} {n(x1 + (x2 - x1) * t)} {n(12.5 + sag * 4 * t * (1 - t))})"' + (' opacity=".85"' if night else "") + "/>")


def bulbs(s, x1, x2, sag):
    s.add(f'<path d="M{x1} 12Q{n((x1 + x2) / 2)} {n(12 + sag * 2)} {x2} 12" fill="none" stroke="#2A2F5E" stroke-width=".6"/>')
    count = round((x2 - x1) / 13)
    for i in range(count):
        t = (i + .5) / count
        x, y = x1 + (x2 - x1) * t, 13.6 + sag * 4 * t * (1 - t)
        s.glow(x, y, 7, "#FFDF92", .75)
        s.add(f'<circle cx="{n(x)}" cy="{n(y)}" r="1.45" fill="#FFF4CF"/>')


def curtain(s, x, night):
    g = s.grad([(0, "#E9E3D2"), (.25, "#FFFFFF"), (.45, "#EDE8DA"), (.7, "#FFFFFF"), (1, "#E2DAC6")] if not night else [(0, "#7F83B8"), (.25, "#C3C5E8"), (.45, "#9397C8"), (.7, "#BDBFE4"), (1, "#7478AE")], "h")
    s.add(f'<path d="M{x} 11.5H{x + 34}C{x + 32} 30 {x + 20} 36 {x + 12} 43C{x + 17} 50 {x + 19} 60 {x + 19} 66H{x}Z" fill="{g}"/>',
          f'<path d="M{x + 9} 12C{x + 9} 28 {x + 7} 36 {x + 5} 43C{x + 7} 52 {x + 7} 60 {x + 7} 66M{x + 22} 12C{x + 20} 28 {x + 14} 36 {x + 9} 43" fill="none" stroke="{"#CFC6AF" if not night else "#686CA4"}" stroke-width=".5"/>',
          f'<path d="M{x - 1} 41.4Q{x + 6} 45.6 {x + 13} 42.4" fill="none" stroke="#EDBB4A" stroke-width="2" stroke-linecap="round"/>')


def sukkos_sky(night):
    s = Scene("sukkos sky")
    if night:  # the first night of Sukkos is a full moon too
        s.band(0, 82, s.grad([(0, "#0F2450"), (.4, "#214A7C"), (.7, "#5B86A8"), (1, "#5B86A8")]))
        s.stars(260, 46)
        for x, y, r in ((128, 30, 2.4), (230, 22, 2), (-120, 28, 2.4), (480, 26, 2.4), (760, 32, 2.2), (-420, 26, 2.4)): s.twinkle(x, y, r)
    else:
        s.band(0, 82, s.grad([(0, "#6FBDF0"), (.45, "#B5DFF9"), (.72, "#F0F8F6"), (1, "#F0F8F6")]))
        s.glow(265, 26, 95, "#FFF1BF", .7, 40)
        for x, y, r in ((296, 40, 5.4), (126, 38, 5.4), (-120, 32, 7), (-380, 34, 8), (-620, 31, 7), (460, 33, 7), (690, 31, 8), (960, 34, 7)): s.cloud(x, y, r)
    return s


def sukkos_front(night):
    s = Scene("sukkos")
    s.hills(54, 12, 180, "#A6D6A6" if not night else "#2F5F7E", 21); s.hills(60, 8, 110, "#86C38A" if not night else "#274F6C", 22)
    for x in (-700, -470, -240, -36, 420, 650, 880, 1110): curtain(s, x, night)
    schach(s, night)
    if night:
        for a, b in ((-700, -470), (-470, -240), (-240, -36), (104, 232), (232, 306), (420, 650), (650, 880), (880, 1110)): bulbs(s, a, b, 7)
    else:
        for a, b in ((-660, -470), (-430, -240), (-200, -36), (214, 306), (454, 650), (684, 880), (914, 1110)): chain(s, a, b, 7, night)
    for x, y, kind in ((122, 25, "pomegranate"), (296, 24, "grapes"), (142, 20, "orange"), (-80, 27, "pomegranate"), (-140, 24, "grapes"), (-330, 26, "orange"), (-560, 25, "pomegranate"), (500, 25, "orange"), (560, 27, "pomegranate"), (760, 25, "grapes"), (1000, 26, "orange")): fruit(s, x, y, kind, night)
    lantern(s, 232, 17, night)
    s.cloth(64, night, "#5E9F4A" if not night else "#BFE0A8")
    if night: s.glow(196, 52, 95, "#FFE3A0", .4, 38)
    s.shadow(172, 78, 34, 4, night); s.shadow(246, 77, 26, 4, night)
    lulav(s, 146, 80, 38, night)
    silver = s.grad([(0, "#8F9BB8"), (.22, "#FFFFFF"), (.5, "#C2CBDF"), (.74, "#FFFFFF"), (1, "#7C88A8")] if not night else [(0, "#6F78A4"), (.22, "#F3F1FF"), (.5, "#A6AED2"), (.74, "#FFF4DC"), (1, "#5F6896")], "h")
    s.add('<path d="M228 68Q234 62.6 246 63.4Q258 62.6 264 68Z" fill="#FFF3CF" stroke="#E6CF92" stroke-width=".4"/>')
    esrog(s, 246, 53, .86, 8, night)
    s.add(f'<path d="M225 66.6Q246 71.6 267 66.6L262 76Q246 80 230 76Z" fill="{silver}" stroke="#7D89A8" stroke-width=".5"/>', '<path d="M230.5 70Q246 74 261.5 70M232.5 74Q246 77.4 259.5 74" fill="none" stroke="#7D89A8" stroke-width=".45" opacity=".7"/>',
          '<path d="M228 67.4Q232 63 238 66.4Q244 69.6 249 66.8Q256 63.4 264 67.4" fill="none" stroke="#FFF3CF" stroke-width="2.2" stroke-linecap="round"/>')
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
    for name, k, draw in (("matza", 1.02, lambda c: matza(c, 0, 0, 14.2, 20, 11, False)), ("sukkos", .96, lambda c: esrog(c, 0, 1.4, 1, 8, False)), ("apple-honey", 1, lambda c: apple(c, 0, 0, 1.06))):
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
    scenes = {"matza": (matza_sky, matza_front, gold, full, 279, 19, 58), "sukkos": (sukkos_sky, sukkos_front, gold, full, 281, 28, 52),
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
