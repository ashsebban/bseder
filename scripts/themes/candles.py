"""Draws the Shabbos Candles header into public/themes/shabbos-candles/: day.svg and night.svg.

Two silver candlesticks in front of the sky over Yerushalayim. By day everything is silver and candle white. By night the light of the two
flames spreads through the dark. The candlestick is a finished drawing, kept in pieces/: its shape stays as it is. The classes are what
src/themes/shabbos-candles/scene.css moves: the sun, the moon, the stars, and each candle, which lights in its turn.

    python3 scripts/themes/candles.py
"""
import math, random
from pathlib import Path

HERE = Path(__file__).parent
OUT = HERE.parents[1] / "public/themes/shabbos-candles"
STAND = (HERE / "pieces/candlestick.svg").read_text().strip()
LEFT, RIGHT, TOP, BOTTOM = -3540, 4260, -64.3, 150   # a phone shows about -250 to 970, with 150 to 640 free of buttons
CANDLES, BASE, SIZE = (318, 414), 134, 1.32
SILL = 100

def lin(name, *stops, flat=False): return f'<linearGradient id="{name}" x2="{1 if flat else 0}" y2="{0 if flat else 1}">' + "".join(f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a[0]}"' if a else "") + "/>" for o, c, *a in stops) + "</linearGradient>"
def rad(name, *stops): return f'<radialGradient id="{name}">' + "".join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in stops) + "</radialGradient>"
def band(y, h, fill): return f'<rect x="{LEFT}" y="{y}" width="{RIGHT - LEFT}" height="{h}" fill="{fill}"/>'

def city(base, wall, side, window, seed, tall, lit=0):
    """Rooftops, some flat and some with a dome. Quiet, because the candles are what matters."""
    q, x, out, lights = random.Random(seed), LEFT, [], []
    while x < RIGHT:
        w, h = q.uniform(34, 78), q.uniform(.45, 1) * tall
        out.append(f'<path d="M{x:.0f} {base}V{base - h:.0f}H{x + w:.0f}V{base}Z"/>')
        if q.random() < .34: out.append(f'<path d="M{x + w * .22:.0f} {base - h:.0f}A{w * .28:.1f} {w * .3:.1f} 0 0 1 {x + w * .78:.0f} {base - h:.0f}Z"/>')
        for k in range(int(w / 17)):
            for r in range(int(h / 20)):
                if q.random() < .62: lights.append((x + 8 + k * 16, base - h + 8 + r * 18, q.random() < lit))
        x += w * q.uniform(.86, 1.02)
    d = lambda on: "".join(f"M{a:.0f} {b + 8:.0f}V{b + 3:.0f}A2.6 2.8 0 0 1 {a + 5.2:.1f} {b + 3:.0f}V{b + 8:.0f}Z" for a, b, o in lights if o == on)
    return f'<g fill="{wall}">{"".join(out)}</g><path d="{d(False)}" fill="{side}"/>' + (f'<path d="{d(True)}" fill="{window}"/>' if lit else "")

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
            f'<ellipse cx="366" cy="133" rx="118" ry="10.5" fill="url(#shadow)"/><ellipse cx="366" cy="131" rx="108" ry="8.6" fill="url(#tray)" stroke="{dark}" stroke-width=".8"/><ellipse cx="366" cy="130.4" rx="93" ry="6.2" fill="none" stroke="{dark}" stroke-width=".7" opacity=".6"/>')

def silver(night):
    if not night: return lin("silver", (0, "#7C879C"), (.08, "#E7EBF2"), (.2, "#FFFFFF"), (.34, "#A4AFC2"), (.48, "#FFFFFF"), (.58, "#C4CCDA"), (.7, "#7F8BA1"), (.82, "#F1F4F9"), (1, "#8893A8"), flat=True) + lin("rim", (0, "#9AA5B8"), (.28, "#FFFFFF"), (.6, "#C2CAD8"), (.8, "#F4F6FA"), (1, "#828DA3"), flat=True) + lin("foot", (0, "#66728A"), (.45, "#E3E8F1"), (.7, "#8D98AE"), (1, "#DCE2EC")) + lin("wax", (0, "#EADFC8"), (.25, "#FBF4E4"), (.52, "#FFFFFA"), (.8, "#F5EBD8"), (1, "#D9CDB4"), flat=True)
    return lin("silver", (0, "#5F5596"), (.08, "#CFC6EC"), (.2, "#FFF4D6"), (.34, "#8E83BE"), (.48, "#FFFAEB"), (.58, "#C0B4E0"), (.7, "#675C9E"), (.82, "#FFEFC8"), (1, "#7268A6"), flat=True) + lin("rim", (0, "#8A7EBA"), (.28, "#FFF7E0"), (.6, "#B7ABDA"), (.8, "#FFF1CE"), (1, "#6A5FA0"), flat=True) + lin("foot", (0, "#50468A"), (.45, "#DCD2F0"), (.7, "#8276B4"), (1, "#F3E4C4")) + lin("wax", (0, "#E9C98F"), (.25, "#FFEFCB"), (.52, "#FFFDF0"), (.8, "#FBE3B4"), (1, "#D9B06F"), flat=True)

