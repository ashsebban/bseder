"""Draws the Shabbos Candles header into public/themes/shabbos-candles/: day.svg and night.svg.

A home on Friday, just before lighting. It is about the two candlesticks and nothing else: they stand in front of the window, between white
curtains, and everything around them is quiet. No becher and no challos: those are Kiddush and Challah. By day it is cream and silver. At
night the room is dark and still, and the candles light it. The candlestick and the flowers are finished drawings, kept in
pieces/. The classes are what src/themes/shabbos-candles/scene.css moves: the sun, the moon, the stars, each candle, and its light.

    python3 scripts/themes/candles.py
"""
from importlib import import_module
from pathlib import Path
import math, random, sys

HERE = Path(__file__).parent
OUT = HERE.parents[1] / "public/themes/shabbos-candles"
STAND = (HERE / "pieces/candlestick.svg").read_text().strip()
FLOWERS = (HERE / "pieces/flowers.svg").read_text().strip()
sys.path.insert(0, str(HERE))
drape = import_module("shabbos-curtains").drape
LEFT, RIGHT, TOP, BOTTOM = -3540, 4260, -64.3, 150   # a phone shows about -250 to 970, with 150 to 640 free of buttons
CANDLES, BASE, SIZE = (349, 441), 138, 1.42
MID = sum(CANDLES) / 2
SILL = 102

def lin(name, *stops, flat=False): return f'<linearGradient id="{name}" x2="{1 if flat else 0}" y2="{0 if flat else 1}">' + "".join(f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a[0]}"' if a else "") + "/>" for o, c, *a in stops) + "</linearGradient>"
def rad(name, *stops): return f'<radialGradient id="{name}">' + "".join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in stops) + "</radialGradient>"
def near(name, *stops):
    """Light on a curtain, from the flame beside it. Measured inside the curtain's own drawing, so it is mirrored together with it."""
    return f'<radialGradient id="{name}" gradientUnits="userSpaceOnUse" cx="46" cy="-34" r="150">' + "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops) + "</radialGradient>"
def band(y, h, fill): return f'<rect x="{LEFT}" y="{y}" width="{RIGHT - LEFT}" height="{h}" fill="{fill}"/>'

