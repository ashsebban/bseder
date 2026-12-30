"""Puts each holy city's element in front of the city: fire on the walls of Jerusalem, the layers of the earth under Chevron, the Kinneret's
waves at the foot of Tiberias, and wind and mist through Tzfat. Adds one group to day.svg, night.svg and their -wide versions, in place of
the last one, so it can run again. Then run city-skies.py, which makes the picker tiles from them.

    python3 scripts/themes/elements.py && python3 scripts/themes/city-skies.py
"""
from pathlib import Path
import math, random, re

THEMES = Path(__file__).resolve().parents[2] / "public/themes"
# Everything is drawn on 62 high. The phone's 360 are in the middle of the wide 960.

def flame(x, y, h, night, seed=0):
    w = h * .36
    lean = (-1 if seed % 2 else 1) * w * .25
    out = f"M{x + lean:.1f} {y - h:.1f}C{x + w * .5:.1f} {y - h * .68:.1f} {x + w * 1.15:.1f} {y - h * .5:.1f} {x + w:.1f} {y - h * .22:.1f}Q{x + w * .8:.1f} {y:.1f} {x:.1f} {y:.1f}T{x - w:.1f} {y - h * .24:.1f}C{x - w * 1.1:.1f} {y - h * .46:.1f} {x - w * .5:.1f} {y - h * .52:.1f} {x - w * .42:.1f} {y - h * .72:.1f}Q{x - w * .1:.1f} {y - h * .66:.1f} {x + lean:.1f} {y - h:.1f}Z"
    mid = f"M{x + lean * .5:.1f} {y - h * .66:.1f}Q{x + w * .75:.1f} {y - h * .34:.1f} {x + w * .5:.1f} {y - h * .1:.1f}Q{x:.1f} {y + h * .02:.1f} {x - w * .5:.1f} {y - h * .1:.1f}Q{x - w * .7:.1f} {y - h * .34:.1f} {x + lean * .5:.1f} {y - h * .66:.1f}Z"
    core = f"M{x:.1f} {y - h * .36:.1f}Q{x + w * .4:.1f} {y - h * .16:.1f} {x:.1f} {y - h * .04:.1f}Q{x - w * .4:.1f} {y - h * .16:.1f} {x:.1f} {y - h * .36:.1f}Z"
    halo = f'<ellipse cx="{x:.1f}" cy="{y - h * .45:.1f}" rx="{h * 1.5:.1f}" ry="{h * 1.3:.1f}" fill="url(#elglow)"/>' if night else ""
    return halo + f'<path d="{out}" fill="url(#elfire)"/><path d="{mid}" fill="#FFD266"/><path d="{core}" fill="#FFF7DA"/>'

def fire(w, night):
    """Braziers all along the wall, and the fire on the mizbeach beside the Heichal."""
    mid, stone, line = (w - 360) / 2, "#F3E4C2" if not night else "#C9A878", "#C79A55" if not night else "#8A6440"
    defs = '<linearGradient id="elfire" x2="0" y2="1"><stop stop-color="#F58A3C"/><stop offset=".55" stop-color="#FBA648"/><stop offset="1" stop-color="#FFC55E"/></linearGradient><radialGradient id="elglow"><stop stop-color="#FFD48A" stop-opacity=".62"/><stop offset=".5" stop-color="#FFB56A" stop-opacity=".2"/><stop offset="1" stop-color="#FFB56A" stop-opacity="0"/></radialGradient>'
    body, x, i = [], 14, 0
    while x < w:
        at = x - mid
        if not 164 < at < 230: body.append(flame(x, 36.4, 8.6 if i % 2 else 10.4, night, i) + f'<path d="M{x - 3.4:.1f} 36H{x + 3.4:.1f}L{x + 1.5:.1f} 39.4H{x + .7:.1f}V44H{x - .7:.1f}V39.4H{x - 1.5:.1f}Z" fill="{"#D9A443" if not night else "#C08A3C"}" stroke="{line}" stroke-width=".4"/>')
        x += 29; i += 1
    a = mid + 211
    body.append(flame(a, 34.6, 21, night) + flame(a - 5, 35, 11, False, 1) + flame(a + 5, 35, 12, False))
    body.append(f'<path d="M{a - 11} 44V36.4H{a - 9.6}V34.4H{a - 7.4}V36.4H{a + 7.4}V34.4H{a + 9.6}V36.4H{a + 11}V44Z" fill="{stone}" stroke="{line}" stroke-width=".5" stroke-linejoin="round"/><path d="M{a - 11} 40H{a + 11}M{a - 4} 36.4V40M{a + 4} 36.4V40M{a} 40V44" stroke="{line}" stroke-width=".4" opacity=".6"/>')
    return defs, "".join(body)

def wave(w, y, size, step, phase=0.0):
    d, x = f"M-20 70V{y:.1f}", -20.0
    while x < w + step:
        d += f"Q{x + step / 4:.1f} {y - size:.1f} {x + step / 2:.1f} {y:.1f}T{x + step:.1f} {y:.1f}"; x += step
    return d + "V70Z"

def earth(w, night):
    """Under the hills: soil, clay, chalk and rock, with stones in them."""
    q = random.Random(4)
    layers = ("#8C5A3C", "#C46A45", "#E3A266", "#B4553A", "#7A3D30") if not night else ("#4A3048", "#7D4448", "#A8685A", "#6E3A48", "#432741")
    body = [f'<path d="{wave(w, 52.4 + i * 2.7, 1.1 + i * .12, 74 + i * 17)}" fill="{c}"/>' for i, c in enumerate(layers)]
    stones = "".join(f'<ellipse cx="{q.uniform(0, w):.1f}" cy="{q.uniform(54.5, 61):.1f}" rx="{q.uniform(.9, 2.3):.1f}" ry="{q.uniform(.6, 1.3):.1f}"/>' for _ in range(int(w / 7)))
    body += [f'<g fill="{"#F6D9AE" if not night else "#C99A86"}" opacity=".6">{stones}</g>']
    return "", "".join(body)

