"""Furnishes the Shabbos house: the dining room of Kiddush, the living room of Havdalah and the kitchen of Challah.

It is one home, so the three share their furniture, each room in its own colors. Everything stands against the wall, behind the window and the
table, in quiet colors close to the wall: the wine, the candle and the challos are still what you see first. On a wide screen the rooms go on
to both sides. Challah also gets the kind of curtains that a kitchen has: short ones that end on the window sill, inside a frame, under a
valance. Long curtains belong in the rooms with a floor.

This edits the finished drawings in place, in a group of its own, so running it again changes nothing:

    python3 scripts/themes/home.py
"""
from pathlib import Path
import math, random, re

THEMES = Path(__file__).resolve().parents[2] / "public/themes"

# wood and its line and shade, what is inside a cabinet, the covers of the seforim, silver (light, middle, dark), a warm metal, cloth, and light
ROOMS = {
    "kiddush/day": dict(wood="#EFCFDB", line="#C693AB", shade="#E0B4C5", inner="#D9A9BC", books=("#8E3A63", "#B97A97", "#C9A0B4", "#7A5A80", "#D9B98A", "#A65878", "#E3C3CF"), silver=("#FFFFFF", "#D5D8DE", "#959CA8"), metal="#C9A55C", cloth="#C98BA8", cloth2="#A9638A", paper="#FFF9F4", sky="#F6DDE4", hill="#D9AFC0", hill2="#C492A9", sun="#FFF3DC", glass="#FFFFFF", lamp=0),
    "kiddush/night": dict(wood="#4A2A3C", line="#26121E", shade="#3A1F2F", inner="#28141F", books=("#7E3153", "#5E3A52", "#8A6246", "#4B3050", "#95455F", "#6A4A5E", "#A07A56"), silver=("#D9CBC0", "#9A8C90", "#584A56"), metal="#C79A5C", cloth="#6B2F4E", cloth2="#4E2039", paper="#5A3C4A", sky="#3C2233", hill="#2E1827", hill2="#22101C", sun="#8A6A5E", glass="#FFE8D0", lamp=.5),
    "havdalah/day": dict(wood="#D3BFE6", line="#9C80BD", shade="#BFA6D9", inner="#A98FCB", books=("#79549D", "#A98FD0", "#C9A55C", "#5E4A8A", "#B58AB8", "#8F78B8", "#DCCBEF"), silver=("#FFFFFF", "#D6D6E2", "#9A98B0"), metal="#D0A860", cloth="#B49BD8", cloth2="#9478BE", paper="#FFFBF2", sky="#F3E3EE", hill="#CDB6DE", hill2="#B79BCF", sun="#FFE9BC", glass="#FFFFFF", lamp=0),
    "havdalah/night": dict(wood="#36244F", line="#170C28", shade="#291A3F", inner="#170D29", books=("#5E4396", "#7A5AA6", "#8A6A48", "#3E2E70", "#6A4480", "#4C3A80", "#A08050"), silver=("#CFC3E4", "#8A7CA8", "#4C4068"), metal="#C79A5C", cloth="#4B3478", cloth2="#36245C", paper="#4A3866", sky="#2A1C44", hill="#201434", hill2="#170D28", sun="#A08CC0", glass="#EBDCFF", lamp=.5),
    "challah/day": dict(wood="#FFF9EC", line="#CDB68E", shade="#EFDFC0", inner="#E3CDA4", books=("#6A8BD2", "#C9764B", "#E0B45C", "#7FA466", "#A3B9EA", "#B98A5A", "#D9C7A0"), silver=("#FFFFFF", "#D9DCE0", "#9AA3AE"), metal="#C98450", cloth="#FFFFFF", cloth2="#6A8BD2", paper="#FFFFFF", sky="#DBE4F8", hill="#B9CBB0", hill2="#9DB795", sun="#FFE39A", glass="#FFFFFF", lamp=0),
    "challah/night": dict(wood="#33405C", line="#1A2238", shade="#293450", inner="#192238", books=("#4A66A8", "#8A5438", "#957440", "#4E6B50", "#6A82BE", "#6E553C", "#7C7462"), silver=("#C9D3E0", "#8492A6", "#48566C"), metal="#9A6840", cloth="#5E7AB8", cloth2="#AFC4F2", paper="#4A5874", sky="#22304E", hill="#1C2942", hill2="#151F35", sun="#A8B4CC", glass="#D6E2FF", lamp=.5),
}