def picture(night):
    defs, body = [silver(night), rad("shadow", (0, "#6C7690" if not night else "#0E0A2C", .34 if not night else .55), (1, "#6C7690" if not night else "#0E0A2C", 0))], []
    if not night:
        defs += [lin("sky", (0, "#DCE4EE"), (.42, "#EDF1F6"), (.74, "#FBF7EC"), (1, "#FFF6E2")), rad("sunlight", (0, "#FFF3CF", .95), (.4, "#FFF3D6", .45), (1, "#FFF6E2", 0))]
        body += [band(TOP, 215, "url(#sky)"), '<g class="lichter-sun"><circle cx="534" cy="-22" r="92" fill="url(#sunlight)"/><circle cx="534" cy="-22" r="17" fill="#FFE6A8"/></g>',
                 city(SILL, "#DDE4EE", "#CBD4E1", "", 5, 62), city(SILL, "#CCD5E2", "#B7C2D3", "", 11, 40)]
    else:
        defs += [lin("sky", (0, "#0F0B33"), (.4, "#241A5C"), (.72, "#4A3488"), (1, "#7C5AA6")), rad("moonlight", (0, "#E8E4FF", .5), (1, "#C9C2F5", 0)),
                 rad("light", (0, "#FFF4DA", .8), (.16, "#FBE3CF", .56), (.4, "#D9B4E6", .34), (.7, "#A98BEA", .14), (1, "#8E78E0", 0)), rad("halo", (0, "#FFFFF2", 1), (.2, "#FFF0BE", .8), (.5, "#FFD98C", .3), (1, "#FFCB78", 0)),
                 rad("pool", (0, "#FFF4D2", .95), (.4, "#FFDFA0", .55), (1, "#FFD08A", 0)), lin("flame", (0, "#FFF7D2"), (.45, "#FFFBE6"), (.74, "#FFDE84"), (1, "#F79A48")), rad("ray", (0, "#FFF3CC", .5), (.4, "#FFE6AC", .2), (1, "#FFE0A0", 0))]
        q = random.Random(18)
        stars = "".join(f'<circle cx="{LEFT + (i + q.random()) * 7800 / 210:.0f}" cy="{q.uniform(-60, 34):.0f}" r="{q.uniform(.8, 1.9):.1f}" fill="#FFF9E8" opacity="{q.uniform(.4, .95):.2f}"/>' for i in range(210))
        big = "".join(f'<circle class="lichter-star" style="animation-delay:-{i * .9:.1f}s;--lichter-base:.95" cx="{x}" cy="{y}" r="2.6" fill="#FFFBEA" opacity=".95"/>' for i, (x, y) in enumerate(((210, -34), (470, -46), (590, -6), (160, 6), (700, -40), (40, -30), (900, -18))))
        top = BASE - 100 * SIZE - 27 * SIZE
        rays = "".join(f'<path d="M0 0L{r * math.cos(t - .05):.1f} {r * math.sin(t - .05):.1f}L{r * math.cos(t + .05):.1f} {r * math.sin(t + .05):.1f}Z"/>' for k in range(18) for t, r in ((k * 2 * math.pi / 18 + .1, 330 if k % 2 else 240),))
        body += [band(TOP, 215, "url(#sky)"), stars, big, '<g class="lichter-moon"><circle cx="538" cy="-26" r="44" fill="url(#moonlight)"/><path d="M545 -43A18 18 0 1 0 555 -16A15 15 0 0 1 545 -43Z" fill="#F4F1FF"/></g>',
                 city(SILL, "#33257A", "#281C66", "#FFD98C", 5, 62, .3), city(SILL, "#231762", "#1A1050", "#FFE3A0", 11, 40, .42),
                 '<g class="lichter-lit" style="--lichter-candle:.5"><g class="lichter-glow" style="--lichter-base:1"><ellipse cx="366" cy="-30" rx="470" ry="180" fill="url(#light)"/></g></g>',
                 *(f'<g class="lichter-lit" style="--lichter-candle:{i}"><g transform="translate({x} {top:.0f}) scale(1 .62)" fill="url(#rays)" opacity=".34">{rays}</g></g>' for i, x in enumerate(CANDLES))]
        defs.append(f'<radialGradient id="rays" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="330"><stop offset="0" stop-color="#FFF6D8" stop-opacity=".55"/><stop offset=".45" stop-color="#FFE9B4" stop-opacity=".2"/><stop offset="1" stop-color="#FFE4A6" stop-opacity="0"/></radialGradient>')
    d, table = cloth(night); defs.append(d); body.append(table)
    if night: body.append('<g class="lichter-lit" style="--lichter-candle:.5"><g class="lichter-glow" style="--lichter-base:1"><ellipse cx="366" cy="122" rx="330" ry="36" fill="url(#pool)"/></g></g>')
    d, plate = tray(night); defs.append(d); body.append(plate)
    body += [candle(x, 25, i, night) for i, x in enumerate(CANDLES)]
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{LEFT} -64.285714 7800 214.285714" preserveAspectRatio="xMidYMid slice"><defs>{"".join(defs)}</defs>{"".join(body)}</svg>\n'

if __name__ == "__main__":
    for night in (False, True): (OUT / f"{'night' if night else 'day'}.svg").write_text(picture(night))
