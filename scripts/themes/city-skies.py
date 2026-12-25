"""Draws the skies, suns and moons of the Four Holy Cities, and their picker tiles.

Each sky is the city's own element: Jerusalem is fire, Tzfat is air, Chevron is earth and Tiberias is water.
Writes sky-*.svg, sun.svg, moon.svg and preview-*.svg into public/themes/<city>/, next to the drawing of the city itself
(day.svg, night.svg and their -wide versions). Run from any directory: python3 scripts/themes/city-skies.py
"""
from pathlib import Path
import math
import random
import re

THEMES = Path(__file__).resolve().parents[2] / "public/themes"
PHONE, WIDE = 360, 960
SUN_X = 250  # in the phone scene. The wide scene has the phone's 360 in its middle, 300 from the left.


def f(n): return f"{n:.2f}".rstrip("0").rstrip(".")


def stops(colors):
    return "".join(f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a}"' if a != 1 else "") + "/>" for o, c, a in ((*s, 1)[:3] for s in colors))


class Sky:
    def __init__(self, width, height, seed):
        self.w, self.h, self.defs, self.body, self.n, self.rng = width, height, [], [], 0, random.Random(seed)
        self.shift = (width - PHONE) / 2
        self.tall = 1.3 if height == 82 else 1  # the header squeezes an 82-high scene, so draw it taller to look right

    def gradient(self, colors, across=False, radial=False):
        self.n += 1
        name = f"k{self.n}"
        tag = "radialGradient" if radial else "linearGradient"
        where = "" if radial or across else ' x2="0" y2="1"'
        self.defs.append(f'<{tag} id="{name}"{where}>{stops(colors)}</{tag}>')
        return f"url(#{name})"

    def fill(self, colors): self.body.append(f'<rect width="{self.w}" height="{self.h}" fill="{self.gradient(colors)}"/>')

    def glow(self, x, y, rx, ry, color, strength):
        g = self.gradient([(0, color, strength), (.45, color, strength * .45), (1, color, 0)], radial=True)
        self.body.append(f'<ellipse cx="{f(x + self.shift)}" cy="{f(y)}" rx="{f(rx)}" ry="{f(ry)}" fill="{g}"/>')

    def repeat(self, x):
        """The same thing in the phone scene and on both sides of it in the wide one."""
        return [x + self.shift + o for o in ((0,) if self.w == PHONE else (-330, 0, 330)) if -90 < x + self.shift + o < self.w + 90]

    def cloud(self, x, y, size, top, under, strength=.95, edge=None):
        """A heap of round tops on a flat, fading base."""
        bumps = [(-1.5, .3), (-.95, .62), (-.25, 1), (.45, .78), (1.05, .46), (1.6, .24)]
        light = self.gradient([(0, top, strength), (.55, top, strength * .8), (1, under, strength * .15)])
        for cx in self.repeat(x):
            parts, s = [], size
            for dx, r in bumps:
                r2 = r * s * (.92 + self.rng.random() * .16)
                parts.append((cx + dx * s, y, r2 * 1.05, r2 * self.tall))
            d = f"M{f(cx - 2 * s)} {f(y)}"
            for px, py, rx, ry in parts: d += f"A{f(rx)} {f(ry)} 0 0 1 {f(px + rx * .8)} {f(py)}"
            d += f"Q{f(cx + 2.3 * s)} {f(y + .12 * s)} {f(cx + 1.6 * s)} {f(y + .22 * s * self.tall)}H{f(cx - 1.7 * s)}Q{f(cx - 2.3 * s)} {f(y + .12 * s)} {f(cx - 2 * s)} {f(y)}Z"
            self.body.append(f'<path d="{d}" fill="{light}"' + (f' stroke="{edge}" stroke-width=".55" stroke-opacity=".7"' if edge else "") + "/>")

    def ribbon(self, x, y, length, thick, color, strength, curve=0.0):
        """A long thin cloud pulled out by the wind: soft strands with no edges."""
        g = self.gradient([(0, color, strength), (.5, color, strength * .55), (1, color, 0)], radial=True)
        for cx in self.repeat(x):
            for dx, dy, size, fat in ((0, 0, 1, 1), (-.24, .55, .62, .8), (.27, -.5, .55, .7), (.1, .9, .4, .55)):
                px, py = cx + dx * length, y + (dy * thick + dx * curve * 4) * self.tall
                self.body.append(f'<ellipse cx="{f(px)}" cy="{f(py)}" rx="{f(length / 2 * size)}" ry="{f(thick * fat * self.tall)}" fill="{g}" transform="rotate({f(curve * 1.4)} {f(px)} {f(py)})"/>')

    def stars(self, count, low, color="#FFF6DF", bright=3):
        """Mostly pinpricks, a few that twinkle."""
        total = round(count * self.w / PHONE)
        for i in range(total):
            x, y = (i + self.rng.random()) * self.w / total, 1 + self.rng.random() ** 1.3 * low
            self.body.append(f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="{f(.22 + self.rng.random() * .4)}" ry="{f((.22 + self.rng.random() * .4) * self.tall)}" fill="{color}" opacity="{f(.4 + self.rng.random() * .55)}"/>')
        for i in range(round(bright * self.w / PHONE)):
            x, y, r = (i + .2 + self.rng.random() * .6) * self.w / round(bright * self.w / PHONE), 3 + self.rng.random() * low * .55, 1.7 + self.rng.random()
            t = r * self.tall
            self.body.append(f'<path d="M{f(x)} {f(y - t)}Q{f(x + .18)} {f(y - .18)} {f(x + r)} {f(y)}Q{f(x + .18)} {f(y + .18)} {f(x)} {f(y + t)}Q{f(x - .18)} {f(y + .18)} {f(x - r)} {f(y)}Q{f(x - .18)} {f(y - .18)} {f(x)} {f(y - t)}Z" fill="{color}"/>')

    def birds(self, places, color):
        for x, y, s in places:
            for cx in self.repeat(x)[len(self.repeat(x)) // 2:][:1]:
                self.body.append(f'<path d="M{f(cx - s)} {f(y - s * .3)}Q{f(cx - s * .45)} {f(y - s * .75)} {f(cx)} {f(y)}Q{f(cx + s * .45)} {f(y - s * .75)} {f(cx + s)} {f(y - s * .3)}" fill="none" stroke="{color}" stroke-width=".8" stroke-linecap="round"/>')

    def rays(self, x, y, reach, count, color, strength, spread=(200, 340)):
        g = self.gradient([(0, color, strength), (1, color, 0)], radial=True)
        self.defs[-1] = self.defs[-1].replace("<radialGradient ", f'<radialGradient gradientUnits="userSpaceOnUse" cx="{f(x + self.shift)}" cy="{f(y)}" r="{f(reach)}" ')
        for i in range(count):
            a = math.radians(spread[0] + (spread[1] - spread[0]) * (i + .5) / count)
            w = math.radians(2.2 + 2.2 * (i % 2))
            p = [(x + self.shift + reach * math.cos(a + k), y + reach * math.sin(a + k)) for k in (-w, w)]
            self.body.append(f'<path d="M{f(x + self.shift)} {f(y)}L{f(p[0][0])} {f(p[0][1])}L{f(p[1][0])} {f(p[1][1])}Z" fill="{g}"/>')

    def svg(self): return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" preserveAspectRatio="none"><defs>{"".join(self.defs)}</defs>'
                           f'{"".join(self.body)}</svg>\n')


# ─── The four skies ───────────────────────────────────────────────────────────

def jerusalem(s, night):  # fire: light, and gold on the edge of everything
    if night:
        s.fill([(0, "#141C48"), (.45, "#2C3873"), (.8, "#6A6796"), (1, "#E6C48E")])
        s.rays(180, 34, 130, 11, "#FFE9B8", .25, (196, 344))
        s.glow(180, 24, 95, 34, "#FFD98C", .55)
        s.stars(46, 26)
        s.ribbon(85, 11, 150, 2.6, "#C9CBEA", .3, .6); s.ribbon(312, 15, 140, 2.6, "#F0D7AE", .3, -.5)
    else:
        s.fill([(0, "#8EC5F2"), (.35, "#C4E2F8"), (.62, "#FFF1CE"), (1, "#FFE2A4")])
        s.glow(SUN_X, 12, 130, 44, "#FFE08A", .8)
        s.ribbon(70, 6, 170, 2.2, "#FFFFFF", .8, .5); s.ribbon(318, 6, 130, 2, "#FFFFFF", .8, -.5)
        s.cloud(137, 12.5, 6.4, "#FFFFFF", "#FFEBC0", edge="#FFD98A"); s.cloud(88, 10, 4.6, "#FFFFFF", "#FFEBC0", .9, edge="#FFD98A"); s.cloud(24, 13, 6, "#FFFFFF", "#FFEBC0", .9, edge="#FFD98A")
        s.cloud(324, 13, 6.4, "#FFFFFF", "#FFE6B0", .95, edge="#FFD98A")


def tzfat(s, night):  # air: nothing but wind and height
    if night:
        s.fill([(0, "#10183F"), (.4, "#26346F"), (.75, "#5562A0"), (1, "#A9AFDA")])
        s.glow(110, 10, 190, 22, "#8E9BE0", .38); s.glow(265, 18, 120, 26, "#B8B4F0", .34)
        s.stars(110, 34, "#F4F3FF", 5)
        for x, y, l, t, a, c in ((90, 22, 230, 4, .3, 1.6), (262, 12, 200, 3, .28, -1.4), (190, 31, 260, 4, .3, .8)): s.ribbon(x, y, l, t, "#C9D0FA", a, c)
    else:
        s.fill([(0, "#6FB4EA"), (.4, "#A9D4F4"), (.75, "#DCEAFB"), (1, "#F3EBFA")])
        s.glow(SUN_X, 14, 90, 40, "#FFF6D8", .85)
        for x, y, l, t, a, c in ((62, 6, 190, 3.6, .9, 1.5), (200, 5, 180, 2.8, .8, -1.2), (330, 9, 160, 3.4, .85, 1.4), (165, 17, 220, 4.2, .85, -1.2), (60, 25, 180, 4.4, .8, .8), (275, 27, 210, 4.6, .85, -.8)):
            s.ribbon(x, y, l, t, "#FFFFFF", a, c)
        s.cloud(176, 13, 6.2, "#FFFFFF", "#E3EDFC", .9); s.cloud(98, 9, 4.6, "#FFFFFF", "#E3EDFC", .85); s.cloud(318, 11, 6, "#FFFFFF", "#E3EDFC", .85)
        s.birds([(206, 9, 3), (215, 12.5, 2.4), (199, 13, 2.1)], "#5B84AE")


def chevron(s, night):  # earth: the sun goes down into the hills
    if night:
        s.fill([(0, "#1E2148"), (.35, "#40396A"), (.6, "#7E5877"), (1, "#C98A72")])
        s.glow(SUN_X, 17, 100, 44, "#FFDDA6", .5)
        s.stars(44, 22, "#FFEBD2")
        for x, y, l, t, a, c in ((70, 20, 190, 2.4, .34, .3), (300, 12, 170, 2, .3, -.3), (170, 9, 160, 1.7, .26, .2)): s.ribbon(x, y, l, t, "#F0B79A", a, c)
    else:
        s.fill([(0, "#9FCBE4"), (.22, "#D3DFDB"), (.42, "#FBE3B8"), (.7, "#FFC890"), (1, "#F7AE79")])
        s.glow(SUN_X, 19, 135, 50, "#FFE9B0", .9)
        for x, y, l, t, a, c in ((80, 8, 200, 2.6, .85, .3), (300, 6, 190, 2.2, .8, -.3), (180, 14, 230, 2.6, .7, .2), (40, 19, 170, 2.4, .75, -.2), (325, 21, 150, 2.4, .75, .2)): s.ribbon(x, y, l, t, "#FFF3DE", a, c)
        for x, y, l, t, a in ((110, 10.5, 150, 1.5, .55), (290, 9, 140, 1.4, .5)): s.ribbon(x, y, l, t, "#F2A37C", a)


def tiberias(s, night):  # water: morning comes up out of the lake
    if night:
        s.fill([(0, "#0B2145"), (.3, "#1B4468"), (.5, "#3E7F93"), (1, "#3E7F93")])
        s.glow(SUN_X, 15, 100, 42, "#D8F4EE", .4)
        s.stars(60, 26, "#EAFBFF")
        s.ribbon(110, 21, 180, 2.6, "#A6DCE2", .3, .5); s.ribbon(310, 10, 150, 2, "#A6DCE2", .28, -.4)
    else:
        s.fill([(0, "#7CCBE8"), (.2, "#B9E5EE"), (.36, "#FFEBCB"), (.46, "#FFCFA3"), (1, "#FFCFA3")])
        s.glow(SUN_X, 29, 120, 40, "#FFE3A6", .95)
        s.cloud(150, 14, 7.5, "#FFFFFF", "#FFDDBB"); s.cloud(318, 12, 8, "#FFFFFF", "#FFE0C0", .92); s.cloud(38, 11, 6, "#FFFFFF", "#FFE6CC", .85)
        s.ribbon(215, 7, 130, 2, "#FFFFFF", .8, .4); s.ribbon(215, 23, 170, 2.2, "#FFF1DD", .8, -.2)
        s.birds([(190, 17, 3.2), (200, 20.5, 2.5), (181, 21, 2.2)], "#5C8E9E")


def sun(core, edge, glow, radius, rays=0):
    r = ""
    for i in range(rays):
        a, reach = math.radians(360 * i / rays), 43 if i % 2 else 34
        w = math.radians(4)
        x = [(50 + (radius + 3) * math.cos(a + k), 50 + (radius + 3) * math.sin(a + k)) for k in (-w * 1.7, w * 1.7)]
        r += f'<path d="M{f(x[0][0])} {f(x[0][1])}L{f(50 + reach * math.cos(a))} {f(50 + reach * math.sin(a))}L{f(x[1][0])} {f(x[1][1])}Z" fill="{edge}" opacity=".22"/>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="g">{stops([(0, glow, .95), (.32, glow, .55), (.62, glow, .16), (1, glow, 0)])}</radialGradient>'
            f'<radialGradient id="c" cx=".42" cy=".38">{stops([(0, "#FFFFFF"), (.45, core), (1, edge)])}</radialGradient></defs><circle cx="50" cy="50" r="50" fill="url(#g)"/>{r}<circle cx="50" cy="50" r="{radius}" fill="url(#c)"/></svg>\n')