def f(v): return f"{v:.1f}".rstrip("0").rstrip(".")
def box(x, y, w, h, fill, line="", r=0, sw=.7, more=""): return f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" fill="{fill}"' + (f' rx="{r}"' if r else "") + (f' stroke="{line}" stroke-width="{sw}"' if line else "") + f"{more}/>"
def path(d, fill="none", line="", sw=.7, more=""): return f'<path d="{d}" fill="{fill}"' + (f' stroke="{line}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round"' if line else "") + f"{more}/>"
def oval(x, y, a, b, fill, line="", sw=.6, more=""): return f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="{f(a)}" ry="{f(b)}" fill="{fill}"' + (f' stroke="{line}" stroke-width="{sw}"' if line else "") + f"{more}/>"


# ── silver and dishes ───────────────────────────────────────────────────────
def cup(x, y, k, p): return path(f"M{f(x - 3.4 * k)} {f(y - 10 * k)}H{f(x + 3.4 * k)}Q{f(x + 3.4 * k)} {f(y - 5 * k)} {f(x + .8 * k)} {f(y - 4 * k)}V{f(y - 1.6 * k)}L{f(x + 2.8 * k)} {f(y)}H{f(x - 2.8 * k)}L{f(x - .8 * k)} {f(y - 1.6 * k)}V{f(y - 4 * k)}Q{f(x - 3.4 * k)} {f(y - 5 * k)} {f(x - 3.4 * k)} {f(y - 10 * k)}Z", p["silver"][1], p["silver"][2], .5) + path(f"M{f(x - 2 * k)} {f(y - 9 * k)}V{f(y - 6 * k)}", line=p["silver"][0], sw=.9)
def stick(x, y, k, p): return path(f"M{f(x - 2.4 * k)} {f(y)}Q{f(x - .8 * k)} {f(y - 2 * k)} {f(x - .8 * k)} {f(y - 5 * k)}L{f(x - 1.7 * k)} {f(y - 10 * k)}H{f(x + 1.7 * k)}L{f(x + .8 * k)} {f(y - 5 * k)}Q{f(x + .8 * k)} {f(y - 2 * k)} {f(x + 2.4 * k)} {f(y)}Z", p["silver"][1], p["silver"][2], .5)
def plate(x, y, r, p, rim=None): return oval(x, y, r, r, p["paper"], p["silver"][2], .5) + oval(x, y, r * .72, r * .72, "none", rim or p["cloth2"], .8)
def kettle(x, y, k, p): return path(f"M{f(x - 6 * k)} {f(y)}Q{f(x - 8 * k)} {f(y - 9 * k)} {f(x)} {f(y - 9.6 * k)}Q{f(x + 8 * k)} {f(y - 9 * k)} {f(x + 6 * k)} {f(y)}ZM{f(x + 6.4 * k)} {f(y - 3 * k)}L{f(x + 10 * k)} {f(y - 7 * k)}M{f(x - 6.6 * k)} {f(y - 7 * k)}Q{f(x - 11 * k)} {f(y - 6 * k)} {f(x - 6.6 * k)} {f(y - 2 * k)}", p["silver"][1], p["silver"][2], .8)
def vase(x, y, k, p, seed=1):
    q = random.Random(seed)
    stems = "".join(path(f"M{f(x)} {f(y - 8 * k)}Q{f(x + a * .4 * k)} {f(y - 14 * k)} {f(x + a * k)} {f(y - b * k)}", line=p["books"][3], sw=.7) + oval(x + a * k, y - b * k, 2.5 * k, 2.3 * k, p["paper"], p["line"], .4) + oval(x + a * k, y - b * k, .9 * k, .8 * k, p["metal"]) for a, b in ((-7, 17), (-3, 21), (2, 18), (6, 20), (8.6, 15)))
    return stems + path(f"M{f(x - 2 * k)} {f(y - 9 * k)}H{f(x + 2 * k)}Q{f(x + 5.4 * k)} {f(y - 4 * k)} {f(x + 3 * k)} {f(y)}H{f(x - 3 * k)}Q{f(x - 5.4 * k)} {f(y - 4 * k)} {f(x - 2 * k)} {f(y - 9 * k)}Z", p["silver"][1], p["silver"][2], .5)