def water(w, night):
    """Waves right in front, with foam on them."""
    q = random.Random(9)
    rows = (("#5CD0D8", 48.6, 1.9, 46), ("#2BB1C2", 52.4, 2.1, 38), ("#118FA6", 56.6, 2.0, 52)) if not night else (("#2A7391", 48.6, 1.9, 46), ("#1C5B7C", 52.4, 2.1, 38), ("#114565", 56.6, 2.0, 52))
    foam, body = "#FFFFFF" if not night else "#BFE9F0", []
    for i, (c, y, size, step) in enumerate(rows):
        d = wave(w, y, size, step)
        body.append(f'<path d="{d}" fill="{c}"/><path d="{d[d.index("Q"):-4].join(("M-20 %.1f" % y, ""))}" fill="none" stroke="{foam}" stroke-width="{1.1 - i * .15:.2f}" stroke-linecap="round" opacity="{(.95, .85, .7)[i] if not night else (.6, .5, .4)[i]}"/>')
    body.append(f'<path d="{"".join(f"M{q.uniform(0, w):.0f} {q.uniform(52, 60):.1f}h{q.uniform(3, 8):.1f}" for _ in range(int(w / 9)))}" stroke="{foam}" stroke-width=".7" stroke-linecap="round" opacity="{.6 if not night else .3}"/>')
    return "", "".join(body)

def dove(x, y, k, color, line, flip=1):
    return f'<g transform="translate({x:.1f} {y}) scale({k * flip} {k})" fill="{color}" stroke="{line}" stroke-width=".5" stroke-linejoin="round"><path d="M-7 1.6L-11 3.6L-10.4 1L-12.4 -.4C-9 -.6 -6 -.4 -3 -1.4C-1 -2.4 2 -3.4 4.6 -2.6L6.6 -2L4.8 -1C4 1.6 .4 3.4 -3 3Z"/><path d="M-3.4 -.6C-6 -4.6 -6.4 -8.6 -5 -11C-2 -8.4 1.4 -5.4 2 -1.8Z"/><path d="M-1 -1C0 -5.4 2.6 -8.4 5.4 -9.4C5.6 -6 4 -2.6 2.4 -1.4Z"/></g>'

def air(w, night):
    """Mist lying between the houses, wind curling through it, and doves."""
    mid, mist, wind = (w - 360) / 2, "#FFFFFF" if not night else "#C6CBF6", "#FFFFFF" if not night else "#DDE0FF"
    q = random.Random(12)
    defs = f'<radialGradient id="elmist"><stop stop-color="{mist}" stop-opacity="{.95 if not night else .5}"/><stop offset=".55" stop-color="{mist}" stop-opacity="{.55 if not night else .24}"/><stop offset="1" stop-color="{mist}" stop-opacity="0"/></radialGradient>'
    body = [f'<ellipse cx="{i * 38 + q.uniform(-10, 10):.0f}" cy="{q.uniform(47, 60):.1f}" rx="{q.uniform(36, 62):.0f}" ry="{q.uniform(5, 9):.1f}" fill="url(#elmist)"/>' for i in range(int(w / 38) + 2)]
    curl = "M0 0C12 -4 22 3 34 -1C41 -3.6 42 -9 37.4 -9.4C34 -9.6 33 -6 36 -5.4M6 3.6C16 1 24 6.4 33 4C38 2.8 40 6.8 37 8C34.8 8.6 33.8 6.6 35.4 5.8"
    o = 0 if w == 360 else 300
    body += [f'<path d="{curl}" transform="translate({x + o} {y}) scale({s})" fill="none" stroke="{wind}" stroke-width="{1.5 / s:.2f}" stroke-linecap="round" opacity="{.95 if not night else .6}"/>' for x, y, s in ((112, 33, .8), (204, 45, .95), (232, 19, .6))]
    if w != 360: body += [f'<path d="{curl}" transform="translate({x} {y}) scale({s})" fill="none" stroke="{wind}" stroke-width="{1.5 / s:.2f}" stroke-linecap="round" opacity="{.9 if not night else .55}"/>' for x, y, s in ((90, 40, 1), (250, 24, .8), (640, 42, 1), (810, 26, .9))]
    c, l = ("#FFFFFF", "#7FA6D6") if not night else ("#E9EBFF", "#6A78C2")
    body += [dove(mid + 150, 17, .82, c, l), dove(mid + 262, 32, .62, c, l, -1)]
    return defs, "".join(body)

for city, draw in {"jerusalem": fire, "chevron": earth, "tiberias": water, "tzfat": air}.items():
    for name in ("day", "night", "day-wide", "night-wide"):
        path = THEMES / city / f"{name}.svg"
        svg = re.sub(r'<g id="element".*?<!--element--></g>', "", path.read_text(), flags=re.S)
        w, h = map(float, re.search(r'viewBox="0 0 (\d+) (\d+)"', svg).groups())
        defs, body = draw(int(w), name.startswith("night"))
        i = svg.rindex("</svg>")
        path.write_text(svg[:i] + f'<g id="element" transform="scale(1 {h / 62:.4f})"><defs>{defs}</defs>{body}<!--element--></g>' + svg[i:])
