"""Cherry Blossom Lake banner, day and night, from one shared geometry.

python3 scripts/themes/cherry-blossom-lake.py <out dir> [--bridge]
Ship as WebP: render each SVG at 3x (5970 x 204), save at quality 86 into
public/themes/bloom/cherry/, as for Lavender Hills and Rose Garden.
Scene core is 390 x 68 (the phone banner, matching the approved reference);
the viewBox extends both ways so wide screens see more lake and shore.
"""
import math, random, sys, pathlib

OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
BRIDGE = "--bridge" in sys.argv
X0, X1 = -800, 1190
HZ = 40.0  # lake horizon

PAL = {
 "day": dict(
  sky=[(0, "#a7bfe1"), (.22, "#c6cde4"), (.42, "#ecd5df"), (.56, "#f7e3e3"), (.6, "#f8ebe6")],
  glow="#fff6df", glowA=.85, glowR=70, cloud="#ffffff", cloudA=.55,
  ridge="#a9b3c3", ridge2="#c3c9d4", ridgeHi="#d8dbe3", mist="#ece6ea", mistA=.8,
  fujiL="#b0a7c7", fujiR="#efdde3", snow="#fbf4f2", snowShade="#ddd5e8",
  lake=[(0, "#f6ecee"), (.2, "#f8f0ee"), (.55, "#dcd8e6"), (1, "#aebfd7")],
  shine="#fffbe6", shineA=.85, ripple="#ffffff", rippleA=.55, rippleDark="#9fb0cb", rippleDarkA=.35,
  shore="#86929d", shoreTop="#97a5ab", shrub="#8fa0a4", shrubHi="#a9b6b6", farPink="#f1cad5", farPink2="#e7b5c6",
  wall="#7c2d38", wallShade="#5c2230", roof="#3f3850", trim="#c9a35a", window="#5a2a32", spire="#3a3346",
  trunk="#6f5163", canopy="#f0c3d0", canopyShade="#dfa2b8", canopyHi="#fadde5", bush="#eab2c4", bushHi="#f6ccd7",
  branch="#5b3a49", petalEdge="#fde8ee", petalMid="#f6c3d2", petalCore="#d9799a", stamen="#b8476f",
  reflA=.42, star=None, lantern=None, floatA=.9,
  wood="#4a3030", woodHi="#6a4640"),
 "night": dict(
  sky=[(0, "#141f45"), (.25, "#233263"), (.45, "#45558a"), (.56, "#8c8fbf"), (.6, "#a3a6cf")],
  glow="#d6e0fb", glowA=.6, glowR=55, cloud="#8a93c4", cloudA=.35,
  ridge="#5f6192", ridge2="#7476a3", ridgeHi="#8f92ba", mist="#a9b0d2", mistA=.6,
  fujiL="#5f5f91", fujiR="#a3a8d4", snow="#c9cdee", snowShade="#9ea2cf",
  lake=[(0, "#b0c3e5"), (.2, "#9fb3da"), (.55, "#6d84b2"), (1, "#3b5079")],
  shine="#eef4ff", shineA=.9, ripple="#d7e2fb", rippleA=.45, rippleDark="#33476e", rippleDarkA=.45,
  shore="#3e3d62", shoreTop="#4f4e74", shrub="#57577f", shrubHi="#67678e", farPink="#b98bb2", farPink2="#9d749c",
  wall="#4a3445", wallShade="#382737", roof="#26233f", trim="#a68a5e", window="#f6c978", spire="#242038",
  trunk="#40344f", canopy="#c793b8", canopyShade="#a6749f", canopyHi="#dcb1cd", bush="#a47099", bushHi="#bf8db4",
  branch="#3d2c43", petalEdge="#f3d9ea", petalMid="#ddb0cf", petalCore="#a65e8c", stamen="#8a3f6e",
  reflA=.38, star="#fff8e6", lantern="#ffd98a", floatA=.85,
  wood="#2a1f2a", woodHi="#4a3842"),
}