# ── furniture for the dining room and the living room ───────────────────────
def seforim(x0, x1, y, high, p, q, gap=None):
    out, a = "", x0
    while a < x1 - 3:
        w, h = q.uniform(3.6, 6.2), high * q.uniform(.78, .98)
        if a + w > x1: break
        if not (gap and gap[0] < a + w and a < gap[1]):
            out += box(a, y - h, w, h, q.choice(p["books"])) + path(f"M{f(a + .8)} {f(y - h + 2.6)}h{f(w - 1.6)}M{f(a + .8)} {f(y - 2.6)}h{f(w - 1.6)}", line=p["paper"], sw=.7, more=' opacity=".6"')
        a += w + .5
    return out


def bookcase(x, floor, p, seed, w=96, top=8):
    q = random.Random(seed); step = (floor - top - 8) / 4; out = box(x - w / 2, top, w, floor - top, p["inner"], p["line"], sw=.9)
    for r in range(4):
        y = top + 6 + step * (r + 1)
        gap = ((x + 4, x + 24), (x - 40, x - 22), None, (x + 18, x + 36))[(r + seed) % 4]
        out += seforim(x - w / 2 + 5, x + w / 2 - 5, y, step * .86, p, q, gap)
        if gap: m = sum(gap) / 2; out += (cup(m, y, 1.5, p), vase(m, y, .84, p, seed), kettle(m - 1, y, 1.2, p))[(r + seed) % 3]
        out += box(x - w / 2, y, w, 2.6, p["wood"], p["line"], sw=.5)
    return out + box(x - w / 2 - 1, top, 4.4, floor - top, p["wood"], p["line"], sw=.6) + box(x + w / 2 - 3.4, top, 4.4, floor - top, p["wood"], p["line"], sw=.6) + box(x - w / 2 - 4, top - 4, w + 8, 5.4, p["wood"], p["line"], 1.2, .7)


def breakfront(x, floor, p, seed=0, w=104, top=6):
    """The cabinet with the good dishes: silver behind glass, and doors below."""
    mid = floor - 30; l = x - w / 2
    out = box(l, top, w, floor - top, p["wood"], p["line"], sw=.9)
    out += path(f"M{f(l - 4)} {top + 2}Q{f(x - w * .2)} {top + 1} {f(x)} {top - 7}Q{f(x + w * .2)} {top + 1} {f(x + w / 2 + 4)} {top + 2}V{top + 5}H{f(l - 4)}Z", p["wood"], p["line"], .8)
    for k in range(3):  # three glass doors
        a, d = l + 4 + k * (w - 8) / 3, (w - 8) / 3
        out += box(a + 1, top + 9, d - 2, mid - top - 13, p["inner"], p["line"], sw=.6)
        s1, s2 = top + 9 + (mid - top - 13) * .48, mid - 5
        c = a + d / 2
        things = ((plate(c - 6, s1 - 6.4, 6.2, p) + plate(c + 7, s1 - 6.4, 6.2, p), cup(c - 7, s2, 1.35, p) + cup(c, s2, 1.6, p) + cup(c + 7, s2, 1.35, p)),
                  (stick(c - 7, s1, 1.5, p) + stick(c + 7, s1, 1.5, p) + cup(c, s1, 1.1, p), oval(c, s2 - 8, 11, 8, p["silver"][1], p["silver"][2], .6) + oval(c, s2 - 8, 7.6, 5.2, p["silver"][0], p["silver"][2], .4)),
                  (cup(c - 6, s1, 1.3, p) + kettle(c + 4, s1, .9, p), plate(c - 6, s2 - 6.4, 6.2, p) + plate(c + 7, s2 - 6.4, 6.2, p)))[(k + seed) % 3]
        out += things[0] + box(a + 1, s1, d - 2, 1.6, p["wood"], p["line"], sw=.4) + things[1]
        out += path(f"M{f(a + 4)} {f(mid - 12)}L{f(a + d - 7)} {top + 14}M{f(a + 9)} {f(mid - 8)}L{f(a + d - 4)} {top + 26}", line=p["glass"], sw=1.1, more=' opacity=".28"')
        out += box(a + 1.6, mid + 6, d - 3.2, floor - mid - 10, p["shade"], p["line"], .8, .6) + oval(a + d / 2, mid + 11, 1.2, 1.2, p["metal"])
    return out + box(l - 3, mid - 2, w + 6, 4.4, p["wood"], p["line"], .8, .7)