def window(x, night):
    """The window behind the candles, with the street, the sun and the moon in it."""
    glass = f"M{x - 92} 94V-8Q{x - 92} -54 {x} -54T{x + 92} -8V94Z"
    view = [f'<rect x="{x - 94}" y="-56" width="188" height="152" fill="url(#sky)"/>']
    if not night:
        view.append(f'<rect class="lichter-dusk" opacity="0" x="{x - 94}" y="-56" width="188" height="152" fill="url(#dusk)"/>')
        view.append(f'<g class="lichter-sun"><circle cx="{x + 23}" cy="-10" r="52" fill="url(#sunlight)"/><circle cx="{x + 23}" cy="-10" r="14" fill="#FFE6A8"/></g>')
        view.append(f'<g fill="#FFFFFF" opacity=".85"><path d="M{x - 84} 22q8 -9 18 -3q10 -10 22 0q10 -2 13 5h-54z"/><path d="M{x + 40} 8q7 -7 15 -2q8 -8 17 0q8 -1 10 5h-43z"/></g>')
        roof, wall, wall2, pane, tree, tree2 = "#A9ABB8", "#EFE6D3", "#E2D7C2", "#AEB2BF", "#AEBB9C", "#C3CDB0"
    else:
        q = random.Random(31)
        spots = [(q.uniform(-88, 88), q.uniform(-48, 40), q.uniform(.6, 1.4), q.uniform(.45, .95)) for _ in range(34)]
        view += [f'<circle cx="{x + a:.0f}" cy="{b:.0f}" r="{r:.1f}" fill="#FFF9E8" opacity="{o:.2f}"/>' for a, b, r, o in spots if math.hypot(a - 20, b - 13) > 22]  # none on the moon
        view += [f'<circle class="lichter-star" style="animation-delay:-{k * 1.1:.1f}s;--lichter-base:.95" cx="{x + a}" cy="{b}" r="1.9" fill="#FFFBEA" opacity=".95"/>' for k, (a, b) in enumerate(((-24, 18), (22, -40), (68, 20)))]
        view.append(f'<g class="lichter-moon"><g transform="translate(20 21)"><circle cx="{x}" cy="-8" r="34" fill="url(#moonlight)"/><path d="M{x + 5} -21A13.4 13.4 0 1 0 {x + 13} -1A11 11 0 0 1 {x + 5} -21Z" fill="#F4F3FF"/></g></g>')
        roof, wall, wall2, pane, tree, tree2 = "#070A1A", "#171D38", "#11162D", "#FFDC96", "#0C1024", "#121730"
    for dx, w, h, c in ((-94, 44, 30, wall2), (-50, 40, 40, wall), (12, 40, 36, wall), (54, 42, 30, wall2)):
        top = 96 - h
        view.append(f'<rect x="{x + dx}" y="{top}" width="{w}" height="{h}" fill="{c}"/><path d="M{x + dx - 4} {top}L{x + dx + w / 2} {top - 12}L{x + dx + w + 4} {top}Z" fill="{roof}"/>')
        view += [f'<path d="M{x + dx + w * k:.1f} {top + 20}V{top + 11}a4.4 4.4 0 0 1 8.8 0V{top + 20}Z" fill="{pane}"/>' for k in (.2, .58)]
    view.append(f'<g fill="{tree}"><circle cx="{x - 2}" cy="86" r="12"/><circle cx="{x - 92}" cy="84" r="13"/><circle cx="{x + 94}" cy="82" r="13"/></g><g fill="{tree2}"><circle cx="{x + 5}" cy="90" r="8"/></g>')
    frame, line = ("#FFFEFA", "#D2CCC0") if not night else ("#8E93B4", "#545C86")
    out = [f'<clipPath id="pane"><path d="{glass}"/></clipPath><path d="M{x - 100} 98V-8Q{x - 100} -62 {x} -62T{x + 100} -8V98Z" fill="{frame}" stroke="{line}" stroke-width="1.3"/><g clip-path="url(#pane)">{"".join(view)}</g>',
           f'<path d="M{x} -54V94M{x - 92} 34H{x + 92}" stroke="{line}" stroke-width="4.6"/><path d="M{x} -54V94M{x - 92} 34H{x + 92}" stroke="{frame}" stroke-width="3"/><path d="{glass}" fill="none" stroke="{line}" stroke-width="1.1"/><rect x="{x - 108}" y="93" width="216" height="7" rx="2" fill="{frame}" stroke="{line}"/>']
    return "".join(out)

def curtains(x, look):
    side = drape(-58, *look, "")
    rod = f'<rect x="{x - 132}" y="-61" width="264" height="4.4" rx="2.2" fill="{look[3]}"/><circle cx="{x - 133}" cy="-58.8" r="4.2" fill="{look[3]}"/><circle cx="{x + 133}" cy="-58.8" r="4.2" fill="{look[3]}"/>'
    return f'<g transform="translate({x - 92} 0)">{side}</g><g transform="translate({x + 92} 0) scale(-1 1)">{side}</g>{rod}'