def grad(id_, stops, vertical=True, y1=0, y2=1, units=None):
    u = f' gradientUnits="userSpaceOnUse" x1="0" y1="{y1}" x2="0" y2="{y2}"' if units else ' x1="0" y1="0" x2="0" y2="1"'
    return f'<linearGradient id="{id_}"{u}>' + "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops) + "</linearGradient>"

def blob(cx, cy, r, rnd, n=7):
    """Soft rounded clump: a closed curve through jittered points."""
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n + rnd.uniform(-.2, .2)
        rr = r * rnd.uniform(.82, 1.12)
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a) * .8))
    d = f"M{(pts[0][0]+pts[-1][0])/2:.2f} {(pts[0][1]+pts[-1][1])/2:.2f}"
    for i in range(n):
        p, q = pts[i], pts[(i + 1) % n]
        d += f"Q{p[0]:.2f} {p[1]:.2f} {(p[0]+q[0])/2:.2f} {(p[1]+q[1])/2:.2f}"
    return d + "Z"

def flower_path():
    """Five broad, rounded petals with a shallow notch, radius 1."""
    d = ""
    for i in range(5):
        a = -math.pi / 2 + i * 2 * math.pi / 5
        def P(r, da): return (r * math.cos(a + da), r * math.sin(a + da))
        b1, b2 = P(.12, -.62), P(.12, .62)
        l1, l2 = P(.95, -.58), P(.95, .58)
        t1, t2, n = P(1.02, -.2), P(1.02, .2), P(.86, 0)
        d += (f"M{b1[0]:.3f} {b1[1]:.3f}C{l1[0]:.3f} {l1[1]:.3f} {t1[0]:.3f} {t1[1]:.3f} {n[0]:.3f} {n[1]:.3f}"
              f"C{t2[0]:.3f} {t2[1]:.3f} {l2[0]:.3f} {l2[1]:.3f} {b2[0]:.3f} {b2[1]:.3f}Z")
    return d