def picture(x, y, w, h, p, kind):
    """What hangs on the wall: the hills of Yerushalayim, the Kotel, or flowers."""
    a, b, W, H = x - w / 2 + 3.6, y + 3.6, w - 7.2, h - 7.2
    out = box(x - w / 2, y, w, h, p["metal"], p["line"], 1, .7) + box(a - 1.2, b - 1.2, W + 2.4, H + 2.4, p["paper"]) + box(a, b, W, H, p["sky"])
    if kind == "hills":
        out += oval(a + W * .72, b + H * .34, H * .12, H * .12, p["sun"]) + path(f"M{f(a)} {f(b + H)}V{f(b + H * .62)}Q{f(a + W * .28)} {f(b + H * .36)} {f(a + W * .55)} {f(b + H * .6)}T{f(a + W)} {f(b + H * .5)}V{f(b + H)}Z", p["hill"])
        out += path(f"M{f(a + W * .16)} {f(b + H)}v{f(-H * .28)}h{f(W * .1)}v{f(-H * .1)}a{f(W * .055)} {f(W * .055)} 0 0 1 {f(W * .11)} 0v{f(H * .06)}h{f(W * .14)}v{f(-H * .1)}h{f(W * .1)}v{f(H * .16)}h{f(W * .16)}V{f(b + H)}Z", p["hill2"])
    elif kind == "kotel":
        out += box(a, b + H * .24, W, H * .76, p["hill"])
        for r in range(4):
            y0 = b + H * (.24 + r * .19); out += path(f"M{f(a)} {f(y0)}H{f(a + W)}" + "".join(f"M{f(a + W * (c + (.5 if r % 2 else 0)) / 5)} {f(y0)}v{f(H * .19)}" for c in range(1, 5)), line=p["hill2"], sw=.7)
        out += oval(a + W * .3, b + H * .43, 2.6, 1.4, p["books"][3]) + oval(a + W * .74, b + H * .62, 2.2, 1.2, p["books"][3])
    else: out += vase(x, b + H, H / 25, p, 3)
    return out


def sconce(x, y, p):
    """A small lamp on the wall. At night it was left on for Shabbos, low."""
    light = f'<circle cx="{f(x)}" cy="{f(y - 4)}" r="26" fill="url(#home-light)" opacity="{p["lamp"]}"/>' if p["lamp"] else ""
    return light + path(f"M{f(x)} {f(y + 2)}v9M{f(x - 5)} {f(y + 11)}h10", line=p["metal"], sw=1.8) + path(f"M{f(x - 7)} {f(y + 3)}L{f(x - 4)} {f(y - 11)}H{f(x + 4)}L{f(x + 7)} {f(y + 3)}Z", "#FFE2AE" if p["lamp"] else p["paper"], p["line"], .6)


def chair(x, floor, p):
    """The back of a dining chair, pushed in on the far side of the table."""
    top = floor - 34
    return (path(f"M{f(x - 15)} {floor}L{f(x - 16.4)} {top + 4}Q{f(x - 16)} {top - 2} {f(x - 10)} {top}Q{f(x)} {top - 7} {f(x + 10)} {top}Q{f(x + 16)} {top - 2} {f(x + 16.4)} {top + 4}L{f(x + 15)} {floor}Z", p["wood"], p["line"], .8)
            + path(f"M{f(x - 11)} {floor}L{f(x - 12)} {top + 7}Q{f(x)} {top + 1} {f(x + 12)} {top + 7}L{f(x + 11)} {floor}Z", p["cloth"], p["line"], .6) + "".join(oval(x + a, top + b, .9, .9, p["cloth2"]) for a, b in ((-5, 13), (5, 13), (0, 20), (-5, 27), (5, 27))))


def tall_clock(x, floor, p):
    out = box(x - 13, 34, 26, floor - 34, p["wood"], p["line"], sw=.8) + box(x - 8, 44, 16, floor - 62, p["inner"], p["line"], .8, .6) + path(f"M{f(x)} 44V{floor - 34}", line=p["metal"], sw=1) + oval(x, floor - 31, 4, 4, p["metal"], p["line"], .5)
    out += path(f"M{f(x - 17)} 36V14Q{f(x - 15)} 4 {f(x)} 3Q{f(x + 15)} 4 {f(x + 17)} 14V36Z", p["wood"], p["line"], .8) + oval(x, 21, 11, 11, p["paper"], p["metal"], 1.4)
    return out + "".join(path(f"M{f(x + 8.6 * math.sin(k * math.pi / 6))} {f(21 - 8.6 * math.cos(k * math.pi / 6))}h.01", line=p["line"], sw=1.4) for k in range(12)) + path(f"M{f(x)} 21V14.4M{f(x)} 21L{f(x + 4.4)} 23.4", line=p["books"][3], sw=1.2) + box(x - 16, floor - 9, 32, 9, p["shade"], p["line"], sw=.7)


