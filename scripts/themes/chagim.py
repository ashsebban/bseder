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


def matza_sky(night):
    s = Scene("matza sky")
    if night:  # the night of the Seder is always a full moon
        s.band(0, 82, s.grad([(0, "#221733"), (.42, "#46305A"), (.7, "#8A6076"), (1, "#8A6076")]))
        s.stars(190, 40)
        for x, y, r in ((120, 9, 2.4), (-60, 12, 2.4), (470, 9, 2.4), (690, 14, 2.2), (-320, 10, 2.4)): s.twinkle(x, y, r)
    else:
        s.band(0, 82, s.grad([(0, "#FFF1D6"), (.45, "#FFF8E8"), (.75, "#FFFCF4"), (1, "#FFFCF4")]))
        s.glow(279, 19, 110, "#FFE2A0", .8, 52)
    return s


def matza_front(night):
    """A stack of round matzos on white linen, one of them broken in two, and more stacks along the table on wide screens."""
    s = Scene("matza")
    s.hills(52, 12, 190, "#F6E4BE" if not night else "#5D4263", 3); s.hills(58, 8, 130, "#EFD6A2" if not night else "#4C3557", 8)
    s.cloth(60, night, "#D9A860" if not night else "#EBCB93")
    if night: s.glow(196, 44, 120, "#FFE0A8", .5, 46)
    for x, k, seed in ((-560, .82, 31), (-300, .9, 32), (-60, .8, 33), (470, .86, 34), (720, .92, 35), (980, .84, 36)):
        s.shadow(x, 74, 40 * k, 5, night); matza(s, x - 15 * k, 74 - 29 * k, 27 * k, 1, seed, night); matza(s, x + 15 * k, 74 - 26 * k, 25 * k, 2, seed + 40, night)
    s.shadow(196, 76, 78, 6, night)
    matza(s, 152, 45, 30, .4, 4, night); matza(s, 236, 46, 29, 1.2, 9, night); matza(s, 193, 40, 36, .15, 2, night)
    s.shadow(272, 77, 24, 4, night); matza(s, 262, 60, 17, .3, 21, night, broken=True)
    s.add('<g fill="%s"><path d="M250 74l3 -1.4l1.4 2l-3 1.4zM244.6 77l2 -.8l.8 1.4l-2 .6z"/><circle cx="255.6" cy="77.6" r=".8"/></g>' % ("#E6C080" if not night else "#EBC68A"))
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


def esrog_tree(s, x, y, k, night, seed):
    """The tree the esrog grows on, round and full, with its fruit among the leaves."""
    q, dark, mid, light = random.Random(seed), *(("#4F9A5B", "#66B06B", "#8CCB83") if not night else ("#1F5A68", "#2A6C75", "#3C8486"))
    s.add(f'<g transform="translate({x} {y}) scale({k})"><path d="M-1.6 2V-14H1.6V2Z" fill="{"#A87D55" if not night else "#5A5470"}"/><circle cy="-24" r="14" fill="{dark}"/><circle cx="-9" cy="-20" r="9" fill="{dark}"/><circle cx="9" cy="-20" r="9" fill="{dark}"/><circle cx="-4" cy="-28" r="9.6" fill="{mid}"/><circle cx="6" cy="-25" r="8" fill="{mid}"/><circle cx="-5" cy="-31" r="4.6" fill="{light}"/>'
          + "".join(f'<ellipse cx="{a}" cy="{b}" rx="2" ry="2.7" fill="{"#FFD84A" if not night else "#F6D873"}" stroke="{"#D7A326" if not night else "#B9924A"}" stroke-width=".4"/>' for a, b in ((-11, -17), (-3, -16), (5, -20), (11, -16), (-7, -26), (3, -30))) + "</g>")