def bookcase(x, night, seed):
    """Seforim, with a silver box between them."""
    q = random.Random(seed)
    wood, line, back = ("#FFFCF4", "#D3CDC0", "#EDE6D7") if not night else ("#1B2036", "#0C0F1D", "#0A0D19")
    covers = ("#8E94A3", "#B9BDC8", "#D8C79F", "#6E7484", "#C9B184", "#A6A09A", "#7B5560") if not night else ("#2C3350", "#3F4662", "#746852", "#222841", "#5E554B", "#383F5A", "#4C3442")
    out = [f'<path d="M{x - 78} 104V-40H{x + 78}V104Z" fill="{back}" stroke="{line}" stroke-width="1.2"/>']
    for r, y in enumerate((-2, 34, 70)):
        a = x - 68
        while a < x + 64:
            gap = (r == 2 and x + 26 < a < x + 60)
            w, h = q.uniform(5.4, 9.6), q.uniform(21, 28)
            if not gap:
                c = q.choice(covers)
                out.append(f'<rect x="{a:.1f}" y="{y - h:.1f}" width="{w:.1f}" height="{h:.1f}" rx=".8" fill="{c}"/><path d="M{a + 1:.1f} {y - h + 4:.1f}h{w - 2:.1f}M{a + 1:.1f} {y - 4}h{w - 2:.1f}" stroke="#FFF1CC" stroke-width="1" opacity=".75"/>')
            a += w + .7
        out.append(f'<rect x="{x - 78}" y="{y}" width="156" height="5" fill="{wood}" stroke="{line}" stroke-width=".7"/>')
    out.append(f'<path d="M{x + 34} 52q0 -4 4 -4h14q4 0 4 4v18h-22z" fill="url(#silver)" stroke="{line}" stroke-width=".7"/><path d="M{x + 40} 53h10" stroke="#5C6478" stroke-width="1.6" stroke-linecap="round"/>')
    out.append(f'<rect x="{x - 84}" y="-47" width="168" height="8" rx="1.6" fill="{wood}" stroke="{line}" stroke-width=".8"/><path d="M{x - 78} -39V104M{x + 78} -39V104" stroke="{wood}" stroke-width="6"/><path d="M{x - 81} -39V104M{x + 81} -39V104M{x - 75} -39V104M{x + 75} -39V104" stroke="{line}" stroke-width=".7"/>')
    return "".join(out)

def art(x, y, w, h, night):
    """A picture of the hills of Yerushalayim in a silver frame."""
    frame, line, a, b, c, d = ("#DADCE2", "#A9ADB9", "#F7EFDD", "#E3D8C2", "#FFFFFF", "#CDBF9F") if not night else ("#2C3148", "#141828", "#181C2F", "#121626", "#424861", "#0C0F1C")
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="1.5" fill="{frame}" stroke="{line}" stroke-width="1.4"/><rect x="{x + 5}" y="{y + 5}" width="{w - 10}" height="{h - 10}" fill="{a}"/><circle cx="{x + w * .7:.1f}" cy="{y + h * .38:.1f}" r="{h * .1:.1f}" fill="{c}"/>'
            f'<path d="M{x + 5} {y + h - 5}V{y + h * .66:.1f}Q{x + w * .3:.1f} {y + h * .42:.1f} {x + w * .55:.1f} {y + h * .64:.1f}T{x + w - 5} {y + h * .56:.1f}V{y + h - 5}Z" fill="{b}"/><path d="M{x + w * .2:.1f} {y + h * .8:.1f}h{w * .1:.1f}v{-h * .16:.1f}a{w * .05:.1f} {w * .05:.1f} 0 0 1 {w * .1:.1f} 0v{h * .06:.1f}h{w * .12:.1f}v{h * .1:.1f}h{w * .14:.1f}V{y + h - 5}H{x + w * .2:.1f}Z" fill="{d}"/>')

def wall(night):
    panel, light, rail = ("#E2D9C6", "#FFFFFF", "#FFFEFA") if not night else ("#1A1F33", "#20253A", "#20253A")
    boxes = "".join(f"M{x} 14h132v76h-132z" for x in range(LEFT + 40, RIGHT, 150))
    return (band(TOP, 215, "url(#wall)") + f'<path d="{boxes}" fill="none" stroke="{panel}" stroke-width="1.6" opacity=".7"/><path d="{boxes}" transform="translate(1.6 1.6)" fill="none" stroke="{light}" stroke-width="1" opacity=".6"/>'
            + band(96, 5, rail) + band(101, 1.4, panel))

def matches(x):
    """The matchbox, open, for lighting. Only by day: at night it is Shabbos, and it is put away."""
    a, b, c, d = "#E4E6EB", "#A3A8B5", "#FFFDF6", "#B98A8A"
    sticks = "".join(f'<path d="M{x + 5 + i * 3.2} 131l11 -1.6" stroke="#E8D3A4" stroke-width="1.5" stroke-linecap="round"/><circle cx="{x + 16.4 + i * 3.2}" cy="129.3" r="1.2" fill="{d}"/>' for i in range(4))
    return f'<ellipse cx="{x + 4}" cy="141" rx="27" ry="3.6" fill="url(#shadow)"/><path d="M{x - 2} 132H{x + 26}V140H{x - 2}Z" fill="{c}" stroke="{b}" stroke-width=".8"/>{sticks}<path d="M{x - 20} 129H{x + 8}V141H{x - 20}Z" fill="{a}" stroke="{b}" stroke-width=".9"/><path d="M{x - 16} 132.6H{x + 4}V137.4H{x - 16}Z" fill="none" stroke="{b}" stroke-width=".8"/>'