def sofa(x, floor, p, w=132):
    l = x - w / 2; out = path(f"M{f(l + 8)} {floor}V{floor - 34}Q{f(l + 9)} {floor - 46} {f(l + 24)} {floor - 46}H{f(l + w - 24)}Q{f(l + w - 9)} {floor - 46} {f(l + w - 8)} {floor - 34}V{floor}Z", p["cloth"], p["line"], .8)
    out += path(f"M{f(x)} {floor - 45}V{floor}", line=p["line"], sw=.7)
    for a, c, t in ((-40, p["paper"], -9), (-26, p["cloth2"], 8), (38, p["paper"], 9)): out += f'<g transform="rotate({t} {f(x + a)} {floor - 16})">' + box(x + a - 10, floor - 27, 20, 20, c, p["line"], 3, .6) + "</g>"
    return out + path(f"M{f(l)} {floor}V{floor - 22}Q{f(l)} {floor - 31} {f(l + 9)} {floor - 31}T{f(l + 18)} {floor - 22}V{floor}ZM{f(l + w)} {floor}V{floor - 22}Q{f(l + w)} {floor - 31} {f(l + w - 9)} {floor - 31}T{f(l + w - 18)} {floor - 22}V{floor}Z", p["cloth"], p["line"], .8)


def floor_lamp(x, floor, p):
    light = f'<circle cx="{f(x)}" cy="36" r="46" fill="url(#home-light)" opacity="{p["lamp"]}"/>' if p["lamp"] else ""
    return light + path(f"M{f(x)} 44V{floor}", line=p["metal"], sw=2) + path(f"M{f(x - 17)} 46L{f(x - 10)} 20H{f(x + 10)}L{f(x + 17)} 46Z", "#FFE2AE" if p["lamp"] else p["paper"], p["line"], .8)


# ── the kitchen ─────────────────────────────────────────────────────────────
def cupboard(x, p, w=96, glass=True):
    """On the wall over the counter, with the dishes behind glass."""
    l, out = x - w / 2, box(x - w / 2, 4, w, 58, p["wood"], p["line"], sw=.9) + box(x - w / 2 - 3, 1, w + 6, 4.6, p["wood"], p["line"], 1, .7) + box(x - w / 2 - 1.6, 61, w + 3.2, 2.6, p["shade"], p["line"], sw=.5)
    for k in range(2):
        a, d = l + 4 + k * (w - 8) / 2, (w - 8) / 2
        if glass:
            out += box(a + 1, 10, d - 2, 47, p["inner"], p["line"], .8, .6)
            c = a + d / 2
            out += (plate(c - 9, 25, 6.6, p) + plate(c + 1, 25, 6.6, p) + plate(c + 11, 25, 6.6, p) if k == 0 else "".join(path(f"M{f(c + b - 4)} 24H{f(c + b + 4)}V29Q{f(c + b)} 34 {f(c + b - 4)} 29Z", p["paper"], p["cloth2"], .8) + path(f"M{f(c + b + 4)} 25.4q3 .4 0 4", line=p["cloth2"], sw=.8) for b in (-11, 0, 11)))
            out += box(a + 1, 32.4, d - 2, 1.8, p["wood"], p["line"], sw=.4)
            out += (path(f"M{f(c - 13)} 47.6H{f(c + 5)}Q{f(c + 3)} 57 {f(c - 4)} 57T{f(c - 13)} 47.6Z", p["cloth2"], p["line"], .5) + box(c + 8, 45, 8, 12, p["paper"], p["line"], 1.4, .5) if k == 0 else "".join(oval(c - 5, 55.6 - i * 2, 10, 1.6, p["paper"], p["cloth2"], .6) for i in range(5)) + cup(c + 11, 57, 1.2, p))
            out += path(f"M{f(a + 6)} 52L{f(a + d - 9)} 14M{f(a + 13)} 54L{f(a + d - 5)} 24", line=p["glass"], sw=1.1, more=' opacity=".3"')
        else: out += box(a + 1.6, 10, d - 3.2, 47, p["wood"], p["line"], .8, .6) + box(a + 6, 15, d - 12, 37, "none", p["line"], .8, .5)
        out += oval(l + w / 2 + (5 if k else -5), 50, 1.3, 1.3, p["metal"])
    return out


