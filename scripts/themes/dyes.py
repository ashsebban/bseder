"""Draws the headers of the three dyes: public/themes/{techelet,argaman,tolaat-shani}/{day,night}.svg.

The color comes first. In each one, silk of that color runs across the whole width, and the story stands quietly in the middle of it:

- Techelet is like the sea, and the sea is like the sky (Menachos 43b), so here the silk is the sea. At night every string of the tzitzis looks
  the same. By day the blue one shows, and that is when the morning Shema begins (Berachos 1:2).
- Argaman: the carriage of Shlomo HaMelech, with pillars of silver, a back of gold and a seat of argaman (Shir HaShirim 3:9-10).
- Tola'at shani: the cord of crimson thread that Rachav tied in her window in the wall of Yericho (Yehoshua 2:18-21). At night a lamp is lit.

A scene is 1950 wide so it fills any screen, and 82 high, and what it is about stands at 195, the middle. The classes that start with dye- are
what src/themes/dyes.css moves.

    python3 scripts/themes/dyes.py
"""
from pathlib import Path
import math, random

OUT = Path(__file__).parents[2] / "public/themes"
LEFT, WIDE, TALL, MID, TILE = -780, 1950, 82, 195, 325  # the silk repeats every TILE
n = lambda v: f"{v:.2f}".rstrip("0").rstrip(".")
stops = lambda *s: "".join(f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a[0]}"' if a else "") + "/>" for o, c, *a in s)

def curve(pts):
    """A smooth line through the points."""
    d = f"M{n(pts[0][0])} {n(pts[0][1])}"
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
        d += f"C{n(p1[0] + (p2[0] - p0[0]) / 6)} {n(p1[1] + (p2[1] - p0[1]) / 6)} {n(p2[0] - (p3[0] - p1[0]) / 6)} {n(p2[1] - (p3[1] - p1[1]) / 6)} {n(p2[0])} {n(p2[1])}"
    return d
line = lambda d, color, w, more="": f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{w}" stroke-linecap="round"{more}/>'