def build(mode):
    c = PAL[mode]; R = random.Random(7)   # same seed: identical geometry in both modes
    out, defs = [], []
    defs.append(grad("ck-sky", c["sky"], units=True, y1=0, y2=68))
    defs.append(grad("ck-lake", c["lake"], units=True, y1=HZ, y2=68))
    defs.append(f'<radialGradient id="ck-glow" cx="195" cy="22" r="{c["glowR"]}" gradientUnits="userSpaceOnUse"><stop stop-color="{c["glow"]}" stop-opacity="{c["glowA"]}"/><stop offset=".45" stop-color="{c["glow"]}" stop-opacity="{c["glowA"]*.35}"/><stop offset="1" stop-color="{c["glow"]}" stop-opacity="0"/></radialGradient>')
    defs.append(f'<linearGradient id="ck-fuji" x1="0" x2="1" y1="0" y2="0"><stop offset=".25" stop-color="{c["fujiL"]}"/><stop offset=".62" stop-color="{c["fujiR"]}"/></linearGradient>')
    defs.append(f'<linearGradient id="ck-shine" x1="0" x2="1"><stop stop-color="{c["shine"]}" stop-opacity="0"/><stop offset=".5" stop-color="{c["shine"]}" stop-opacity="{c["shineA"]}"/><stop offset="1" stop-color="{c["shine"]}" stop-opacity="0"/></linearGradient>')
    defs.append(f'<radialGradient id="ck-petal"><stop offset="0" stop-color="{c["petalCore"]}"/><stop offset=".3" stop-color="{c["petalMid"]}"/><stop offset="1" stop-color="{c["petalEdge"]}"/></radialGradient>')
    defs.append(f'<path id="ck-f" d="{flower_path()}"/>')
    defs.append(f'<g id="ck-flower"><use href="#ck-f" fill="url(#ck-petal)"/><path d="M0 0L0 -.55M0 0L.52 -.17M0 0L.32 .45M0 0L-.32 .45M0 0L-.52 -.17" stroke="{c["stamen"]}" stroke-width=".045" stroke-opacity=".55"/><circle r=".1" fill="{c["stamen"]}" opacity=".7"/></g>')
    defs.append(f'<linearGradient id="ck-fade" x1="0" y1="{HZ}" x2="0" y2="68" gradientUnits="userSpaceOnUse"><stop stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity=".25"/></linearGradient>'
                f'<mask id="ck-reflmask" maskUnits="userSpaceOnUse" x="{X0}" y="{HZ}" width="{X1-X0}" height="{68-HZ}"><rect x="{X0}" y="{HZ}" width="{X1-X0}" height="{68-HZ}" fill="url(#ck-fade)"/></mask>')

    # Sky, glow, clouds, stars
    out.append(f'<rect x="{X0}" y="0" width="{X1-X0}" height="{HZ+1}" fill="url(#ck-sky)"/>')
    out.append(f'<rect x="{X0}" y="0" width="{X1-X0}" height="{HZ+1}" fill="url(#ck-glow)"/>')
    for (x, y, w) in ((255, 5.2, 70), (210, 11.2, 34), (320, 7.6, 46), (-120, 8, 60), (520, 6, 80), (620, 11, 40)):
        out.append(f'<path d="M{x} {y}h{w}" stroke="{c["cloud"]}" stroke-opacity="{c["cloudA"]}" stroke-width=".7" stroke-linecap="round"/>')
        out.append(f'<path d="M{x+w*.15:.1f} {y+1.1:.1f}h{w*.6:.1f}" stroke="{c["cloud"]}" stroke-opacity="{c["cloudA"]*.6:.2f}" stroke-width=".45" stroke-linecap="round"/>')
    if c["star"]:
        S = random.Random(11)
        stars = "".join(f'<circle cx="{S.uniform(X0, X1):.1f}" cy="{S.uniform(1, 26):.1f}" r="{S.choice((.25,.3,.35,.45)):.2f}"/>' for _ in range(120))
        out.append(f'<g fill="{c["star"]}" opacity=".85">{stars}</g>')
        for (x, y, s) in ((133, 9.5, 1.3), (168, 3, 1.1), (226, 15, 1.2), (284, 12, 1.0), (243, 3.5, .9)):
            out.append(f'<path d="M{x} {y-s}L{x+.22*s:.2f} {y-.22*s:.2f}L{x+s} {y}L{x+.22*s:.2f} {y+.22*s:.2f}L{x} {y+s}L{x-.22*s:.2f} {y+.22*s:.2f}L{x-s} {y}L{x-.22*s:.2f} {y-.22*s:.2f}Z" fill="{c["star"]}"/>')

    # Distant ridges (right of Fuji, behind the pagoda; left low ridge; far extensions)
    out.append(f'<path d="M{X0} 37L-300 33Q-200 28-120 34T60 33Q90 31 118 35L205 37Q218 29 229 25Q236 27 246 28Q262 25 278 23.5Q300 26 330 31Q380 28 430 32Q520 27 600 32T{X1} 33V{HZ+1}H{X0}Z" fill="{c["ridge"]}"/>')
    out.append(f'<path d="M205 37Q218 29.5 229 25.5Q232 27 236 30Q226 33 214 37Z" fill="{c["ridgeHi"]}" opacity=".7"/>')
    out.append(f'<path d="M210 38.5Q224 33 238 29.4Q250 30.6 262 28Q284 30 300 33Q340 32 380 34V{HZ+1}H210Z" fill="{c["ridge"]}" opacity=".9"/>')
    out.append(f'<path d="M{X0} 36Q-300 30-200 31.4Q-100 29 0 33Q40 30 84 31.4Q100 33 112 38H{X0}Z" fill="{c["ridge"]}" opacity=".9"/>')
    out.append(f'<path d="M{X0} 38.5Q-100 35 100 35.5Q200 34.2 300 35.5Q500 34.6 {X1} 36V{HZ+1}H{X0}Z" fill="{c["ridge2"]}"/>')

    # Fuji: concave slopes, flat crater rim, sunlit east face, ragged snow line
    fuji = "M112 38Q127 24.5 139.5 11.6L142 10L146 9.6L149.5 10.1L152 11.2Q172 25 210 38Z"
    out.append(f'<path d="{fuji}" fill="url(#ck-fuji)"/>')
    snow = ("M139.5 11.6L142 10L146 9.6L149.5 10.1L152 11.2Q157 15 162 19.2L159.5 18.4L158.2 21.6L155.8 18.9L153.6 23.4"
            "L151.6 19.4L149.3 24.6L147.6 19.6L145.6 22.8L144 19.2L141.6 21.8L140.8 18.6L137.4 20.4L136.6 17.4L133.2 19Q137 15.2 139.5 11.6Z")
    out.append(f'<path d="{snow}" fill="{c["snow"]}"/>')
    out.append(f'<path d="M139.5 11.6L142 10L144 9.8L142 14L141.6 21.8L140.8 18.6L137.4 20.4L136.6 17.4L133.2 19Q137 15.2 139.5 11.6Z" fill="{c["snowShade"]}"/>')
    out.append(f'<path d="M146 9.8L145.2 16M150 10.6L151.2 17.4M148 10.2L148.4 18" stroke="{c["snowShade"]}" stroke-width=".35" stroke-linecap="round" opacity=".8"/>')

    # Lake
    out.append(f'<rect x="{X0}" y="{HZ}" width="{X1-X0}" height="{68-HZ}" fill="url(#ck-lake)"/>')
    out.append(f'<rect x="{X0}" y="{HZ-3.2}" width="{X1-X0}" height="4.6" fill="{c["mist"]}" opacity="{c["mistA"]*.55:.2f}"/>')

    # Far left shore: soft out-of-focus blossom clumps behind the branch
    far = random.Random(3)
    far_left = "".join(blob(x, far.uniform(31.5, 34.5), far.uniform(3.2, 6), far) for x in range(-780, 128, 7))
    out.append(f'<path d="{far_left}" fill="{c["farPink2"]}"/>')
    far_left2 = "".join(blob(x + 3, far.uniform(32.5, 35.5), far.uniform(2.6, 4.6), far) for x in range(-780, 124, 8))
    out.append(f'<path d="{far_left2}" fill="{c["farPink"]}"/>')
    left_shore = f"M{X0} 36.5L-200 36Q40 35.4 104 36.6Q121 37.4 133 40.2Q120 41.2 90 41.1L{X0} 41.2Z"
    out.append(f'<path d="{left_shore}" fill="{c["shore"]}"/>')
    out.append(f'<path d="M{X0} 36.5L-200 36Q40 35.4 104 36.6Q121 37.4 133 40.2L131 40.2Q118 37.8 104 37.4Q40 36.3-200 37L{X0} 37.2Z" fill="{c["shoreTop"]}"/>')

    # Right shore, shrubs and blossom trees (repeat east for wide screens)
    right = [f'<path d="M224 41.2Q228 38.8 236 38Q300 36.6 {X1} 36.4V41.6H224Z" fill="{c["shore"]}"/>']
    shr = random.Random(5)
    shrubs = "".join(blob(x, shr.uniform(37.4, 38.6), shr.uniform(1.6, 2.6), shr, 6) for x in range(230, X1, 3))
    right.append(f'<path d="{shrubs}" fill="{c["shrub"]}"/>')
    shrubs_hi = "".join(blob(x + 1, shr.uniform(36.9, 37.8), shr.uniform(.9, 1.5), shr, 6) for x in range(232, X1, 6))
    right.append(f'<path d="{shrubs_hi}" fill="{c["shrubHi"]}" opacity=".8"/>')
    T = random.Random(9)
    trunks, canopy_sh, canopy, canopy_hi = [], [], [], []
    tree_x = [305, 330.5, 355.5, 382] + [x for x in range(408, X1 + 30, 24)]
    for i, tx in enumerate(tree_x):
        h = T.uniform(7, 9.5)
        lean = T.uniform(-1.6, 1.6)
        trunks.append(f"M{tx-2.3:.1f} 37.4Q{tx-.8+lean*.3:.1f} {37.4-h*.5:.1f} {tx-2.4+lean:.1f} {37.4-h:.1f}"
                      f"L{tx-.9+lean:.1f} {37.4-h:.1f}Q{tx+.2+lean*.4:.1f} {37.4-h*.55:.1f} {tx+1.6+lean:.1f} {37.4-h-1:.1f}"
                      f"L{tx+2.6+lean:.1f} {37.4-h-.4:.1f}Q{tx+1.4:.1f} {37.4-h*.4:.1f} {tx+2.3:.1f} 37.4Z")
        top = 37.4 - h - 1
        for k in range(16):
            bx, by = tx + T.uniform(-14, 14), top - T.uniform(0, 17) + abs(T.uniform(-2, 2))
            canopy_sh.append(blob(bx, by + 2.6, T.uniform(5.5, 8.5), T))
            canopy.append(blob(bx, by, T.uniform(5, 8), T))
            canopy_hi.append(blob(bx - 1.2, by - 2.4, T.uniform(2.2, 3.8), T))
    right.append(f'<path d="{"".join(canopy_sh)}" fill="{c["canopyShade"]}"/>')
    right.append(f'<path d="{"".join(canopy)}" fill="{c["canopy"]}"/>')
    right.append(f'<path d="{"".join(canopy_hi)}" fill="{c["canopyHi"]}" opacity=".85"/>')
    right.append(f'<path d="{"".join(trunks)}" fill="{c["trunk"]}"/>')
    dots = "".join(f'<use href="#ck-flower" transform="translate({T.uniform(288, X1):.1f} {T.uniform(3, 32):.1f}) rotate({T.uniform(0,72):.0f}) scale({T.uniform(.75, 1.35):.2f})"/>' for _ in range(900))
    right.append(f'<g opacity=".82">{dots}</g>')

    # Pink bushes left of the pagoda
    B = random.Random(13)
    bush = "".join(blob(B.uniform(229, 274), B.uniform(29.5, 37), B.uniform(3.2, 5.6), B) for _ in range(22))
    bush += "".join(blob(B.uniform(292, 300), B.uniform(32, 37), B.uniform(2.2, 3.4), B) for _ in range(4))
    right.append(f'<path d="{bush}" fill="{c["bush"]}"/>')
    bush_hi = "".join(blob(B.uniform(229, 270), B.uniform(30, 34.5), B.uniform(1.2, 2.2), B) for _ in range(14))
    right.append(f'<path d="{bush_hi}" fill="{c["bushHi"]}"/>')
    bdots = "".join(f'<use href="#ck-flower" transform="translate({B.uniform(228, 274):.1f} {B.uniform(27.5, 37):.1f}) rotate({B.uniform(0,72):.0f}) scale({B.uniform(.7, 1.1):.2f})"/>' for _ in range(110))
    right.append(f'<g opacity=".75">{bdots}</g>')

    # Pagoda: four upturned roofs, red walls, gold trim, sorin spire
    px = 281.0
    pag = [f'<rect x="{px-10.5}" y="33.6" width="21" height="2" fill="{c["roof"]}"/>']
    tiers = [(30.2, 12.6, 3.4), (25.9, 11.2, 3.2), (21.8, 9.8, 3.0), (17.9, 8.6, 2.8)]
    for (ry, hw, wh) in tiers:
        ww = hw * .62
        pag.append(f'<rect x="{px-ww:.2f}" y="{ry:.2f}" width="{2*ww:.2f}" height="{wh+.8:.2f}" fill="{c["wall"]}"/>')
        pag.append(f'<rect x="{px+ww*.35:.2f}" y="{ry:.2f}" width="{ww*.65:.2f}" height="{wh+.8:.2f}" fill="{c["wallShade"]}"/>')
        for wx in (-ww * .55, 0, ww * .55):
            pag.append(f'<rect x="{px+wx-.45:.2f}" y="{ry+.9:.2f}" width=".9" height="{wh-1.2:.2f}" fill="{c["window"]}"/>')
        pag.append(f'<path d="M{px-hw:.2f} {ry-.6:.2f}Q{px-hw*.72:.2f} {ry+.1:.2f} {px-hw*.5:.2f} {ry-1.4:.2f}L{px:.2f} {ry-2.9:.2f}'
                   f'L{px+hw*.5:.2f} {ry-1.4:.2f}Q{px+hw*.72:.2f} {ry+.1:.2f} {px+hw:.2f} {ry-.6:.2f}L{px+hw*.86:.2f} {ry+.5:.2f}H{px-hw*.86:.2f}Z" fill="{c["roof"]}"/>')
        pag.append(f'<path d="M{px-hw*.86:.2f} {ry+.5:.2f}H{px+hw*.86:.2f}" stroke="{c["trim"]}" stroke-width=".3"/>')
    pag.append(f'<path d="M{px} 15.4V4.2" stroke="{c["spire"]}" stroke-width=".55"/>')
    pag.append("".join(f'<path d="M{px-.75} {y}h1.5" stroke="{c["spire"]}" stroke-width=".35"/>' for y in (7, 8.3, 9.6, 10.9, 12.2)))
    pag.append(f'<circle cx="{px}" cy="4" r=".45" fill="{c["trim"]}"/>')
    right += pag
    if BRIDGE:
        # Dark wooden taiko bridge to a small islet with a stone lantern, left of the pagoda shore.
        right.insert(0, f'<path d="M206 41.3Q209 39.2 214 39.1Q218 39.3 220 41.3Z" fill="{c["shore"]}"/>'
                        f'<path d="{blob(212, 38.6, 2.4, random.Random(21), 6)}" fill="{c["shrub"]}"/>')
        right.append(f'<path d="M215.5 40.6Q221.5 35.4 227.5 40.2" fill="none" stroke="{c["wood"]}" stroke-width="1.05" stroke-linecap="round"/>'
                     f'<path d="M215.9 39.2Q221.5 34 227.1 38.8" fill="none" stroke="{c["wood"]}" stroke-width=".35"/>'
                     + "".join(f'<path d="M{x:.1f} {y1:.2f}V{y2:.2f}" stroke="{c["wood"]}" stroke-width=".3"/>' for x, y1, y2 in ((217.4, 39.7, 38.3), (219.6, 38.4, 36.8), (221.5, 37.9, 36.3), (223.4, 38.3, 36.7), (225.6, 39.4, 38))) +
                     f'<path d="M215.5 40.6Q221.5 35.4 227.5 40.2" fill="none" stroke="{c["woodHi"]}" stroke-width=".22" transform="translate(0 -.32)"/>')
    right_g = "<g id='ck-right'>" + "".join(right) + "</g>"
    out.append(right_g)

    # Reflections: mirror the shores about the waterline, fade with depth, break with ripples
    refl = (f'<g mask="url(#ck-reflmask)" opacity="{c["reflA"]}">'
            f'<use href="#ck-right" transform="matrix(1 0 0 -.92 0 {2*41.4*.96:.2f})"/>'
            f'<path d="{far_left}" fill="{c["farPink2"]}" transform="matrix(1 0 0 -.8 0 {41*1.8:.1f})"/>'
            f'<path d="M80 41.3Q110 44 133 40.6Q120 46 80 46Z" fill="{c["shore"]}"/>'
            f'<path d="{"".join(blob(x, random.Random(x).uniform(45, 52), random.Random(x+1).uniform(4, 7), random.Random(x+2)) for x in range(-200, 120, 9))}" fill="{c["canopyShade"]}" opacity=".8"/></g>')
    out.append(refl)
    # Sun / moon path on the water and ripple lines
    out.append(f'<path d="M180 {HZ}H210L226 68H164Z" fill="url(#ck-shine)" opacity=".55"/>')
    W = random.Random(17)
    shine = "".join(f'<path d="M{195 - w/2 + W.uniform(-2, 2):.1f} {y:.1f}h{w:.1f}"/>' for y, w in
                    [(HZ + 1 + i * 1.15 + W.uniform(-.2, .2), max(1.5, 16 - i * .2 + W.uniform(-5, 5))) for i in range(23)])
    out.append(f'<g stroke="{c["shine"]}" stroke-width=".42" stroke-linecap="round" opacity=".9">{shine}</g>')
    rip = "".join(f'<path d="M{W.uniform(X0, X1):.1f} {W.uniform(HZ+1.5, 67.5):.1f}h{W.uniform(2, 9):.1f}"/>' for _ in range(420))
    out.append(f'<g stroke="{c["ripple"]}" stroke-opacity="{c["rippleA"]}" stroke-width=".28" stroke-linecap="round">{rip}</g>')
    ripd = "".join(f'<path d="M{W.uniform(X0, X1):.1f} {W.uniform(HZ+4, 67.5):.1f}h{W.uniform(3, 12):.1f}"/>' for _ in range(260))
    out.append(f'<g stroke="{c["rippleDark"]}" stroke-opacity="{c["rippleDarkA"]}" stroke-width=".3" stroke-linecap="round">{ripd}</g>')

    # Lanterns along the right shore at night, with their reflections
    if c["lantern"]:
        for lx, ly in ((289.5, 36.3), (317, 36.7), (348, 37)):
            out.append(f'<circle cx="{lx}" cy="{ly}" r="2.6" fill="{c["lantern"]}" opacity=".18"/><circle cx="{lx}" cy="{ly}" r=".75" fill="{c["lantern"]}"/>')
            out.append(f'<path d="M{lx-1.4} {83-ly:.1f}h2.8M{lx-1} {84.4-ly:.1f}h2M{lx-.6} {85.8-ly:.1f}h1.2" stroke="{c["lantern"]}" stroke-width=".35" opacity=".7"/>')

    # Floating blossoms and drifting petals on the water
    floats = [(18, 58), (61, 61.5), (95, 57.2), (158, 62.6), (239, 56), (277, 65.4), (352, 51.6), (-60, 60), (450, 59), (530, 63)]
    for fx, fy in floats:
        out.append(f'<ellipse cx="{fx}" cy="{fy+.5}" rx="2.4" ry=".55" fill="{c["rippleDark"]}" opacity=".35"/>')
        out.append(f'<use href="#ck-flower" opacity="{c["floatA"]}" transform="translate({fx} {fy}) scale(1.9 .8)"/>')
    pet = "".join(f'<ellipse cx="{W.uniform(-200, 600):.1f}" cy="{W.uniform(HZ+2, 67):.1f}" rx="{W.uniform(.3, .55):.2f}" ry=".2"/>' for _ in range(120))
    out.append(f'<g fill="{c["petalMid"]}" opacity=".85">{pet}</g>')

    # Foreground: the framing branch with large blossoms (top-left), extending off-screen west
    br = (f'<path d="M-60 4Q-20 2 0 5Q22 8.5 44 8Q70 5.6 92 9Q108 11.2 124 13.2L123.6 14.2Q108 12.6 92 10.6Q70 7.4 44 9.8Q22 10.6 0 7.4Q-20 4.6-60 6.2Z" fill="{c["branch"]}"/>'
          f'<path d="M30 9Q40 17 52 20.6Q62 23.6 70 22.6L70 23.4Q60 25 50 22Q39 18.4 29 9.8Z" fill="{c["branch"]}"/>'
          f'<path d="M14 7.2Q22 18 26 26Q30 34 33.4 47.4L32.6 47.6Q28.4 34.6 24.8 26.6Q20.6 18.4 13.2 7.8Z" fill="{c["branch"]}"/>'
          f'<path d="M66 7Q76 1.6 88 0.6L88.2 1.4Q76.6 2.6 66.8 7.8Z" fill="{c["branch"]}"/>'
          f'<path d="M92 10Q100 16 106 21.6L105.4 22.2Q99 16.8 91.4 10.6Z" fill="{c["branch"]}"/>'
          f'<path d="M0 6Q-8 14-14 22L-14.6 21.6Q-9 13.4-.8 5.6Z" fill="{c["branch"]}"/>')
    M = random.Random(29)
    mass = "".join(blob(M.uniform(-60, 118), M.uniform(-2, 24 - max(0, M.uniform(-5, 60)) * .1), M.uniform(4, 8), M) for _ in range(46))
    mass += "".join(blob(M.uniform(-30, 40), M.uniform(20, 40), M.uniform(4, 7), M) for _ in range(12))
    out.append(f'<path d="{mass}" fill="{c["canopyShade"]}" opacity=".9"/>')
    mdots = "".join(f'<use href="#ck-flower" transform="translate({M.uniform(-60, 118):.1f} {M.uniform(-2, 36):.1f}) rotate({M.uniform(0,72):.0f}) scale({M.uniform(1.2, 2):.2f})"/>' for _ in range(160))
    out.append(f'<g opacity=".8">{mdots}</g>')
    out.append(br)
    F = random.Random(23)
    fl = []
    # Dense cluster toward the corner, thinning along the branch
    for _ in range(150):
        x = F.uniform(-60, 124)
        t = max(0.0, x) / 124
        if F.random() < t * .55: continue
        y = F.uniform(-3, 22 + 26 * (1 - t) * F.random())
        if x > 100 and y > 26: continue
        s = F.uniform(4.2, 7.6) * (1.15 - .4 * t)
        fl.append((y, x, s, F.uniform(0, 72)))
    # flowers along the hanging twig and the lower sprig
    for (x, y) in ((25.5, 28), (28.6, 33), (31, 38.8), (32.6, 44), (50, 21), (60, 23.8), (104, 21), (86, 1.5), (112, 14.2), (119, 15.5)):
        fl.append((y, x, F.uniform(2.8, 4), F.uniform(0, 72)))
    fl.sort()
    blossoms = "".join(f'<use href="#ck-flower" transform="translate({x:.1f} {y:.1f}) rotate({r:.0f}) scale({s:.2f})"/>' for y, x, s, r in fl)
    buds = "".join(f'<ellipse cx="{F.uniform(-40, 125):.1f}" cy="{F.uniform(0, 24):.1f}" rx=".7" ry=".95" fill="{c["petalMid"]}"/>' for _ in range(28))
    out.append(f'<g>{blossoms}</g>{buds}')
    # A few loose petals in the air near the branch
    loose = "".join(f'<ellipse cx="{x}" cy="{y}" rx=".75" ry=".42" transform="rotate({r} {x} {y})"/>' for x, y, r in ((128, 18, 30), (116, 30, -20), (137, 27, 60), (101, 38, 15)))
    out.append(f'<g fill="{c["petalMid"]}">{loose}</g>')

    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{X1-X0}" height="68" '
           f'viewBox="{X0} 0 {X1-X0} 68"><defs>{"".join(defs)}</defs>{"".join(out)}</svg>')
    return svg