def shelf(x, p, seed, w=88):
    """Open shelves: cookbooks, jars and a plant above, mugs on hooks below."""
    q, l = random.Random(seed), x - w / 2
    out = "".join(path(f"M{f(x + a)} {y + 2.6}v6l{-5 if a > 0 else 5} -6", line=p["metal"], sw=1.2) for y in (28, 56) for a in (-w * .38, w * .38))
    out += seforim(l + 4, l + 40, 28, 17, p, q) + "".join(box(l + 46 + i * 13, 14, 10, 14, p["silver"][1], p["silver"][2], 2, .5) + box(l + 46 + i * 13, 19, 10, 9, c, r=1.4) + box(l + 47.4 + i * 13, 11.6, 7.2, 3, p["metal"], r=.8) for i, c in enumerate((p["books"][2], p["paper"], p["books"][1])))
    out += "".join(plate(l + 11 + i * 15, 47.6, 8, p) for i in range(3)) + vase(l + w - 18, 56, .84, p, seed)
    return out + "".join(box(l, y, w, 3, p["wood"], p["line"], .8, .6) for y in (28, 56)) + path(f"M{f(l + 6)} 64H{f(l + w - 6)}", line=p["metal"], sw=1.3) + "".join(path(f"M{f(l + 14 + i * 20)} 64v3", line=p["metal"], sw=.9) + path(f"M{f(l + 9.6 + i * 20)} 67H{f(l + 18.4 + i * 20)}V73Q{f(l + 14 + i * 20)} 77 {f(l + 9.6 + i * 20)} 73Z", (p["cloth2"], p["paper"])[i % 2], p["line"], .5) for i in range(4))


def fridge(x, p):
    out = box(x - 34, 2, 68, 104, p["silver"][1], p["silver"][2], 3, .9) + path(f"M{f(x - 34)} 38H{f(x + 34)}", line=p["silver"][2], sw=1.2) + path(f"M{f(x - 28)} 14V30M{f(x - 28)} 46V72", line=p["silver"][2], sw=2.4)
    note = lambda a, b, w, h, t: f'<g transform="rotate({t} {f(x + a)} {b})">' + box(x + a, b, w, h, p["paper"], p["line"], sw=.4) + path(f"M{f(x + a + 2)} {b + 4}h{w - 4}M{f(x + a + 2)} {b + 7}h{w - 6}", line=p["line"], sw=.7) + oval(x + a + w / 2, b + .6, 1.4, 1.4, p["books"][1]) + "</g>"
    return out + note(-12, 12, 13, 15, -4) + note(8, 16, 15, 12, 5) + note(-8, 48, 17, 20, 3) + box(x - 34, 3, 68, 5, p["silver"][0], r=2, more=' opacity=".5"')


def urn(x, p):
    """The hot water for Shabbos."""
    out = path(f"M{f(x - 11)} 104L{f(x - 12)} 78Q{f(x - 12)} 72 {f(x)} 71Q{f(x + 12)} 72 {f(x + 12)} 78L{f(x + 11)} 104Z", p["silver"][1], p["silver"][2], .8) + path(f"M{f(x - 8)} 77V100", line=p["silver"][0], sw=2) + path(f"M{f(x - 12)} 78H{f(x + 12)}M{f(x)} 71V67.6M{f(x - 3)} 67.6h6", line=p["silver"][2], sw=1.4)
    return out + box(x - 3, 92, 6, 3.4, p["line"], r=1) + path(f"M{f(x)} 95v3.4", line=p["line"], sw=1.6) + oval(x + 7, 100, 1.2, 1.2, "#F2A24A") + box(x - 13, 103, 26, 3.4, p["silver"][2], r=1)


def soup(x, p):
    return path(f"M{f(x - 17)} 86H{f(x + 17)}V101Q{f(x + 17)} 106 {f(x + 12)} 106H{f(x - 12)}Q{f(x - 17)} 106 {f(x - 17)} 101Z", p["cloth2"] if not p["lamp"] else p["books"][0], p["line"], .7) + path(f"M{f(x - 18)} 86Q{f(x)} 77 {f(x + 18)} 86ZM{f(x - 17)} 91h-5v5h5M{f(x + 17)} 91h5v5h-5", p["books"][4], p["line"], .8) + oval(x, 80, 2.4, 1.8, p["metal"])