class Scene:
    def __init__(s, name): s.name, s.defs, s.out, s.count = name, [], [], 0
    def id(s): s.count += 1; return f"{s.name}{s.count}"
    def down(s, *st, x1=0, y1=0, x2=0, y2=1): i = s.id(); s.defs.append(f'<linearGradient id="{i}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{stops(*st)}</linearGradient>'); return f"url(#{i})"
    def across(s, *st): return s.down(*st, x2=1, y2=0)
    def round(s, *st, cx=.5, cy=.5, r=.5): i = s.id(); s.defs.append(f'<radialGradient id="{i}" cx="{cx}" cy="{cy}" r="{r}">{stops(*st)}</radialGradient>'); return f"url(#{i})"
    def clip(s, body): i = s.id(); s.defs.append(f'<clipPath id="{i}">{body}</clipPath>'); return f'clip-path="url(#{i})"'
    def add(s, *a): s.out += a
    def band(s, y, h, fill): s.add(f'<rect x="{LEFT}" y="{n(y)}" width="{WIDE}" height="{n(h)}" fill="{fill}"/>')
    def silk(s, top, bottom, shades, light, dark, threads=14):
        """Silk across the whole width: a wavy cloth with soft folds and fine threads. `top` and `bottom` say how high it is at x."""
        i, xs = s.id(), [TILE * k / 20 for k in range(-1, 22)]
        at = lambda t: [(x, top(x) + (bottom(x) - top(x)) * (t(x) if callable(t) else t)) for x in xs]
        wave = lambda k, ph=0: lambda x: math.sin(2 * math.pi * k * x / TILE + ph)
        between = lambda a, b: f"{curve(at(a))}L{curve(at(b)[::-1])[1:]}Z"
        s.defs.append(f'<linearGradient id="{i}c" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="{TILE}" y2="0">{stops(*shades)}</linearGradient><clipPath id="{i}e"><rect y="-30" width="{TILE + .4}" height="160"/></clipPath>')
        body = [f'<path d="{between(0, 1)}" fill="url(#{i}c)"/>']
        for a, b, color, o, k in ((0, .15, light, .34, 2), (.28, .5, dark, .26, 3), (.5, .63, light, .4, 2), (.78, 1, dark, .3, 3)):
            w1, w2 = wave(k, a * 9), wave(k + 1, b * 5)
            body.append(f'<path d="{between(lambda x: a + .05 * w1(x) * (a > 0), lambda x: min(1, b + .06 * w2(x)))}" fill="{color}" opacity="{o}"/>')
        for t in range(threads):
            w, h = wave(3, t), (t + .5) / threads
            body.append(line(curve(at(lambda x: h + .012 * w(x))), light if t % 3 else dark, .35 if t % 4 else .6, f' opacity="{.5 if t % 3 else .4}"'))
        body += [line(curve(at(0)), light, .9, ' opacity=".85"'), line(curve(at(1)), light, .7, ' opacity=".6"')]
        s.defs.append(f'<g id="{i}"><g clip-path="url(#{i}e)">{"".join(body)}</g></g>')
        s.add("".join(f'<use href="#{i}" x="{LEFT + TILE * k}"/>' for k in range(WIDE // TILE)))
    def stars(s, many, low, seed, color="#FFFFFF"):
        q = random.Random(seed); s.add("".join(f'<circle cx="{n(q.uniform(LEFT, LEFT + WIDE))}" cy="{n(q.uniform(2, low))}" r="{q.choice((.4, .55, .85))}" fill="{color}" opacity="{n(q.uniform(.4, 1))}"/>' for _ in range(many)))
    def save(s, theme, night): (OUT / theme / f"{'night' if night else 'day'}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{WIDE}" height="{TALL}" viewBox="{LEFT} 0 {WIDE} {TALL}" preserveAspectRatio="xMidYMid slice"><defs>{"".join(s.defs)}</defs>{"".join(s.out)}</svg>\n')
swell = lambda y, a, k, ph, b=0, k2=1, p2=0: lambda x: y + a * math.sin(2 * math.pi * k * x / TILE + ph) + b * math.sin(2 * math.pi * k2 * x / TILE + p2)

# ─── Techelet: the first light ────────────────────────────────────────────────────
def techelet(night):
    s = Scene("tn" if night else "td")
    if night: s.band(0, 60, s.down((0, "#031230"), (.6, "#08275F"), (1, "#114394"))); s.stars(150, 38, 4, "#DCEAFF")
    else:
        s.band(0, 60, s.down((0, "#2F78E2"), (.4, "#8FC1F9"), (.7, "#E6F2FF"), (1, "#FFFFFF")))
        s.add(f'<circle cx="232" cy="44" r="64" fill="{s.round((0, "#FFFFFF", 1), (.45, "#FFFFFF", .72), (1, "#FFFFFF", 0))}"/><circle cx="232" cy="45" r="12.5" fill="#FFFFFF"/>')
        for x, y, k in ((-560, 12, 1), (-300, 20, .8), (22, 9, .85), (318, 11, .9), (560, 19, 1.1), (860, 10, .8), (1080, 18, 1)):
            s.add(f'<path transform="translate({x} {y}) scale({k})" d="M-34 5C-24 4 -20 .6 -11 .6C-6 -4.6 4 -5 9 -1.4C15 -3 20 -1.6 22 .6C30 .8 34 3 40 4.4C22 6.4 -14 6.4 -34 5Z" fill="#FFFFFF" opacity=".75"/>')
    # The sea is techelet silk, in two waves.
    blue = ((0, "#3C86EE"), (.3, "#1E5FD8"), (.55, "#5BA0F6"), (.8, "#1B55C9"), (1, "#3C86EE")) if not night else ((0, "#1B56BE"), (.3, "#0E3A94"), (.55, "#2A6BD6"), (.8, "#0B3184"), (1, "#1B56BE"))
    deep = ((0, "#1B57CC"), (.35, "#3A83EC"), (.6, "#123F9F"), (1, "#1B57CC")) if not night else ((0, "#0C3488"), (.35, "#1D58BE"), (.6, "#07235F"), (1, "#0C3488"))
    s.silk(swell(47, 2.2, 2, .4, 1.2, 3), swell(70, 2.6, 2, 1.2), blue, "#CFE5FF" if not night else "#7FB2F5", "#0B2F86" if not night else "#041A4C", 13)
    if not night: s.add("".join(f'<path d="M{232 - w} {y}Q232 {y - 1.2} {232 + w} {y}Q232 {y + 1.2} {232 - w} {y}Z" fill="#FFFFFF" opacity="{o}"/>' for w, y, o in ((17, 50, .9), (11, 53, .75), (15, 56.4, .6), (8, 60, .5), (10, 63, .35))))
    s.silk(swell(65, 3, 2, 2.6, 1.4, 1, 1), swell(92, 2, 1, 0), deep, "#A9CFFF" if not night else "#5B96E8", "#08276F" if not night else "#031440", 11)
    # The corner of a tallis.
    wool, ink = (("#FFFFFF", "#EEF4FC", "#C0D1EA"), "#86A0C8") if not night else (("#C9D6EE", "#97ABD2", "#586E9E"), "#2A4170")
    dye = ("#4F92F2", "#0F4FCB", "#062C7E") if not night else ("#B9C8E6", "#8D9FC8", "#52668F")
    corner = "M58 -6C70 8 96 18 122 27C140 33 156 39 171 41C173 30 170 16 176 -6Z"
    s.add(f'<g transform="translate(-10 0)"><path d="{corner}" fill="#062A6E" opacity=".25" transform="translate(2 3)"/><path d="{corner}" fill="{s.down((0, wool[2]), (.35, wool[0]), (.7, wool[1]), (1, wool[0]), x2=1, y2=.3)}" stroke="{ink}" stroke-width=".7"/><g {s.clip(f"<path d={chr(34)}{corner}{chr(34)}/>")}>'
          + line("M84 -6C100 6 118 14 140 20M120 -6C128 4 138 10 150 14", ink, 4, ' opacity=".18"') + "".join(line(f"M{152 - k} -8C{147 - k} 10 {150 - k} 26 {146 - k} 50", dye[1], w) for k, w in ((0, 4), (6, 1.2), (9, 1.2), (14, 2.6)))
          + "".join(line(f"M{60 + i * 6} -6L{74 + i * 6} 44", ink, .25, ' opacity=".35"') for i in range(18)) + f'<path d="M156.5 40L158 24.5L177 26L176 46Z" fill="{wool[0]}" stroke="{ink}" stroke-width=".5" stroke-dasharray="1.4 .9"/></g><circle cx="165.4" cy="33.4" r="1.7" fill="{ink}"/>')
    # Its tzitzis on the wind: five knots, with 7, 8, 11 and 13 turns between them, and then the strings.
    at = lambda u: (171 + u, 41 + u * .1 + 4.2 * math.sin(u / 19) - u * u * .0012)
    def side(u): (ax, ay), (bx, by) = at(u - .2), at(u + .2); size = math.hypot(bx - ax, by - ay); return (ay - by) / size, (bx - ax) / size
    hole = f"M165.4 33.4Q170 37 {n(at(2)[0])} {n(at(2)[1])}M165.4 33.4Q168 41 {n(at(2)[0])} {n(at(2)[1])}"
    s.add(line(hole, ink, 3.4), line(hole, wool[0], 2.2))
    u, turns, knots = 5.1, [], [3.0]
    for many in (7, 8, 11, 13):
        for i in range(many):
            (x, y), (a, b) = at(u), side(u); c = wool if i in (0, many - 1) else dye
            x1, y1, x2, y2 = x - a * 2.75 - .45, y - b * 2.75, x + a * 2.75 + .45, y + b * 2.75
            turns.append(line(f"M{n(x1)} {n(y1)}L{n(x2)} {n(y2)}", c[2], 1.25) + line(f"M{n(x1 + .1)} {n(y1 + .5)}L{n(x + .2)} {n(y + .3)}", c[0], .8) + line(f"M{n(x)} {n(y)}L{n(x2)} {n(y2 - .7)}", c[1], .85)); u += .98
        u += 1.9; knots.append(u); u += 2.1
    ex, ey = at(u - 1.6); strings = []
    for i, (dy, wave, ph, long) in enumerate(((-15, 2.6, .2, 70), (-9.5, 3, 1.1, 74), (-5, 2.4, 2.2, 70), (-1, 3.2, .6, 77), (3.4, 2.8, 1.7, 72), (8, 2.6, 2.6, 75), (12.6, 3, .9, 70), (17.4, 2.4, 1.9, 72))):
        d = curve([(ex + long * t, ey + dy * t ** .8 + wave * math.sin(ph + t * 6) * t - 6 * t * t) for t in (k / 8 for k in range(9))]); blue_one = i % 2 == 1; c = dye if blue_one else wool  # half of the strings, as Rashi counts them
        strings.append(f'<g class="dye-string" style="--dye:{i}">' + line(d, c[2] if blue_one else ink, 2.6 if blue_one else 2.1) + line(d, c[1] if blue_one else c[0], 1.7 if blue_one else 1.35) + line(d, c[0] if blue_one else c[2], .4, ' stroke-dasharray="1.2 1.4"') + "</g>")
    face = s.round((0, wool[0]), (.7, wool[1]), (1, wool[2]), cx=.4, cy=.35, r=.7)
    s.add("".join(strings), "".join(turns), "".join(f'<ellipse cx="{n(at(k)[0])}" cy="{n(at(k)[1])}" rx="2.3" ry="3.7" fill="{face}" stroke="{ink}" stroke-width=".5"/>' + line(f"M{n(at(k)[0] - 1)} {n(at(k)[1] - 2.6)}Q{n(at(k)[0] + 1.6)} {n(at(k)[1])} {n(at(k)[0] - .6)} {n(at(k)[1] + 2.8)}", dye[1], .9) for k in knots), "</g>")
    s.save("techelet", night)

# ─── Argaman: the royal carriage ──────────────────────────────────────────────────
def argaman(night):
    s = Scene("an" if night else "ad")
    if night: s.band(0, 82, s.down((0, "#1E0925"), (.6, "#41164D"), (1, "#5D2466"))); s.stars(150, 40, 3, "#F9E5FE")
    else: s.band(0, 82, s.down((0, "#E4BEEC"), (.5, "#F4DEF5"), (.8, "#F8ECF6"), (1, "#EED4EB")))
    hill = lambda y, a, k, ph, c: s.add("".join(f'<path d="{curve([(x, swell(y, a, k, ph)(x)) for x in (TILE * i / 16 for i in range(17))])}V82H0Z" transform="translate({LEFT + TILE * t} 0)" fill="{c}"/>' for t in range(WIDE // TILE)))
    purple = ((0, "#A143A2"), (.2, "#C767C1"), (.45, "#89308C"), (.7, "#BA57B5"), (1, "#A143A2")) if not night else ((0, "#72267C"), (.2, "#AA49AE"), (.45, "#5B1D65"), (.7, "#963D9C"), (1, "#72267C"))
    s.silk(swell(20, 7, 1, 2.6, 2, 2), swell(55, 7, 1, 3.1, 2, 2, 1), purple, "#F9CFF6" if not night else "#EDA9ED", "#4E1455" if not night else "#310A36", 18)
    hill(66, 2.6, 2, 0, "#B97BC3" if not night else "#42154F"); s.band(73, 9, s.down((0, "#A15CAC" if not night else "#320E3D"), (1, "#884496" if not night else "#200727")))
    silver = ("#FFFFFF", "#C9D0E0", "#7C86A2") if not night else ("#F2F0FF", "#A9AAC8", "#50507A")
    cloth = ("#E193E1", "#A13FA4", "#601A66") if not night else ("#D17AD5", "#86308C", "#46124D")
    pole, bar, edge = s.across((0, silver[2]), (.3, silver[0]), (.55, silver[1]), (1, silver[2])), s.down((0, silver[0]), (.5, silver[1]), (1, silver[2])), f'stroke="{silver[2]}" stroke-width=".5"'
    if night: s.add(f'<ellipse cx="{MID}" cy="46" rx="120" ry="58" fill="{s.round((0, "#FFD9A0", .34), (.5, "#E4A3CD", .14), (1, "#E4A3CD", 0))}"/>')
    s.add(f'<ellipse cx="{MID}" cy="75.6" rx="78" ry="4" fill="#2B082D" opacity="{.4 if not night else .6}"/>',
          f'<path d="M152 22H238V64H152Z" fill="{s.down((0, cloth[2]), (.6, cloth[1]), (1, cloth[2]))}"/><path d="M152 22H238V64H152Z" fill="{s.round((0, "#FFE2A6", .8), (.5, "#FFB970", .3), (1, "#FFB970", 0), cy=.42, r=.6)}"/>',
          f'<path d="M172 60V42Q172 33 195 32Q218 33 218 42V60Z" fill="{s.down((0, "#FFE7AC"), (1, "#C98F3A"))}" stroke="#93631F" stroke-width=".7"/><path d="M176 60V44Q176 37 195 36.4Q214 37 214 44V60Z" fill="{s.down((0, cloth[0]), (1, cloth[1]))}" stroke="{cloth[2]}" stroke-width=".6"/>',
          "".join(f'<circle cx="{x}" cy="{y}" r=".9" fill="#EBC46C"/>' for y, xs in ((43, (186, 195, 204)), (49, (181.5, 190.5, 199.5, 208.5))) for x in xs),
          f'<path d="M167 55Q195 50.6 223 55V63H167Z" fill="{s.down((0, cloth[0]), (.5, cloth[1]), (1, cloth[2]))}" stroke="{cloth[2]}" stroke-width=".7"/>', line("M169 57.4Q195 53 221 57.4", "#F9D5F8", .9, ' opacity=".7"'))
    for k in (1, -1):  # the curtains, tied back to the pillars with silver
        X = lambda v: MID + k * v
        s.add(f'<path d="M{X(8)} 19H{X(47)}V63Q{X(40)} 65 {X(36)} 62C{X(41)} 54 {X(43)} 50 {X(42)} 46C{X(34)} 42 {X(18)} 34 {X(8)} 19Z" fill="{s.down((0, cloth[0]), (.45, cloth[1]), (1, cloth[2]), x1=0 if k > 0 else 1, x2=1 if k > 0 else 0, y2=.3)}" stroke="{cloth[2]}" stroke-width=".7"/>',
              "".join(line(f"M{X(a)} 20C{X(a + 6)} 32 {n(X(b - 3))} 41 {n(X(b))} 46", c, w, f' opacity="{o}"') for a, b, c, w, o in ((16, 42, cloth[2], 1.6, .5), (20, 42.6, "#F9CFF8", .8, .7), (27, 43.4, cloth[2], 1.8, .5), (31, 44, "#F9CFF8", .8, .7), (38, 45, cloth[2], 1.6, .45))),
              line(f"M{X(38)} 63C{X(43)} 56 {n(X(44.6))} 52 {n(X(43.6))} 48", "#F9CFF8", .7, ' opacity=".6"'), f'<path d="M{n(X(39.6))} 44.6h{n(k * 8.4)}v3.4h{n(-k * 8.4)}Z" fill="{bar}" {edge}/>')
    s.add(f'<rect x="96" y="64.4" width="198" height="3.4" rx="1.7" fill="{bar}" {edge}/>', "".join(f'<circle cx="{x}" cy="66.1" r="2.7" fill="{s.round((0, silver[0]), (1, silver[2]), cx=.35, cy=.3, r=.8)}" {edge}/>' for x in (96, 294)),
          f'<path d="M143 62.4H247V70.6Q247 72.4 245 72.4H145Q143 72.4 143 70.6Z" fill="{s.down((0, cloth[1]), (1, cloth[2]))}" stroke="{cloth[2]}" stroke-width=".8"/><path d="M143 62.4H247V65H143Z" fill="{bar}" {edge}/>',
          "".join(f'<path d="M{x} 66.4l2.4 2.1l-2.4 2.1l-2.4 -2.1Z" fill="{silver[0]}" {edge}/>' for x in range(151, 246, 11)), "".join(f'<path d="M{x} 72.2h6l-1 4h-4Z" fill="{bar}" {edge}/>' for x in (147, 237)),
          "".join(f'<rect x="{n(x - 2.6)}" y="17" width="5.2" height="46" fill="{pole}" {edge}/><path d="M{n(x - 4.4)} 15.6h8.8v3.4h-8.8ZM{n(x - 4.4)} 59.8h8.8v3h-8.8Z" fill="{pole}" {edge}/>' + line(f"M{n(x - 2.6)} 39h5.2", silver[2], .8) for x in (147, 243)),
          f'<path d="M138 17Q150 14.6 160 8.4Q176 -.4 195 -.6Q214 -.4 230 8.4Q240 14.6 252 17Z" fill="{s.down((0, cloth[0]), (.5, cloth[1]), (1, cloth[2]), x1=.2, x2=.8)}" stroke="{cloth[2]}" stroke-width=".8"/>',
          "".join(line(f"M195 -.6Q{n(195 + k * 28)} 5 {n(195 + k * 52)} 17", c, .9, ' opacity=".7"') for k, c in ((-1, "#F9CFF8"), (-.45, "#F9CFF8"), (.45, cloth[2]), (1, cloth[2]))),
          "".join(f'<path d="M{n(138 + i * 9.5)} 16.6h9.5q-.4 6.4 -4.75 6.4t-4.75 -6.4Z" fill="{cloth[1] if i % 2 else cloth[0]}" stroke="{cloth[2]}" stroke-width=".5"/><circle cx="{n(142.75 + i * 9.5)}" cy="24" r="1.05" fill="{silver[0]}" stroke="{silver[2]}" stroke-width=".3"/>' for i in range(12)), f'<rect x="136.6" y="15" width="116.8" height="3" rx="1.5" fill="{bar}" {edge}/>')
    s.save("argaman", night)

# ─── Tola'at Shani: the cord of hope ──────────────────────────────────────────────
def cord(pts, w, red):
    """A twisted cord through the points."""
    d, turns = curve(pts), []
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        many = max(1, int(math.hypot(x2 - x1, y2 - y1) / (w * .55)))
        turns += [(x1 + (x2 - x1) * i / many, y1 + (y2 - y1) * i / many, math.atan2(y2 - y1, x2 - x1)) for i in range(many)]
    twist = "".join(f"M{n(x + math.cos(a + 2.2) * w * .42)} {n(y + math.sin(a + 2.2) * w * .42)}L{n(x + math.cos(a - .94) * w * .42)} {n(y + math.sin(a - .94) * w * .42)}" for x, y, a in turns)
    shine = "".join(f"M{n(x + math.cos(a - 1.57) * w * .2)} {n(y + math.sin(a - 1.57) * w * .2)}h.01" for x, y, a in turns)
    return line(d, red[2], w + 1) + line(d, red[1], w) + line(twist, red[2], n(w * .14), ' opacity=".7"') + line(shine, red[0], n(w * .24), ' opacity=".8"')

def shani(night):
    s, q = Scene("sn" if night else "sd"), random.Random(12)
    wall = ("#FBDFD8", "#F3C6BD", "#DB9C94") if not night else ("#5E1C30", "#4A1324", "#2D0915")
    s.band(0, 82, s.down((0, wall[0]), (1, wall[1]))); y = -3
    for row, h in enumerate((18, 16, 19, 17, 16)):  # quiet stones, a shade of the same red
        x = LEFT - row % 2 * 23
        while x < LEFT + WIDE:
            w = q.uniform(34, 58); s.add(f'<rect x="{n(x + .7)}" y="{n(y + .7)}" width="{n(w - 1.4)}" height="{n(h - 1.4)}" rx="2.6" fill="{wall[q.random() < .5]}"/>', line(f"M{n(x + 2)} {n(y + h - 1)}H{n(x + w - 2)}", wall[2], .8, f' opacity="{n(q.uniform(.3, .7))}"')); x += w
        y += h
    red = ((0, "#C9303F"), (.22, "#E9626A"), (.45, "#AE1F32"), (.72, "#D9444F"), (1, "#C9303F")) if not night else ((0, "#9A1E30"), (.22, "#CF4350"), (.45, "#7A1223"), (.72, "#B32C3D"), (1, "#9A1E30"))
    s.add(f'<g transform="translate(0 3)" opacity=".18"><path d="{curve([(LEFT + TILE * i / 8, swell(63, 6, 1, 1.4)(TILE * i / 8)) for i in range(49)])}" fill="none" stroke="#3A0610" stroke-width="6"/></g>')
    s.silk(swell(19, 6, 1, 1, 2, 2), swell(61, 6, 1, 1.5, 2, 2, 1), red, "#FFD0CB" if not night else "#FF9E9A", "#640B1A" if not night else "#40050F", 20)
    stone = ("#FFFAF6", "#F4DCD2", "#C48B80") if not night else ("#B4606A", "#7E3444", "#3E101F")
    face, arch, polar = s.down((0, stone[0]), (1, stone[1])), f"M{MID - 25} 55V30A25 25 0 0 1 {MID + 25} 30V55Z", lambda r, t: f"{n(MID + r * math.cos(t))} {n(30 - r * math.sin(t))}"
    if night: s.add(f'<ellipse cx="{MID}" cy="36" rx="96" ry="58" fill="{s.round((0, "#FFC27A", .55), (.45, "#F08A5C", .22), (1, "#F08A5C", 0))}"/>')
    s.add(f'<path d="M{MID - 36} 62V30A36 36 0 0 1 {MID + 36} 30V62Z" fill="#3A0610" opacity=".25"/>', "".join(f'<path d="M{polar(25, a)}A25 25 0 0 0 {polar(25, b)}L{polar(33.5, b)}A33.5 33.5 0 0 1 {polar(33.5, a)}Z" fill="{face}" stroke="{stone[2]}" stroke-width=".7"/>' for a, b in ((math.pi * k / 9, math.pi * (k + 1) / 9) for k in range(9))),
          "".join(f'<rect x="{x}" y="{y}" width="8.5" height="13" fill="{face}" stroke="{stone[2]}" stroke-width=".7"/>' for x in (MID + 25, MID - 33.5) for y in (30, 43)),
          f'<path d="{arch}" fill="{s.down((0, "#6E1C2C"), (.6, "#95383F"), (1, "#B95D5A")) if not night else s.round((0, "#FFF0BE"), (.4, "#FFC670"), (1, "#D9653F"), cy=.75, r=.8)}"/><g {s.clip(f"<path d={chr(34)}{arch}{chr(34)}/>")}><path d="M170 0H176V60H170Z" fill="#2A0610" opacity=".28"/></g><path d="{arch}" fill="none" stroke="{stone[2]}"/>')
    clay = ("#F3C9A4", "#C98560", "#8A4A32"); lamp = f'<path d="M176 51Q179 48.4 184 48.6Q188.4 48.8 188 51.6Q187.6 55.2 182.4 55.2Q178 55.2 176 51Z" fill="{s.down((0, clay[0]), (1, clay[1]))}" stroke="{clay[2]}" stroke-width=".6"/><ellipse cx="182.8" cy="49.7" rx="2.1" ry=".7" fill="{clay[2]}"/>'
    if night: s.add(f'<circle cx="176.4" cy="44" r="18" fill="{s.round((0, "#FFF6CF", .95), (.4, "#FFD98A", .5), (1, "#FFD98A", 0))}"/>')
    s.add(lamp + ('<g class="dye-flame"><path d="M176.4 50.6C173.6 48.2 174.6 45 176.6 41.4C178 44.6 179.4 47.4 177.6 50.4Z" fill="#FFB347"/><path d="M176.6 50C175.2 48.4 175.8 46.6 176.7 44.8C177.6 46.8 178 48.2 177.2 49.8Z" fill="#FFF7D6"/></g>' if night else ""),
          f'<path d="M{MID - 38} 55h76v6.4h-76Z" fill="{face}" stroke="{stone[2]}" stroke-width=".8"/>')
    thread, wood = (("#FF9A97", "#D42A40", "#7A0E1F") if not night else ("#FF938E", "#D0304A", "#5E0817")), (("#C99A7C", "#8A5A44") if not night else ("#8A4A4E", "#3E1626"))
    s.add(line("M168 15.4H222", wood[1], 4.4), line("M168 15H222", wood[0], 2.6))
    long, short = [(198, 17), (199, 28), (198, 40), (199, 53), (201, 58), (200.6, 68), (202, 79), (201.6, 92)], [(192.4, 17), (191, 25), (191.8, 32), (190.8, 37)]
    ex, ey = short[-1]
    s.add(line(curve([(x + 2.4, y + 1) for x, y in long[4:]]), "#3A0610", 5.4, ' opacity=".22"'), '<g class="dye-cord">', "".join(line(f"M{ex} {ey}Q{n(ex + dx * .5)} {ey + 4} {n(ex + dx)} {n(ey + down)}", c, 1.2) for dx, down, c in ((-4, 7, thread[2]), (-2.4, 8.4, thread[1]), (-.6, 9, thread[0]), (1.2, 8.8, thread[1]), (2.8, 8, thread[2]), (4, 6.8, thread[1]))),
          cord(short, 4.8, thread), f'<ellipse cx="{ex}" cy="{ey}" rx="3.3" ry="2.1" fill="{thread[1]}" stroke="{thread[2]}" stroke-width=".7"/></g>', cord(long, 5.4, thread),
          f'<path d="M190 11.4Q195.4 8.6 201 11.6L201.6 19.4Q195.2 22.6 189.4 19.2Z" fill="{s.round((0, thread[0]), (.5, thread[1]), (1, thread[2]), cx=.4, cy=.3, r=.8)}" stroke="{thread[2]}" stroke-width=".7" stroke-linejoin="round"/>', line("M190.4 15Q195.4 12.4 201 15.4M190.2 18Q195.4 15.6 201.2 18.4", thread[2], .8, ' opacity=".7"'))
    s.save("tolaat-shani", night)

if __name__ == "__main__":
    for draw in (techelet, argaman, shani):
        for night in (False, True): draw(night)
