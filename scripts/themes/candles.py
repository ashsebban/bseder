"""Draws the Shabbos Candles header into public/themes/shabbos-candles/: day.svg and night.svg.

A home on Friday: a window with white curtains, a bookcase of seforim, flowers, and the candles on a white cloth. By day it is silver and
candle white. At night the candles light up the whole room, and there are candles in the neighbors' windows too. It is a room like the ones
in Kiddush, Havdalah and Challah, so it needs to stay as full as they are. The candlestick and the flowers are finished drawings, kept in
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
CANDLES, BASE, SIZE = (222, 316), 134, 1.32
MID = sum(CANDLES) / 2
WINDOW = 492  # right of the candles, where nothing covers it on a phone
SILL = 102

def lin(name, *stops, flat=False): return f'<linearGradient id="{name}" x2="{1 if flat else 0}" y2="{0 if flat else 1}">' + "".join(f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a[0]}"' if a else "") + "/>" for o, c, *a in stops) + "</linearGradient>"
def rad(name, *stops): return f'<radialGradient id="{name}">' + "".join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in stops) + "</radialGradient>"
def band(y, h, fill): return f'<rect x="{LEFT}" y="{y}" width="{RIGHT - LEFT}" height="{h}" fill="{fill}"/>'

def window(x, night, i):
    """An arched window with the street behind it, and its curtains. The sun or the moon is only in the first one."""
    clip, out = f"pane{i}", []
    out.append(f'<clipPath id="{clip}"><path d="M{x - 68} 92V-6Q{x - 68} -46 {x} -46T{x + 68} -6V92Z"/></clipPath>')
    view = [f'<rect x="{x - 70}" y="-50" width="140" height="150" fill="url(#sky)"/>']
    if not night:
        if i == 0: view.append(f'<g class="lichter-sun"><circle cx="{x + 14}" cy="0" r="40" fill="url(#sunlight)"/><circle cx="{x + 14}" cy="0" r="13" fill="#FFE29A"/></g>')
        view.append(f'<g fill="#FFFFFF" opacity=".9"><path d="M{x - 52} 14q7 -8 15 -3q8 -9 18 0q9 -2 11 5h-46z"/><path d="M{x + 22} -18q6 -6 12 -2q7 -7 14 0q7 -1 9 4h-36z"/></g>')
        roof, wall, wall2, pane, tree, tree2 = "#A9B6CC", "#EEF1F6", "#DDE4EE", "#B9C6DA", "#A9C0B4", "#C2D3C6"
    else:
        q = random.Random(30 + i)
        view += [f'<circle cx="{x + q.uniform(-64, 64):.0f}" cy="{q.uniform(-42, 34):.0f}" r="{q.uniform(.7, 1.5):.1f}" fill="#FFF9E8" opacity="{q.uniform(.5, 1):.2f}"/>' for _ in range(24)]
        view += [f'<circle class="lichter-star" style="animation-delay:-{k * 1.1:.1f}s;--lichter-base:.95" cx="{x + a}" cy="{b}" r="1.9" fill="#FFFBEA" opacity=".95"/>' for k, (a, b) in enumerate(((-46, -8), (-20, -32), (44, 24)))]
        if i == 0: view.append(f'<g class="lichter-moon"><circle cx="{x + 16}" cy="-2" r="30" fill="url(#moonlight)"/><path d="M{x + 21} -15A13.4 13.4 0 1 0 {x + 29} 5A11 11 0 0 1 {x + 21} -15Z" fill="#F6F3FF"/></g>')
        roof, wall, wall2, pane, tree, tree2 = "#1C1450", "#3A2D7C", "#30246E", "#FFDFA0", "#24206A", "#2E2A7A"
    for dx, w, h, c in ((-66, 40, 34, wall2), (-22, 46, 46, wall), (28, 42, 36, wall2)):
        top = 96 - h
        view.append(f'<rect x="{x + dx}" y="{top}" width="{w}" height="{h}" fill="{c}"/><path d="M{x + dx - 4} {top}L{x + dx + w / 2} {top - 13}L{x + dx + w + 4} {top}Z" fill="{roof}"/>')
        for k in (0.18, 0.58):
            a = x + dx + w * k
            view.append(f'<path d="M{a:.1f} {top + 20}V{top + 11}a4.6 4.6 0 0 1 9.2 0V{top + 20}Z" fill="{pane}"/>')
            if night: view.append(f'<path d="M{a + 2.8:.1f} {top + 19.4}v-5M{a + 6.4:.1f} {top + 19.4}v-5" stroke="#FFFFFF" stroke-width="1.3"/><path d="M{a + 2.8:.1f} {top + 13.4}v-1.6M{a + 6.4:.1f} {top + 13.4}v-1.6" stroke="#F58A3C" stroke-width="1.5" stroke-linecap="round"/>')
    view.append(f'<g fill="{tree}"><circle cx="{x - 24}" cy="86" r="11"/><circle cx="{x + 25}" cy="88" r="10"/><circle cx="{x - 68}" cy="84" r="13"/><circle cx="{x + 70}" cy="82" r="14"/></g><g fill="{tree2}"><circle cx="{x - 18}" cy="90" r="8"/><circle cx="{x + 31}" cy="91" r="7"/></g>')
    frame, line = ("#FFFFFF", "#C9D2E0") if not night else ("#B79AD6", "#8569B4") if i == 0 else ("#8273C4", "#574899")
    out += [f'<path d="M{x - 75} 96V-6Q{x - 75} -53 {x} -53T{x + 75} -6V96Z" fill="{frame}" stroke="{line}" stroke-width="1.4"/><g clip-path="url(#{clip})">{"".join(view)}</g>',
            f'<path d="M{x} -46V92M{x - 68} 22H{x + 68}" stroke="{line}" stroke-width="5"/><path d="M{x} -46V92M{x - 68} 22H{x + 68}" stroke="{frame}" stroke-width="3.4"/><path d="M{x - 68} 92V-6Q{x - 68} -46 {x} -46T{x + 68} -6V92Z" fill="none" stroke="{line}" stroke-width="1.2"/><rect x="{x - 82}" y="92" width="164" height="7" rx="2" fill="{frame}" stroke="{line}"/>']
    look = ("#FBFCFE", "#DCE3EE", "#FFFFFF", "#A9B6CB") if not night else ("#D8B9DE", "#BE9BD0", "#FFF1D6", "#FFE2A4") if i == 0 else ("#A594DC", "#8776C6", "#C9BCF0", "#FFE2A4")
    side = drape(-58, *look, "")
    rod = f'<rect x="{x - 128}" y="-61" width="256" height="4.4" rx="2.2" fill="{look[3]}"/><circle cx="{x - 129}" cy="-58.8" r="4.2" fill="{look[3]}"/><circle cx="{x + 129}" cy="-58.8" r="4.2" fill="{look[3]}"/>'
    return "".join(out) + f'<g transform="translate({x - 86} 0)">{side}</g><g transform="translate({x + 86} 0) scale(-1 1)">{side}</g>{rod}'

def bookcase(x, night, seed):
    """Seforim, with a silver becher and a tzedakah box between them."""
    q = random.Random(seed)
    wood, line, back = ("#F7F9FC", "#C3CDDC", "#DCE3ED") if not night else ("#5C4CA6", "#41338A", "#332775")
    covers = ("#5F7FA8", "#8C4A5E", "#9FB0C9", "#C9A55C", "#6C6A9C", "#7E95B5", "#A77B8C") if not night else ("#7E8FD6", "#A8567E", "#9A8CD8", "#E2B66A", "#5E52B0", "#8A6FC4", "#B97A9E")
    out = [f'<path d="M{x - 78} 104V-40H{x + 78}V104Z" fill="{back}" stroke="{line}" stroke-width="1.2"/>']
    for r, y in enumerate((-2, 34, 70)):
        a = x - 68
        while a < x + 64:
            gap = (r == 0 and x - 6 < a < x + 22) or (r == 2 and x + 26 < a < x + 60)
            w, h = q.uniform(5.4, 9.6), q.uniform(21, 28)
            if not gap:
                c = q.choice(covers)
                out.append(f'<rect x="{a:.1f}" y="{y - h:.1f}" width="{w:.1f}" height="{h:.1f}" rx=".8" fill="{c}"/><path d="M{a + 1:.1f} {y - h + 4:.1f}h{w - 2:.1f}M{a + 1:.1f} {y - 4}h{w - 2:.1f}" stroke="#FFF1CC" stroke-width="1" opacity=".75"/>')
            a += w + .7
        out.append(f'<rect x="{x - 78}" y="{y}" width="156" height="5" fill="{wood}" stroke="{line}" stroke-width=".7"/>')
    out.append(f'<path d="M{x + 4} -20h14l-2.4 10q-1.2 2.6 -3.4 3v2.6h3.4v2.4h-9.4v-2.4h3.4v-2.6q-2.2 -.4 -3.4 -3z" fill="url(#silver)" stroke="{line}" stroke-width=".6"/><path d="M{x + 34} 52q0 -4 4 -4h14q4 0 4 4v18h-22z" fill="url(#silver)" stroke="{line}" stroke-width=".7"/><path d="M{x + 40} 53h10" stroke="#5C6478" stroke-width="1.6" stroke-linecap="round"/>')
    out.append(f'<rect x="{x - 84}" y="-47" width="168" height="8" rx="1.6" fill="{wood}" stroke="{line}" stroke-width=".8"/><path d="M{x - 78} -39V104M{x + 78} -39V104" stroke="{wood}" stroke-width="6"/><path d="M{x - 81} -39V104M{x + 81} -39V104M{x - 75} -39V104M{x + 75} -39V104" stroke="{line}" stroke-width=".7"/>')
    return "".join(out)

def art(x, y, w, h, night):
    """A picture of the hills of Yerushalayim in a silver frame."""
    frame, line, a, b, c, d = ("#FFFFFF", "#AEBACD", "#DCE8F4", "#C9D5E4", "#F6E7C4", "#B4C2D5") if not night else ("#D6CBF2", "#8172BE", "#54439E", "#43348A", "#FFDDA0", "#35287A")
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="1.5" fill="{frame}" stroke="{line}" stroke-width="1.4"/><rect x="{x + 5}" y="{y + 5}" width="{w - 10}" height="{h - 10}" fill="{a}"/><circle cx="{x + w * .7:.1f}" cy="{y + h * .38:.1f}" r="{h * .1:.1f}" fill="{c}"/>'
            f'<path d="M{x + 5} {y + h - 5}V{y + h * .66:.1f}Q{x + w * .3:.1f} {y + h * .42:.1f} {x + w * .55:.1f} {y + h * .64:.1f}T{x + w - 5} {y + h * .56:.1f}V{y + h - 5}Z" fill="{b}"/><path d="M{x + w * .2:.1f} {y + h * .8:.1f}h{w * .1:.1f}v{-h * .16:.1f}a{w * .05:.1f} {w * .05:.1f} 0 0 1 {w * .1:.1f} 0v{h * .06:.1f}h{w * .12:.1f}v{h * .1:.1f}h{w * .14:.1f}V{y + h - 5}H{x + w * .2:.1f}Z" fill="{d}"/>')

def sconce(x, night):
    """A lamp on the wall. It is off: only the candles are lit."""
    a, b = ("#E3E8F0", "#A9B6CB") if not night else ("#8E80CC", "#5F50A8")
    return f'<path d="M{x} 30v14M{x - 9} 44h18" stroke="{b}" stroke-width="2.4" stroke-linecap="round"/><path d="M{x - 11} 30L{x - 6} 6H{x + 6}L{x + 11} 30Z" fill="{a}" stroke="{b}" stroke-width=".9" stroke-linejoin="round"/>'

def wall(night):
    panel, light, rail = ("#D3DBE7", "#FFFFFF", "#FFFFFF") if not night else ("#5546A0", "#6E5EB8", "#6A5AB4")
    boxes = "".join(f"M{x} 14h132v76h-132z" for x in range(LEFT + 40, RIGHT, 150))
    return (band(TOP, 215, "url(#wall)") + f'<path d="{boxes}" fill="none" stroke="{panel}" stroke-width="1.6" opacity=".7"/><path d="{boxes}" transform="translate(1.6 1.6)" fill="none" stroke="{light}" stroke-width="1" opacity=".6"/>'
            + band(96, 5, rail) + band(101, 1.4, panel))

def challos(x, night):
    """Two challos under a cover, waiting for the seudah."""
    cover, line, trim = ("#8FAEDB", "#6483B4", "#FFFFFF") if not night else ("#8A7BD6", "#6657B8", "#FFE4AC")
    crust, dark = ("#E7B268", "#B87A34") if not night else ("#F0BC72", "#A8682E")
    ends = "".join(f'<g transform="translate({x + a} 123) scale({s} 1)"><path d="M0 9C-10 9 -17 4 -16 -2C-14 -8 -6 -9 2 -7V9Z" fill="{crust}" stroke="{dark}" stroke-width=".9"/><path d="M-12 -4Q-7 0 -9 6M-5 -7Q-1 -1 -3 8" fill="none" stroke="{dark}" stroke-width="1"/></g>' for a, s in ((-36, 1), (36, -1)))
    return (f'<ellipse cx="{x}" cy="133" rx="66" ry="6" fill="url(#shadow)"/><rect x="{x - 60}" y="129" width="120" height="5" rx="2.4" fill="url(#tray)"/>{ends}<path d="M{x - 42} 130C{x - 42} 110 {x - 26} 102 {x} 102S{x + 42} 110 {x + 42} 130Q{x + 32} 126 {x + 21} 130T{x} 130T{x - 21} 130T{x - 42} 130Z" fill="{cover}" stroke="{line}" stroke-width="1"/>'
            f'<path d="M{x - 38} 125C{x - 37} 112 {x - 24} 106 {x} 106S{x + 37} 112 {x + 38} 125" fill="none" stroke="{trim}" stroke-width="1.6" stroke-dasharray="3 2.4"/><path d="M{x} 110l2.6 4.4h5l-2.5 4.3l2.5 4.3h-5l-2.6 4.4l-2.6 -4.4h-5l2.5 -4.3l-2.5 -4.3h5z" fill="none" stroke="{trim}" stroke-width="1.3" stroke-linejoin="round"/>')

def becher(x, night):
    """The silver cup for Kiddush, with wine."""
    line, wine = ("#8C99AF", "#7A2442") if not night else ("#6A5CA8", "#A03A5E")
    return (f'<ellipse cx="{x}" cy="139" rx="19" ry="3.4" fill="url(#shadow)"/><path d="M{x - 13} 106H{x + 13}Q{x + 12} 122 {x + 3} 125V131Q{x + 10} 132 {x + 11} 138H{x - 11}Q{x - 10} 132 {x - 3} 131V125Q{x - 12} 122 {x - 13} 106Z" fill="url(#silver)" stroke="{line}" stroke-width=".9" stroke-linejoin="round"/>'
            f'<ellipse cx="{x}" cy="106" rx="13" ry="3.2" fill="{wine}" stroke="{line}" stroke-width="1.2"/><path d="M{x - 11.6} 113Q{x} 116.6 {x + 11.6} 113" fill="none" stroke="{line}" stroke-width=".8"/>')

def siddur(x, night):
    a, b, c = ("#FFFFFF", "#8FA0BA", "#6E83A6") if not night else ("#FFF6E0", "#A98C6A", "#6253B0")
    return f'<ellipse cx="{x}" cy="142" rx="30" ry="4" fill="url(#shadow)"/><path d="M{x - 26} 141L{x - 23} 131Q{x - 11} 128 {x} 131Q{x + 11} 128 {x + 23} 131L{x + 26} 141Q{x + 12} 138 {x} 141.6Q{x - 12} 138 {x - 26} 141Z" fill="{a}" stroke="{c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M{x} 131V141M{x - 18} 133.4q6 -1.4 14 .2M{x - 19} 136q7 -1.4 15 .2M{x + 4} 133.6q8 -1.6 14 -.2M{x + 4} 136.2q8 -1.6 15 -.2" fill="none" stroke="{b}" stroke-width=".9"/>'

def flowers(x, night, size=.86):
    return f'<g transform="translate({x} 116) scale({size})"><ellipse cy="13" rx="26" ry="4" fill="url(#shadow)"/>{FLOWERS}</g>'

def candle(x, tall, order, night):
    wick = f'<path d="M0 {-tall - .4}l.25 -2.4" stroke="{"#7A5540" if night else "#746A5D"}" stroke-width=".8" stroke-linecap="round" fill="none"/>'
    body = f'<path d="M-4.1 {-tall}Q0 {-tall - 1.2} 4.1 {-tall}L3.95 .8Q0 2.3 -3.95 .8Z" fill="url(#wax)" stroke="{"#E3C79C" if night else "#D8CDB9"}" stroke-width=".38"/><ellipse cy="{-tall}" rx="4.1" ry="1.15" fill="{"#FFF6DC" if night else "#FFFDF4"}"/>'
    light = f'''<g class="lichter-ignite" style="--lichter-candle:{order}"><g class="shabbos-halo" style="animation-delay:-{order * .7:.1f}s"><ellipse cy="{-tall - 6}" rx="26" ry="31" fill="url(#halo)"/></g></g><g class="lichter-ignite" style="--lichter-candle:{order}"><g class="shabbos-flame" style="animation-delay:-{order * .7:.1f}s"><path transform="translate(0 {-tall})" d="M0 -16.5C-1.4 -11 -4.9 -7.2 -3.6 -3Q0 .6 3.5 -3C5 -7 1.6 -11.4 0 -16.5Z" fill="url(#flame)"/><path transform="translate(0 {-tall})" d="M0 -9.4Q-2 -5 0 -2.4Q1.9 -5 0 -9.4Z" fill="#FFFFF4"/></g></g>''' if night else ""
    return f'<g transform="translate({x} {BASE - 100 * SIZE:.1f}) scale({SIZE})"><ellipse cy="100" rx="24" ry="3.4" fill="url(#shadow)"/>{STAND}{body}{wick}{light}</g>'

def cloth(night):
    a, b, c, thread = ("#FFFFFF", "#F4F6FA", "#D9DFE9", "#B9C3D4") if not night else ("#CFC4EE", "#8C7CC4", "#4B3B8C", "#E9DDBB")
    scallop = "".join(f"M{x} 137q9 -9 18 0q9 9 18 0" for x in range(LEFT, RIGHT, 36))
    dots = "".join(f"M{x + 9} 141h.01M{x + 27} 133h.01" for x in range(LEFT, RIGHT, 36))
    return (lin("cloth", (0, a), (.3, b), (1, c)), band(SILL, BOTTOM - SILL, "url(#cloth)") + f'<path d="M{LEFT} {SILL}H{RIGHT}" stroke="#FFFFFF" stroke-width="2" opacity="{.95 if not night else .5}"/>'
            + f'<path d="{scallop}" fill="none" stroke="{thread}" stroke-width="1.6" opacity=".75"/><path d="{dots}" stroke="{thread}" stroke-width="3.4" stroke-linecap="round" opacity=".6"/>')

def tray(night):
    light, mid, dark = ("#FFFFFF", "#D5DBE6", "#97A2B6") if not night else ("#FFF6DF", "#B9AEDC", "#6C5EA6")
    return (lin("tray", (0, dark), (.2, light), (.45, mid), (.62, light), (1, dark), flat=True),
            f'<ellipse cx="{MID}" cy="133" rx="118" ry="10.5" fill="url(#shadow)"/><ellipse cx="{MID}" cy="131" rx="108" ry="8.6" fill="url(#tray)" stroke="{dark}" stroke-width=".8"/><ellipse cx="{MID}" cy="130.4" rx="93" ry="6.2" fill="none" stroke="{dark}" stroke-width=".7" opacity=".6"/>')

def silver(night):
    if not night: return lin("silver", (0, "#7C879C"), (.08, "#E7EBF2"), (.2, "#FFFFFF"), (.34, "#A4AFC2"), (.48, "#FFFFFF"), (.58, "#C4CCDA"), (.7, "#7F8BA1"), (.82, "#F1F4F9"), (1, "#8893A8"), flat=True) + lin("rim", (0, "#9AA5B8"), (.28, "#FFFFFF"), (.6, "#C2CAD8"), (.8, "#F4F6FA"), (1, "#828DA3"), flat=True) + lin("foot", (0, "#66728A"), (.45, "#E3E8F1"), (.7, "#8D98AE"), (1, "#DCE2EC")) + lin("wax", (0, "#EADFC8"), (.25, "#FBF4E4"), (.52, "#FFFFFA"), (.8, "#F5EBD8"), (1, "#D9CDB4"), flat=True)
    return lin("silver", (0, "#5F5596"), (.08, "#CFC6EC"), (.2, "#FFF4D6"), (.34, "#8E83BE"), (.48, "#FFFAEB"), (.58, "#C0B4E0"), (.7, "#675C9E"), (.82, "#FFEFC8"), (1, "#7268A6"), flat=True) + lin("rim", (0, "#8A7EBA"), (.28, "#FFF7E0"), (.6, "#B7ABDA"), (.8, "#FFF1CE"), (1, "#6A5FA0"), flat=True) + lin("foot", (0, "#50468A"), (.45, "#DCD2F0"), (.7, "#8276B4"), (1, "#F3E4C4")) + lin("wax", (0, "#E9C98F"), (.25, "#FFEFCB"), (.52, "#FFFDF0"), (.8, "#FBE3B4"), (1, "#D9B06F"), flat=True)

def picture(night):
    dim = "#6C7690" if not night else "#150E40"
    defs = [silver(night), rad("shadow", (0, dim, .34 if not night else .5), (1, dim, 0)), lin("vase", (0, "#D5DCE8"), (.26, "#FFFFFF"), (.68, "#DEE4EE"), (1, "#B4BFD1"), flat=True) if not night else lin("vase", (0, "#C9BEEA"), (.26, "#FFF7E4"), (.68, "#C3B7E6"), (1, "#7E70BC"), flat=True),
            lin("petal", (0, "#FFFFFF"), (.54, "#FFF6E2" if not night else "#FFEFD2"), (1, "#E2DCD2" if not night else "#D3B9D6"))]
    if not night: defs += [lin("wall", (0, "#D8E0EC"), (.45, "#ECEFF5"), (1, "#FFF6E4")), lin("sky", (0, "#B9D3EE"), (.55, "#DDEAF6"), (1, "#FFF6E0")), rad("sunlight", (0, "#FFF3CF", .95), (.45, "#FFF3D6", .4), (1, "#FFF6E2", 0))]
    else: defs += [lin("wall", (0, "#2B1F6A"), (.55, "#3A2C82"), (1, "#483893")), lin("sky", (0, "#0F0B3C"), (.6, "#261C6A"), (1, "#4A3890")), rad("moonlight", (0, "#E8E4FF", .5), (1, "#C9C2F5", 0)),
                 rad("room", (0, "#FFEBC0", .95), (.12, "#FFD2A0", .72), (.32, "#F7A79C", .44), (.62, "#DD8FBE", .24), (1, "#A982E0", 0)), rad("halo", (0, "#FFFFF2", 1), (.2, "#FFF0BE", .8), (.5, "#FFD98C", .3), (1, "#FFCB78", 0)),
                 rad("pool", (0, "#FFF6DC", 1), (.4, "#FFE9BE", .7), (1, "#FFDCA4", 0)), lin("flame", (0, "#FFF7D2"), (.45, "#FFFBE6"), (.74, "#FFDE84"), (1, "#F79A48"))]
    lit = lambda body, order=.5: f'<g class="lichter-lit" style="--lichter-candle:{order}"><g class="lichter-glow" style="--lichter-base:1">{body}</g></g>'
    room = [wall(night)]
    # The same home goes on to both sides on a wide screen: a bookcase, a picture, another window.
    turn = 980
    for k, at in enumerate(range(-3 * turn, 5 * turn, turn)):
        room += [bookcase(at + 760, night, 5 + k), sconce(at + 905, night), art(at + 960, 0, 112, 66, night), sconce(at + 1128, night)]
        if at: room.append(window(at + WINDOW, night, 10 + k))
        if at: room.append(art(at + 200, -6, 124, 72, night))
    if not night: room.append(window(WINDOW, night, 0))
    if not night: room.append(f'<path d="M{WINDOW - 60} 20L{WINDOW - 250} 150H{WINDOW - 110}L{WINDOW + 60} 60Z" fill="#FFF3D0" opacity=".6"/>')
    else: room.append(lit(f'<ellipse cx="{MID}" cy="-20" rx="820" ry="250" fill="url(#room)"/>') + window(WINDOW, night, 0))  # in front of the light: it is dark outside
    d, table = cloth(night); defs.append(d); room.append(table)
    d, plate = tray(night); defs.append(d)
    if night: room.append(lit(f'<ellipse cx="{MID}" cy="124" rx="470" ry="44" fill="url(#pool)"/>'))
    for at in range(-3 * turn, 5 * turn, turn): room += [flowers(at + 640 + 210, night), challos(at + 1010, night)] if at not in (0, -turn) else [flowers(at + 850, night)] if at else [flowers(850, night), challos(1010, night)]
    room += [flowers(420, night, .74), siddur(494, night), becher(566, night), challos(-60, night), plate]
    room += [candle(x, 25, i, night) for i, x in enumerate(CANDLES)]
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{LEFT} -64.285714 7800 214.285714" preserveAspectRatio="xMidYMid slice"><defs>{"".join(defs)}</defs>{"".join(room)}</svg>\n'

if __name__ == "__main__":
    for night in (False, True): (OUT / f"{'night' if night else 'day'}.svg").write_text(picture(night))