def fruit(x, p):
    return "".join(oval(x + a, 95 + b, 5, 5, c, p["line"], .4) for a, b, c in ((-8, 0, p["books"][1]), (0, -4, p["books"][2]), (8, 0, p["books"][3]), (-3, 1, p["books"][2]), (4, 1, p["books"][1]))) + path(f"M{f(x - 17)} 97H{f(x + 17)}Q{f(x + 12)} 106 {f(x)} 106T{f(x - 17)} 97Z", p["paper"], p["line"], .7) + path(f"M{f(x - 15)} 100Q{f(x)} 104 {f(x + 15)} 100", line=p["cloth2"], sw=1)


def kitchen_window(p):
    """A painted frame around the arch, a valance, and two short curtains that end on the sill."""
    arch = "M296 74V49.68A64 39.68 0 0 1 424 49.68V74Z"
    out = f'<path fill-rule="evenodd" d="M285 1H435V74H285Z{arch}" fill="{p["wood"]}"/>' + path("M285 74V1H435V74M289.4 74V5.4H430.6V74", line=p["line"], sw=.8) + path(arch, line=p["line"], sw=.9)
    cloth, stripe, fold = p["cloth"], p["cloth2"], p["shade"] if not p["lamp"] else "#45609E"
    for m in (1, -1):  # gathered at the top, hanging straight, with a hem that rests on the sill
        out += f'<g transform="translate(360 0) scale({m} 1)">' + path("M-68 12H-37C-38.6 28 -42 42 -42.6 56C-43 64 -42 69 -41.4 73.4Q-45 75 -48.4 73.4T-55 73.4T-61.6 73.4T-68 73.4Z", cloth, p["line"], .5)
        out += path("M-62.4 14C-61 36 -63 56 -62 72M-55.4 14C-54 34 -56.4 54 -55.4 72M-48.4 14C-47.6 32 -50.4 54 -49 72M-42 14C-42.6 28 -45.4 46 -45.4 60", line=fold, sw=1.5) + path("M-68 66.6H-42.6M-68 69.6H-42.2", line=stripe, sw=1.1) + "</g>"
    n, l, r = 8, 288, 432; w = (r - l) / n
    valance = f"M{l} 5H{r}V20" + "".join(f"Q{f(r - w * (i + .5))} 29 {f(r - w * (i + 1))} 20" for i in range(n)) + "Z"
    out += path(valance, cloth, p["line"], .6) + path("".join(f"M{f(l + w * (i + .5))} 7V{23}" for i in range(n)), line=stripe, sw=5, more=' opacity=".85"') + path("".join(f"M{f(l + w * i)} 7V19.6" for i in range(1, n)), line=fold, sw=1)
    return out + box(l - 5, 3, r - l + 10, 3.4, p["metal"], r=1.7) + oval(l - 6, 4.7, 3, 3, p["metal"]) + oval(r + 6, 4.7, 3, 3, p["metal"])


# ── the rooms ───────────────────────────────────────────────────────────────
# A phone shows about -70 to 790 of the drawing. The app's name covers -33 to 188 and the buttons cover 563 to 790, but not above them.
def far(near, further):
    """The room gets quieter further from the table, so the eye comes back to it."""
    return f'<g opacity=".86">{near}</g><g opacity=".6">{further}</g>'


def dining(p):
    y = 116
    hang = lambda x, kind: sconce(x - 52, 44, p) + chair(x, y, p) + picture(x, 18, 62, 44, p, kind) + sconce(x + 52, 44, p)
    pair = lambda x, kind: chair(x - 28, y, p) + chair(x + 28, y, p) + picture(x, 16, 84, 46, p, kind)
    near = breakfront(736, y, p) + hang(866, "hills") + bookcase(1010, y, p, 2) + bookcase(62, y, p, 1) + hang(-66, "hills") + tall_clock(-170, y, p)
    further = pair(1160, "kotel") + tall_clock(1290, y, p) + hang(1430, "flowers") + breakfront(1590, y, p, 1) + pair(1770, "hills") + bookcase(1950, y, p, 5) + breakfront(-290, y, p, 1) + pair(-460, "kotel") + bookcase(-640, y, p, 3) + hang(-800, "flowers") + breakfront(-970, y, p, 2) + pair(-1150, "hills")
    return far(near, further)