def runner(night, lit=False):
    """White linen under the candles, going away from us, with two silver lines on each side."""
    line = "#BFC2CB" if not night else "#C9B48C"
    side = lambda k, a: f"M{MID + k * (150 - a)} {SILL}L{MID + k * (226 - a * 1.35)} {BOTTOM}"
    threads = "".join(f"M{MID + t * 24} {SILL}L{MID + t * 36} {BOTTOM}" for t in range(-5, 6))
    return f'<path d="M{MID - 150} {SILL}H{MID + 150}L{MID + 226} {BOTTOM}H{MID - 226}Z" fill="url(#{"runner-lit" if lit else "runner"})"/><path d="{threads}" stroke="{line}" stroke-width=".7" opacity=".28"/><path d="{side(-1, 9)}{side(1, 9)}{side(-1, 17)}{side(1, 17)}" stroke="{line}" stroke-width="1.7" opacity=".85"/>'

def siddur(x, night):
    """On the table behind the candlesticks, by the window, where someone stands to daven. Open by day, leaning toward us so its pages show. Closed
    at night: davening is over, and the candles have burned low."""
    cover, line, gold = ("#8A4256", "#55222F", "#E8CB94") if not night else ("#7A3346", "#3B1826", "#F0D49C")
    if night:
        return (f'<ellipse cx="{x}" cy="121" rx="38" ry="3.6" fill="url(#shadow)"/><path d="M{x - 28} 113L{x - 30} 121H{x + 30}L{x + 28} 113Z" fill="{line}"/><path d="M{x - 27.6} 113L{x - 28.8} 119.4H{x + 29}L{x + 27.6} 113Z" fill="#FFF1D2"/><path d="M{x - 28} 115.2H{x + 28}M{x - 28.4} 117.3H{x + 28.4}" stroke="#CBB48C" stroke-width=".6"/>'
                f'<path d="M{x - 21} 104.6H{x + 21}Q{x + 22.6} 104.6 {x + 23.2} 106L{x + 29} 113.8H{x - 29}L{x - 23.2} 106Q{x - 22.6} 104.6 {x - 21} 104.6Z" fill="{cover}" stroke="{line}" stroke-width=".8" stroke-linejoin="round"/>'
                f'<path d="M{x - 18.4} 106.4H{x + 18.4}L{x + 22.8} 112H{x - 22.8}Z" fill="none" stroke="{gold}" stroke-width=".9" stroke-linejoin="round"/><path d="M{x - 7} 109.2H{x + 7}" stroke="{gold}" stroke-width="1.6" stroke-linecap="round"/>')
    page = lambda m: f"M{x} 100.4C{x + m * 7} 96.6 {x + m * 20} 96.4 {x + m * 28} 98.6L{x + m * 33} 119C{x + m * 22} 116.6 {x + m * 9} 117 {x} 120.4Z"
    # Hebrew starts on the right, so the short line of a page ends early on its left.
    row = lambda y, a, b: f"M{x + a:.1f} {y - abs(a) * .05:.1f}Q{x + (a + b) / 2:.1f} {y - 2:.1f} {x + b:.1f} {y - abs(b) * .05:.1f}"
    text = "".join(row(y, -24 - k * .8, -4.6 - k * .5) + row(y, 4.6 + k * .5, 24 + k * .8) if k != 3 else row(y, -18, -6.1) + row(y, 14, 26.4) for k, y in ((i, 104.6 + i * 2.7) for i in range(5)))
    return (f'<ellipse cx="{x}" cy="121.6" rx="42" ry="3.6" fill="url(#shadow)"/><path d="M{x - 30.4} 97.4Q{x} 95.6 {x + 30.4} 97.4L{x + 36} 121.4Q{x} 122.8 {x - 36} 121.4Z" fill="{cover}" stroke="{line}" stroke-width=".9" stroke-linejoin="round"/>'
            f'<path d="{page(-1)}{page(1)}" fill="#FFFDF4" stroke="#B9A88C" stroke-width=".8" stroke-linejoin="round"/><path d="{text}" fill="none" stroke="#7D7468" stroke-width="1" stroke-linecap="round" opacity=".8"/>'
            f'<path d="M{x - 3.4} 99.6V120.2L{x} 120.6L{x + 3.4} 120.2V99.6L{x} 100.6Z" fill="#CDBD9F" opacity=".32"/><path d="M{x} 100.4V120.4" stroke="#B9A88C" stroke-width=".8"/><path d="M{x + 1.4} 100V123.4L{x + 2.6} 122.2L{x + 3.8} 123.4V101" fill="{gold}" opacity=".95"/>')