def palm(s, x, y, k, night):
    """The date palm the lulav comes from."""
    dark, light, trunk = ("#3E8F4B", "#74B96B", "#B58C5E") if not night else ("#1F5F63", "#36807D", "#5C5674")
    s.add(f'<g transform="translate({x} {y}) scale({k})"><path d="M-1.8 2Q-.4 -18 .4 -36H2.6Q2.6 -18 3 2Z" fill="{trunk}"/><path d="{"".join(f"M-1.4 {-3 - i * 4.6:.1f}h4" for i in range(7))}" stroke="#00000022" stroke-width=".7"/>'
          + "".join(f'<path d="M1.4 -36Q{1.4 + 11 * math.sin(math.radians(a)):.1f} {-36 - 13 * math.cos(math.radians(a * .72)):.1f} {1.4 + 19 * math.sin(math.radians(a)):.1f} {-36 - 15 * math.cos(math.radians(a)) + 4:.1f}Q{1.4 + 10 * math.sin(math.radians(a)):.1f} {-36 - 7.6 * math.cos(math.radians(a * .72)):.1f} 1.4 -36Z" fill="{dark if i % 2 else light}"/>' for i, a in enumerate((-118, 118, -88, 88, -58, 58, -28, 28, 0))) + "</g>")


def minim_sky(night):
    s = Scene("arba minim sky")
    if night:  # the first night of Sukkos is a full moon
        s.band(0, 82, s.grad([(0, "#0F2450"), (.4, "#214A7C"), (.7, "#5B86A8"), (1, "#5B86A8")]))
        s.stars(260, 46)
        for x, y, r in ((128, 30, 2.4), (230, 22, 2), (-120, 28, 2.4), (480, 26, 2.4), (760, 32, 2.2), (-420, 26, 2.4)): s.twinkle(x, y, r)
    else:
        s.band(0, 82, s.grad([(0, "#6FBDF0"), (.45, "#B5DFF9"), (.72, "#F0F8F6"), (1, "#F0F8F6")]))
        s.glow(265, 26, 95, "#FFF1BF", .7, 40)
        for x, y, r in ((296, 40, 5.4), (126, 38, 5.4), (-120, 32, 7), (-380, 34, 8), (-620, 31, 7), (460, 33, 7), (690, 31, 8), (960, 34, 7)): s.cloud(x, y, r)
    return s


def minim_front(night):
    """The four species on a white cloth, and behind them where they grow: palms, esrog trees and willows."""
    s = Scene("arba minim")
    s.hills(50, 13, 200, "#BCE0AE" if not night else "#2F6480", 21); s.hills(60, 8, 120, "#9BD092" if not night else "#27536F", 22)
    for x, y, k in ((-690, 63, .9), (-455, 64, 1.05), (-205, 63, .95), (12, 64, .9), (404, 64, 1.05), (640, 63, .9), (905, 64, 1), (1120, 63, .9)): palm(s, x, y, k, night)
    for i, (x, y, k) in enumerate(((-575, 64, .95), (-330, 65, 1.05), (-95, 64, .95), (92, 65, .86), (326, 65, .95), (520, 65, 1.05), (775, 64, .95), (1015, 65, 1))): esrog_tree(s, x, y, k, night, i)
    for i in range(62):
        x = LEFT + i * 32 + (i * 7) % 11
        if not 118 < x < 300: willow(s, x, 10 + (i * 13) % 12, night, i)
    s.cloth(63, night, "#6FAE55" if not night else "#C4E3B0")
    if night: s.glow(204, 48, 110, "#FFE9A8", .42, 44)
    s.shadow(180, 78, 46, 4, night); s.shadow(268, 78, 26, 4, night)
    lulav(s, 134, 78, 52, night)
    silver = s.grad([(0, "#8F9BB8"), (.22, "#FFFFFF"), (.5, "#C2CBDF"), (.74, "#FFFFFF"), (1, "#7C88A8")] if not night else [(0, "#6F78A4"), (.22, "#F3F1FF"), (.5, "#A6AED2"), (.74, "#FFF4DC"), (1, "#5F6896")], "h")
    esrog(s, 266, 48, 1.08, 10, night)
    s.add(f'<path d="M243 64.6Q266 70 289 64.6L283.6 75Q266 79.4 248.4 75Z" fill="{silver}" stroke="#7D89A8" stroke-width=".5"/>', '<path d="M249 68.6Q266 73 283 68.6M251 73Q266 76.6 281 73" fill="none" stroke="#7D89A8" stroke-width=".45" opacity=".7"/>',
          '<path d="M246 65.6Q251 60.4 258 64.4Q265 68 271 64.6Q279 60.8 286 65.6" fill="none" stroke="#FFF3CF" stroke-width="2.4" stroke-linecap="round"/>')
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