def living(p):
    y = 104
    pair = lambda x, kind: chair(x - 27, y, p) + chair(x + 27, y, p) + picture(x, 14, 66, 44, p, kind)
    near = floor_lamp(654, y, p) + sofa(748, y, p) + picture(748, 8, 86, 42, p, "kotel") + bookcase(900, y, p, 1) + bookcase(20, y, p, 4) + floor_lamp(-60, y, p) + sofa(-154, y, p) + picture(-154, 8, 86, 42, p, "hills")
    further = tall_clock(1010, y, p) + pair(1110, "flowers") + breakfront(1260, y, p, 1) + picture(1420, 12, 90, 46, p, "hills") + bookcase(1580, y, p, 3) + pair(1740, "kotel") + bookcase(1900, y, p, 6) + breakfront(-310, y, p, 1) + pair(-460, "flowers") + bookcase(-620, y, p, 2) + picture(-780, 12, 90, 46, p, "kotel") + breakfront(-950, y, p, 2) + pair(-1120, "hills")
    return far(near, further)


def kitchen(p):
    near = cupboard(660, p) + shelf(770, p, 2) + soup(776, p) + cupboard(884, p, glass=False) + urn(850, p) + fruit(910, p) + cupboard(104, p) + shelf(-6, p, 3) + urn(-22, p) + cupboard(-124, p, glass=False) + soup(-96, p)
    further = fridge(1000, p) + shelf(1120, p, 4) + vase(1110, 106, 1.5, p, 4) + cupboard(1240, p) + cupboard(1340, p, glass=False) + fruit(1290, p) + picture(1470, 14, 74, 44, p, "hills") + soup(1450, p) + cupboard(1610, p) + shelf(1740, p, 6) + cupboard(1870, p, glass=False)
    further += shelf(-250, p, 5) + fruit(-240, p) + cupboard(-380, p) + picture(-510, 14, 74, 44, p, "flowers") + urn(-500, p) + cupboard(-640, p, glass=False) + cupboard(-740, p) + vase(-690, 106, 1.5, p, 5) + shelf(-870, p, 7) + soup(-880, p) + cupboard(-1000, p) + cupboard(-1130, p, glass=False)
    return far(near, further)


# drawing: (the furniture, what it is drawn just before, and how to undo the turn of the group it is in)
PLACES = {
    "kiddush": (dining, '<path d="M70 103V-3Q70-51 146-51Q222-51 222-3V103Z"', "translate(874.2857 -64.2857) scale(-1.428571 1.428571)"),
    "havdalah": (living, '<g transform="translate(20 16) scale(.72)"', ""),
    "challah": (kitchen, '<path d="M296 74 V49.68 A64 39.68 0 0 1 424 49.68 V74 Z" transform="translate(2.5 2.5)"', ""),
}


def group(svg, name, start):
    """From where a group starts to where it ends."""
    depth = 0
    for tag in re.finditer(r"<g\b[^>]*>|</g>", svg[start:]):
        depth += -1 if tag.group() == "</g>" else 0 if tag.group().endswith("/>") else 1
        if depth == 0: return start + tag.end()
    raise ValueError(name)


def main():
    for name, p in ROOMS.items():
        file = THEMES / f"{name}.svg"; svg = re.sub(r"<!--home-->.*?<!--/home-->", "", file.read_text(), flags=re.S)
        room = name.split("/")[0]; draw, before, turn = PLACES[room]; light = f"{name.replace('/', '')}-home-light"
        glow = f'<defs><radialGradient id="{light}"><stop offset="0" stop-color="#FFE3AE" stop-opacity=".8"/><stop offset=".4" stop-color="#FFCB86" stop-opacity=".28"/><stop offset="1" stop-color="#FFC07A" stop-opacity="0"/></radialGradient></defs>' if p["lamp"] else ""
        body = glow + draw(p).replace("url(#home-light)", f"url(#{light})")
        assert svg.count(before) == 1, (name, svg.count(before))
        svg = svg.replace(before, f'<!--home--><g{f" transform={chr(34)}{turn}{chr(34)}" if turn else ""}>{body}</g><!--/home-->{before}')
        if room == "challah":
            at = svg.find('<g transform="translate(244 12) scale(.796 .60)"')  # the long curtains it used to have
            if at < 0: at = svg.index("<!--window-->")
            end = group(svg, name, at) if svg[at:at + 2] == "<g" else svg.index("<!--/window-->") + len("<!--/window-->")
            svg = svg[:at] + "<!--window-->" + kitchen_window(p) + "<!--/window-->" + svg[end:]
        file.write_text(svg)


if __name__ == "__main__":
    main()