def flowers(x, night, size=.86):
    return f'<g transform="translate({x} 116) scale({size})"><ellipse cy="13" rx="26" ry="4" fill="url(#shadow)"/>{FLOWERS}</g>'

TALL, LOW = 22, (9, 10)  # the candles when they are lit, and late at night
def candle(x, order, night):
    """By day the candle is tall, with a flame that shows only at sunset. At night it has burned low: scene.css starts it tall and lets it go
    down into the candlestick, which is why the wax goes on below the edge of the cup, where it is cut off."""
    tall = LOW[order] if night else TALL
    wick = f'<path d="M0 {-tall - .4}l.25 -2.4" stroke="{"#7A5540" if night else "#746A5D"}" stroke-width=".8" stroke-linecap="round" fill="none"/>'
    wax = f'<path d="M-4.1 {-tall}Q0 {-tall - 1.2} 4.1 {-tall}L3.95 {TALL + 2}H-3.95Z" fill="url(#wax)" stroke="{"#E3C79C" if night else "#B8A98E"}" stroke-width=".38"/><ellipse cy="{-tall}" rx="4.1" ry="1.15" fill="{"#FFF6DC" if night else "#FFFDF4"}"/>'
    if night: wax += f'<path d="M-4.4 {-tall + .3}Q-5.4 {-tall + 3} -4.9 {-tall + 5.4}Q-4.3 {-tall + 6.6} -3.8 {-tall + 5}L-3.4 {-tall + .6}ZM2.2 {-tall + .8}Q2.2 {-tall + 3.4} 3 {-tall + 3.8}Q3.9 {-tall + 3.6} 4.2 {-tall + .4}Z" fill="#FFF3D4" stroke="#D9B98A" stroke-width=".3"/>'
    halo = f'<g class="shabbos-halo" style="animation-delay:-{order * .7:.1f}s"><ellipse cy="{-tall - 6}" rx="26" ry="31" fill="url(#halo)"/></g>'
    flame = f'<g class="shabbos-flame" style="animation-delay:-{order * .7:.1f}s"><path transform="translate(0 {-tall})" d="M0 -16.5C-1.4 -11 -4.9 -7.2 -3.6 -3Q0 .6 3.5 -3C5 -7 1.6 -11.4 0 -16.5Z" fill="url(#flame)"/><path transform="translate(0 {-tall})" d="M0 -9.4Q-2 -5 0 -2.4Q1.9 -5 0 -9.4Z" fill="#FFFFF4"/></g>'
    light = halo + flame if night else "".join(f'<g class="lichter-ignite" style="--lichter-candle:{order};opacity:0">{part}</g>' for part in (halo, flame))
    burn = lambda part: f'<g class="lichter-burn" style="--lichter-burned:{tall - TALL}px">{part}</g>' if night else part
    return f'<g transform="translate({x} {BASE - 100 * SIZE:.1f}) scale({SIZE})"><ellipse cy="100" rx="24" ry="3.4" fill="url(#shadow)"/>{STAND}<g clip-path="url(#cup)">{burn(wax)}</g>{burn(wick + light)}</g>'