def moon(color, shade, glow, radius, full=False):
    r = radius
    body = (f'<circle cx="50" cy="50" r="{r}" fill="url(#c)"/><g fill="{shade}" opacity=".45"><circle cx="{f(50 - r * .3)}" cy="{f(50 - r * .25)}" r="{f(r * .22)}"/><circle cx="{f(50 + r * .32)}" cy="{f(50 + r * .1)}" r="{f(r * .28)}"/><circle cx="{f(50 - r * .15)}" cy="{f(50 + r * .45)}" r="{f(r * .16)}"/></g>'
            if full else f'<path d="M{f(50 + r * .25)} {f(50 - r)}A{r} {r} 0 1 0 {f(50 + r * .95)} {f(50 + r * .42)}A{f(r * .84)} {f(r * .84)} 0 0 1 {f(50 + r * .25)} {f(50 - r)}Z" fill="url(#c)"/>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="g">{stops([(0, glow, .6), (.35, glow, .28), (.7, glow, .07), (1, glow, 0)])}</radialGradient>'
            f'<radialGradient id="c" cx=".38" cy=".35">{stops([(0, "#FFFFFF"), (1, color)])}</radialGradient></defs><circle cx="50" cy="50" r="50" fill="url(#g)"/>{body}</svg>\n')