for mode, name in (("day", "day"), ("night", "night")):
    s = build(mode)
    (OUT / f"{name}.svg").write_text(s)
    print(name, len(s), "bytes")

# Sun and moon: drawn in a 68 x 68 box centred on the scene's x = 195 column.
(OUT / "sun.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 68 68"><defs><radialGradient id="h"><stop offset=".55" stop-color="#fffbe8" stop-opacity=".9"/><stop offset="1" stop-color="#fffbe8" stop-opacity="0"/></radialGradient></defs>'
                             '<circle cx="34" cy="21.8" r="11" fill="url(#h)"/><circle cx="34" cy="21.8" r="7.1" fill="#fffde9"/></svg>')
(OUT / "moon.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 68 68"><defs><radialGradient id="h"><stop offset=".4" stop-color="#e9f0ff" stop-opacity=".55"/><stop offset="1" stop-color="#e9f0ff" stop-opacity="0"/></radialGradient>'
                              '<mask id="m"><rect width="68" height="68" fill="#fff"/><circle cx="37.4" cy="14.6" r="5.2" fill="#000"/></mask></defs>'
                              '<circle cx="34" cy="17" r="12" fill="url(#h)"/><circle cx="34" cy="17" r="6" fill="#fbf7e4" mask="url(#m)"/></svg>')