def cloth(night):
    a, b, c, thread = ("#FFFFFF", "#FCF8EE", "#E8E0D0", "#BFC1C9") if not night else ("#3B415C", "#1B2036", "#090B16", "#7D8196")
    scallop = "".join(f"M{x} 137q9 -9 18 0q9 9 18 0" for x in range(LEFT, RIGHT, 36))
    dots = "".join(f"M{x + 9} 141h.01M{x + 27} 133h.01" for x in range(LEFT, RIGHT, 36))
    return (lin("cloth", (0, a), (.3, b), (1, c)), band(SILL, BOTTOM - SILL, "url(#cloth)") + f'<path d="M{LEFT} {SILL}H{RIGHT}" stroke="#FFFFFF" stroke-width="2" opacity="{.95 if not night else .22}"/>'
            + f'<path d="{scallop}" fill="none" stroke="{thread}" stroke-width="1.6" opacity=".75"/><path d="{dots}" stroke="{thread}" stroke-width="3.4" stroke-linecap="round" opacity=".6"/>')

def tray(night):
    light, mid, dark = ("#FFFFFF", "#D9DBE1", "#9A9EAB") if not night else ("#FFF3D8", "#AEAAB8", "#4C5278")
    return (lin("tray", (0, dark), (.2, light), (.45, mid), (.62, light), (1, dark), flat=True),
            f'<ellipse cx="{MID}" cy="137" rx="120" ry="10" fill="url(#shadow)"/><ellipse cx="{MID}" cy="134" rx="106" ry="8.6" fill="url(#tray)" stroke="{dark}" stroke-width=".8"/><ellipse cx="{MID}" cy="133.4" rx="92" ry="6.2" fill="none" stroke="{dark}" stroke-width=".7" opacity=".6"/>')

def silver(night):
    if not night: return lin("silver", (0, "#5F6374"), (.08, "#ECECEF"), (.2, "#FFFFFF"), (.34, "#8A8FA0"), (.48, "#FFFFFF"), (.58, "#B6BAC6"), (.7, "#656A7C"), (.82, "#F6F5F4"), (1, "#6D7182"), flat=True) + lin("rim", (0, "#9EA1AC"), (.28, "#FFFFFF"), (.6, "#C9CBD2"), (.8, "#F8F7F5"), (1, "#6C7082"), flat=True) + lin("foot", (0, "#565A6C"), (.45, "#EAEAEC"), (.7, "#7E8294"), (1, "#E3E3E6")) + lin("wax", (0, "#EADFC8"), (.25, "#FBF4E4"), (.52, "#FFFFFA"), (.8, "#F5EBD8"), (1, "#D9CDB4"), flat=True)
    return lin("silver", (0, "#3A4270"), (.08, "#B9B6C6"), (.2, "#FFF4D6"), (.34, "#666C94"), (.48, "#FFFAEB"), (.58, "#BDB6BC"), (.7, "#434B78"), (.82, "#FFEFC8"), (1, "#4A5280"), flat=True) + lin("rim", (0, "#626A94"), (.28, "#FFF7E0"), (.6, "#B4AFBC"), (.8, "#FFF1CE"), (1, "#454D7A"), flat=True) + lin("foot", (0, "#2E3664"), (.45, "#D6CCBE"), (.7, "#555D88"), (1, "#F3E4C4")) + lin("wax", (0, "#E9C98F"), (.25, "#FFEFCB"), (.52, "#FFFDF0"), (.8, "#FBE3B4"), (1, "#D9B06F"), flat=True)