# name: (scene height, sky, sun, moon, how far down the sun and the moon sit, how wide their pictures are)
CITIES = {
    "jerusalem": (62, jerusalem, sun("#FFEBA0", "#FFCB4D", "#FFF0BE", 13, 12), moon("#FBEBC2", "#E5CE97", "#FFE9B8", 14), 13, 12, 58),
    "tzfat": (82, tzfat, sun("#FFF3BE", "#FFDF86", "#FFFFFF", 13), moon("#E9ECFF", "#C5CBEE", "#CFD6FF", 14), 15, 14, 72),
    "chevron": (82, chevron, sun("#FFD78C", "#FF9F55", "#FFE2A8", 19), moon("#FFE3B4", "#EFC58C", "#FFDDA6", 17, True), 20, 16, 84),
    "tiberias": (82, tiberias, sun("#FFE9A6", "#FFC25F", "#FFF0C4", 16), moon("#E9FBF7", "#BFE3DF", "#D8F4EE", 14), 30, 14, 80),
}


def main():
    for name, (height, sky, day_sun, night_moon, sun_y, moon_y, size) in CITIES.items():
        folder = THEMES / name
        for width, wide in ((PHONE, ""), (WIDE, "-wide")):
            for mode in ("day", "night"):
                drawing = Sky(width, height, name + mode)
                sky(drawing, mode == "night")
                (folder / f"sky-{mode}{wide}.svg").write_text(drawing.svg())
        (folder / "sun.svg").write_text(day_sun)
        (folder / "moon.svg").write_text(night_moon)
        for mode, preview, body, y in (("day", "light", day_sun, sun_y), ("night", "dark", night_moon, moon_y)):
            inside = lambda text: re.sub(r"^<svg[^>]*>|</svg>\s*$", "", text.strip())
            body = inside(body).replace('id="', 'id="b').replace("url(#", "url(#b")
            across = size * (1 if height == 62 else .8)
            tall = across * (1.3 if height == 82 else 1)
            place = f'<g transform="translate({f(SUN_X - across / 2)} {f(y - tall / 2)}) scale({f(across / 100)} {f(tall / 100)})">{body}</g>'
            # The picker tile: the middle of the scene, in its true proportions, cropped rather than stretched to fit.
            true = 1 if height == 62 else .766
            (folder / f"preview-{preview}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="70 0 290 {f(height * true)}" preserveAspectRatio="xMidYMid slice"><g transform="scale(1 {true})">'
                + inside((folder / f"sky-{mode}.svg").read_text()) + place + inside((folder / f"{mode}.svg").read_text()) + "</g></svg>\n")


if __name__ == "__main__":
    main()