def picture(night):
    dim = "#7A7468" if not night else "#04071A"
    defs = [silver(night), rad("shadow", (0, dim, .34 if not night else .5), (1, dim, 0)), lin("vase", (0, "#DEDCDA"), (.26, "#FFFFFF"), (.68, "#E8E5E0"), (1, "#C2C1C4"), flat=True) if not night else lin("vase", (0, "#C8AE82"), (.26, "#FFF1D0"), (.62, "#98897C"), (1, "#3F3D4A"), flat=True),
            lin("petal", (0, "#FFFFFF"), (.54, "#FFF6E2" if not night else "#FFEFD2"), (1, "#E2DCD2" if not night else "#A8947E"))]
    # The flames are in both pictures, because the candles are lit before sunset. The clip is the edge of the cup that the candle stands in.
    defs += [rad("halo", (0, "#FFFFF2", 1), (.2, "#FFF0BE", .8), (.5, "#FFD98C", .3), (1, "#FFCB78", 0)), lin("flame", (0, "#FFF7D2"), (.45, "#FFFBE6"), (.74, "#FFDE84"), (1, "#F79A48")), '<clipPath id="cup"><path d="M-30 -90H30V.8H3.95Q0 2.3 -3.95 .8H-30Z"/></clipPath>']
    if not night: defs += [lin("dusk", (0, "#8798C4"), (.4, "#D9B9B4"), (.68, "#FFCB8E"), (1, "#FFB070")), lin("wall", (0, "#F1E8D5"), (.5, "#FAF4E6"), (1, "#FFFCF3")), lin("sky", (0, "#A3C0DA"), (.5, "#C6D9E6"), (1, "#F6EBD2")), rad("sunlight", (0, "#FFF0C4", .95), (.45, "#FFF3D6", .4), (1, "#FFF6E2", 0))]
    else: defs += [lin("wall", (0, "#06080F"), (.55, "#0B0E1A"), (1, "#111526")), lin("sky", (0, "#050816"), (.6, "#0C1230"), (1, "#1D2750")), rad("moonlight", (0, "#E8E4FF", .5), (1, "#C9C2F5", 0)),
                 rad("room", (0, "#FFF3D2", .98), (.12, "#FFE6B8", .74), (.3, "#F3D3A0", .4), (.55, "#C4AE90", .16), (.78, "#88847F", .06), (1, "#5A5A68", 0)),
                 rad("pool", (0, "#FFF8E4", 1), (.45, "#FFEFD2", .7), (1, "#FFEBCB", 0))]
    defs.append(lin("runner", (0, "#FFFFFF"), (1, "#F6F0E2")) if not night else lin("runner", (0, "#5E617A"), (.4, "#42465F"), (1, "#23273C")) + rad("runner-lit", (0, "#FFFBEE", 1), (.5, "#FBEED6", 1), (1, "#A9A296", 1)))
    # White curtains stay white in candlelight: cream next to the flame, and dark again further away. A pink or yellow shade looks like colored cloth.
    if night: defs += [near("cloth-lit", (0, "#FFFCF2"), (.3, "#FBF1DC"), (.62, "#B5B1AC"), (1, "#3C4152")), near("fold-lit", (0, "#EFE4CC"), (.3, "#D8CEBA"), (.62, "#83828A"), (1, "#2A2F41"))]
    lit = lambda body, order=.5: f'<g class="lichter-lit" style="--lichter-candle:{order}"><g class="lichter-glow" style="--lichter-base:1">{body}</g></g>'
    # Quiet on both sides: seforim and one picture, and then only the wall.
    # At night the light is on what is inside: the wall, the curtains and the linen. Outside it stays dark, so the window comes after the light.
    # The curtains and the linen are drawn twice, dark and lit, and the lit ones appear with the flames.
    sides = [bookcase(-96, night, 5), bookcase(766, night, 6), art(-370, 2, 116, 68, night), art(944, 2, 116, 68, night)]
    d, table = cloth(night); defs.append(d)
    if not night: room = [wall(night), *sides, window(MID, night), curtains(MID, ("#FFFDF7", "#E6DDCD", "#FFFFFF", "#A9AEBA")), table, runner(night)]
    else: room = [wall(night), *sides, lit(f'<ellipse cx="{MID}" cy="-24" rx="560" ry="230" fill="url(#room)"/>'), window(MID, night), curtains(MID, ("#2A3049", "#1F243A", "#3A405B", "#6A6F85")),
                  lit(curtains(MID, ("url(#cloth-lit)", "url(#fold-lit)", "#FFFAEC", "#8F8F9C"))), table, runner(night), lit(f'<ellipse cx="{MID}" cy="126" rx="430" ry="46" fill="url(#pool)"/>' + runner(night, True))]
    d, plate = tray(night); defs.append(d)
    room += [siddur(MID, night), "" if night else matches(222), flowers(622, night, .8), plate]
    room += [candle(x, i, night) for i, x in enumerate(CANDLES)]
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{LEFT} -64.285714 7800 214.285714" preserveAspectRatio="xMidYMid slice"><defs>{"".join(defs)}</defs>{"".join(room)}</svg>\n'

if __name__ == "__main__":
    for night in (False, True): (OUT / f"{'night' if night else 'day'}.svg").write_text(picture(night))
