"""Cherry Blossom Lake banner, day and night, from one shared geometry.

python3 scripts/themes/cherry-blossom-lake.py <out dir> --bridge   (the shipped version has the bridge)
Ship as WebP: render each SVG at 3x (5970 x 204), save at quality 86 into
public/themes/cherry-blossom-lake/, as for Lavender Hills and Rose Garden.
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
  wall="#a8343f", wallShade="#5c2230", roof="#463d55", roofHi="#6b5f78", roofDark="#2b2436", trim="#e0b468", window="#3b1d26", spire="#2f2838",
  trunk="#6f5163", canopy="#f0c3d0", canopyShade="#dfa2b8", canopyHi="#fadde5", bush="#eab2c4", bushHi="#f6ccd7",
  branch="#5b3a49", petalEdge="#fde8ee", petalMid="#f6c3d2", petalCore="#d9799a", stamen="#c5577d", rim="#fff7f9", anther="#f3c45f", backMid="#eab3c5", backEdge="#f6d3de", backCore="#c86f8f", leaf="#8f9a5a", leafHi="#b1b479", sepal="#8c3c4c", branchHi="#7d5664", branchDark="#3f2532",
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
  wall="#8a3a4a", wallShade="#3a2633", roof="#26233f", roofHi="#3f3b5e", roofDark="#16142a", trim="#c49ab6", window="#f8d27f", spire="#1b1930",
  trunk="#40344f", canopy="#c793b8", canopyShade="#a6749f", canopyHi="#dcb1cd", bush="#a47099", bushHi="#bf8db4",
  branch="#3d2c43", petalEdge="#f3d9ea", petalMid="#ddb0cf", petalCore="#a65e8c", stamen="#9a4f80", rim="#fbeaf5", anther="#e3c27e", backMid="#b98bb3", backEdge="#cfa3c7", backCore="#8c5480", leaf="#5c6280", leafHi="#737a98", sepal="#5a2c4c", branchHi="#5a4560", branchDark="#2a1d2e",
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
    defs.append(f'<linearGradient id="ck-roof" x1="0" y1="0" x2="0" y2="1"><stop stop-color="{c["roofHi"]}"/><stop offset=".55" stop-color="{c["roof"]}"/><stop offset="1" stop-color="{c["roofDark"]}"/></linearGradient>')
    defs.append(f'<linearGradient id="ck-fuji" x1="0" x2="1" y1="0" y2="0"><stop offset=".25" stop-color="{c["fujiL"]}"/><stop offset=".62" stop-color="{c["fujiR"]}"/></linearGradient>')
    defs.append(f'<linearGradient id="ck-shine" x1="0" x2="1"><stop stop-color="{c["shine"]}" stop-opacity="0"/><stop offset=".5" stop-color="{c["shine"]}" stop-opacity="{c["shineA"]}"/><stop offset="1" stop-color="{c["shine"]}" stop-opacity="0"/></linearGradient>')
    defs.append(f'<radialGradient id="ck-petal"><stop offset="0" stop-color="{c["petalCore"]}"/><stop offset=".3" stop-color="{c["petalMid"]}"/><stop offset="1" stop-color="{c["petalEdge"]}"/></radialGradient>')
    defs.append(f'<path id="ck-f" d="{flower_path()}"/>')
    defs.append(f'<radialGradient id="ck-petal-back"><stop offset="0" stop-color="{c["backCore"]}"/><stop offset=".35" stop-color="{c["backMid"]}"/><stop offset="1" stop-color="{c["backEdge"]}"/></radialGradient>')
    fil = "".join(f"M{.1*math.cos(a):.3f} {.1*math.sin(a):.3f}L{.44*math.cos(a):.3f} {.44*math.sin(a):.3f}" for a in [k*2*math.pi/11 + .2 for k in range(11)])
    anth = "".join(f'<circle cx="{.46*math.cos(a):.3f}" cy="{.46*math.sin(a):.3f}" r=".045"/>' for a in [k*2*math.pi/11 + .2 for k in range(11)])
    veins = "".join(f"M0 0L{.6*math.cos(a):.3f} {.6*math.sin(a):.3f}" for a in [-math.pi/2 + k*2*math.pi/5 for k in range(5)])
    defs.append(f'<g id="ck-flower"><use href="#ck-f" fill="url(#ck-petal)" stroke="{c["rim"]}" stroke-width=".075" stroke-linejoin="round"/>'
                f'<path d="{veins}" stroke="{c["petalCore"]}" stroke-width=".05" stroke-opacity=".35"/>'
                f'<circle r=".24" fill="{c["petalCore"]}" opacity=".55"/><path d="{fil}" stroke="{c["stamen"]}" stroke-width=".035"/>'
                f'<g fill="{c["anther"]}">{anth}</g><circle r=".07" fill="{c["sepal"]}"/></g>')
    defs.append(f'<g id="ck-flower-back"><use href="#ck-f" fill="url(#ck-petal-back)"/><circle r=".18" fill="{c["backCore"]}"/></g>')
    defs.append(f'<g id="ck-cup"><path d="M0 .6Q-.95 .2-.9-.55Q-.45-.2 0-.35Q.45-.2 .9-.55Q.95 .2 0 .6Z" fill="url(#ck-petal)" stroke="{c["rim"]}" stroke-width=".07"/>'
                f'<path d="M-.42-.36Q0-1 .42-.36Q0-.15-.42-.36Z" fill="{c["petalMid"]}" stroke="{c["rim"]}" stroke-width=".06"/>'
                f'<path d="M0 .6L0 .95" stroke="{c["sepal"]}" stroke-width=".12"/><path d="M-.12-.5V-.75M0-.52V-.82M.12-.5V-.75" stroke="{c["stamen"]}" stroke-width=".035"/></g>')
    defs.append(f'<g id="ck-bud"><path d="M0-1Q.55-.45 .32 .15Q0 .45-.32 .15Q-.55-.45 0-1Z" fill="{c["petalMid"]}" stroke="{c["rim"]}" stroke-width=".06"/>'
                f'<path d="M-.36 .05Q0 .55 .36 .05L.2 .4Q0 .6-.2 .4Z" fill="{c["sepal"]}"/><path d="M0 .45V1.1" stroke="{c["sepal"]}" stroke-width=".1"/></g>')
    defs.append(f'<g id="ck-leaf"><path d="M0 0Q.55-.55 1.6-.15Q.55.45 0 0Z" fill="{c["leaf"]}"/><path d="M0 0Q.8-.12 1.5-.15" stroke="{c["leafHi"]}" stroke-width=".05" fill="none"/></g>')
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
    far_cl = [(x, far.uniform(31.5, 34.5), far.uniform(3.2, 6)) for x in range(-780, 128, 7)]
    far_left = "".join(blob(x, y, r, far) for x, y, r in far_cl)
    out.append(f'<path d="{far_left}" fill="{c["farPink2"]}"/>')
    # far trees: dark trunks under the clumps, florets along each crown
    out.append(f'<path d="{"".join(f"M{x:.1f} {y+r*.5:.1f}V37" for x, y, r in far_cl[::2])}" stroke="{c["trunk"]}" stroke-width=".6" opacity=".7"/>')
    ffl = []
    for x, y, r in far_cl:
        for _ in range(7):
            a = far.uniform(math.pi, 2 * math.pi); d = r * far.uniform(.5, .98)
            ffl.append(f'<use href="#ck-flower-back" transform="translate({x + d*math.cos(a):.1f} {y + d*math.sin(a)*.8:.1f}) scale({far.uniform(.45, .7):.2f})"/>')
    out.append(f'<g opacity=".75">{"".join(ffl)}</g>')
    far_left2 = "".join(blob(x + 3, far.uniform(32.5, 35.5), far.uniform(2.6, 4.6), far) for x in range(-780, 124, 8))
    out.append(f'<path d="{far_left2}" fill="{c["farPink"]}"/>')
    left_shore = f"M{X0} 36.5L-200 36Q40 35.4 104 36.6Q121 37.4 133 40.2Q120 41.2 90 41.1L{X0} 41.2Z"
    out.append(f'<path d="{left_shore}" fill="{c["shore"]}"/>')
    out.append(f'<path d="M{X0} 36.5L-200 36Q40 35.4 104 36.6Q121 37.4 133 40.2L131 40.2Q118 37.8 104 37.4Q40 36.3-200 37L{X0} 37.2Z" fill="{c["shoreTop"]}"/>')

    # Right shore, shrubs and blossom trees (repeat east for wide screens)
    right = [f'<path d="M224 41.2Q228 38.8 236 38Q300 36.6 {X1} 36.4V41.6H224Z" fill="{c["shore"]}"/>']
    shr = random.Random(5)
    gap = (lambda x: 248 < x < 272) if BRIDGE else (lambda x: False)
    shrubs = "".join(blob(x, shr.uniform(37.4, 38.6), shr.uniform(1.6, 2.6), shr, 6) for x in range(230, X1, 3) if not gap(x))
    hedge = [f'<path d="{shrubs}" fill="{c["shrub"]}"/>']
    shrubs_hi = "".join(blob(x + 1, shr.uniform(36.9, 37.8), shr.uniform(.9, 1.5), shr, 6) for x in range(232, X1, 6) if not gap(x))
    hedge.append(f'<path d="{shrubs_hi}" fill="{c["shrubHi"]}" opacity=".8"/>')
    T = random.Random(9)
    trunks, canopy_sh, canopy, canopy_hi, clusters, limbs = [], [], [], [], [], []
    tree_x = [311, 333, 356, 382] + [x for x in range(408, X1 + 30, 24)]
    for i, tx in enumerate(tree_x):
        h = T.uniform(7, 9.5)
        lean = T.uniform(-1.6, 1.6)
        trunks.append(f"M{tx-2.3:.1f} 37.4Q{tx-.8+lean*.3:.1f} {37.4-h*.5:.1f} {tx-2.4+lean:.1f} {37.4-h:.1f}"
                      f"L{tx-.9+lean:.1f} {37.4-h:.1f}Q{tx+.2+lean*.4:.1f} {37.4-h*.55:.1f} {tx+1.6+lean:.1f} {37.4-h-1:.1f}"
                      f"L{tx+2.6+lean:.1f} {37.4-h-.4:.1f}Q{tx+1.4:.1f} {37.4-h*.4:.1f} {tx+2.3:.1f} 37.4Z")
        top = 37.4 - h - 1
        for k in range(16):
            bx, by = tx + T.uniform(-14, 14), top - T.uniform(0, 17) + abs(T.uniform(-2, 2))
            r = T.uniform(5, 8)
            if bx - r < 297: bx = 297 + r          # open sky behind the pagoda
            canopy_sh.append(blob(bx, by + 2.6, r + .6, T))
            canopy.append(blob(bx, by, r, T))
            canopy_hi.append(blob(bx - 1.2, by - 2.4, T.uniform(2.2, 3.8), T))
            clusters.append((bx, by, r))
            # a limb from the trunk fork toward this cluster, glimpsed between blossoms
            fx, fy = tx + lean, top + 1.2
            if abs(bx - tx) < 9 and by < top - 2: limbs.append(f"M{fx:.1f} {fy:.1f}Q{(fx+bx)/2 + T.uniform(-2,2):.1f} {(fy+by)/2 + 1.5:.1f} {bx:.1f} {by + r*.35:.1f}")
    right.append(f'<path d="{"".join(canopy_sh)}" fill="{c["canopyShade"]}"/>')
    right.append(f'<path d="{"".join(limbs)}" fill="none" stroke="{c["trunk"]}" stroke-width=".55" stroke-linecap="round" opacity=".85"/>')
    right.append(f'<path d="{"".join(canopy)}" fill="{c["canopy"]}" opacity=".88"/>')
    # Blossom texture that follows each cluster: dense muted florets inside, a scalloped
    # rim of florets around the edge, deeper tone on the shaded underside.
    tex_shade, tex, rim_fl = [], [], []
    for bx, by, r in clusters:
        for _ in range(26):
            a = T.uniform(0, 2 * math.pi); d = r * math.sqrt(T.random()) * .92
            x, y = bx + d * math.cos(a), by + d * math.sin(a) * .8
            (tex_shade if y > by + r * .25 else tex).append(f'<use href="#ck-flower-back" transform="translate({x:.1f} {y:.1f}) rotate({T.uniform(0,72):.0f}) scale({T.uniform(.55, .95):.2f})"/>')
        for k in range(12):
            a = 2 * math.pi * k / 12 + T.uniform(-.15, .15)
            if math.sin(a) > .55: continue          # the underside sits in shadow, no rim
            x, y = bx + r * .98 * math.cos(a), by + r * .78 * math.sin(a)
            rim_fl.append(f'<use href="#ck-flower-back" transform="translate({x:.1f} {y:.1f}) rotate({T.uniform(0,72):.0f}) scale({T.uniform(.7, 1.05):.2f})"/>')
    right.append(f'<g opacity=".55" style="mix-blend-mode:multiply">{"".join(tex_shade)}</g>')
    right.append(f'<g opacity=".9">{"".join(tex)}{"".join(rim_fl)}</g>')
    right.append(f'<path d="{"".join(canopy_hi)}" fill="{c["canopyHi"]}" opacity=".55"/>')
    right.append(f'<path d="{"".join(trunks)}" fill="{c["trunk"]}"/>')
    right.append(f'<path d="{"".join(t.replace("Z","") for t in trunks)}" fill="none" stroke="{c["branchHi"]}" stroke-width=".25" opacity=".6"/>')
    def inside(k):
        bx, by, r = clusters[T.randrange(len(clusters))]
        a = T.uniform(0, 2 * math.pi); d = r * math.sqrt(T.random()) * .8
        return bx + d * math.cos(a), by + d * math.sin(a) * .8 - r * .1
    dots = "".join('<use href="#ck-flower" transform="translate({0:.1f} {1:.1f}) rotate({2:.0f}) scale({3:.2f})"/>'.format(*inside(k), T.uniform(0, 72), T.uniform(.8, 1.25)) for k in range(560))
    right.append(f'<g opacity=".92">{dots}</g>')
    # Fallen petals on the bank under the trees
    fallen = "".join(f'<ellipse cx="{T.uniform(286, X1):.1f}" cy="{T.uniform(36.6, 39.6):.1f}" rx="{T.uniform(.3,.55):.2f}" ry=".18"/>' for _ in range(500))
    hedge.append(f'<g fill="{c["petalMid"]}" opacity=".9">{fallen}</g>')

    # Pink bushes left of the pagoda
    B = random.Random(13)
    def low(x, y, r):
        """Near the pagoda the mound's top stays below its lowest storey."""
        return (x, max(y, 31.8 + r * .8) if x + r > 265 else y, r)
    bush_cl = [low(B.uniform(229, 274), B.uniform(29.5, 37), B.uniform(3.2, 5.6)) for _ in range(22)]
    bush = "".join(blob(x, y, r, B) for x, y, r in bush_cl)
    bush += "".join(blob(B.uniform(294, 300), B.uniform(34, 37), B.uniform(2.2, 3.0), B) for _ in range(4))
    right.append(f'<path d="{bush}" fill="{c["bush"]}"/>')
    bush_hi = "".join(blob(*low(B.uniform(229, 270), B.uniform(30, 34.5), B.uniform(1.2, 2.2)), B) for _ in range(14))
    right.append(f'<path d="{bush_hi}" fill="{c["bushHi"]}"/>')
    def lowpt():
        x, y = B.uniform(228, 274), B.uniform(27.5, 37)
        return x, (max(y, 32.6) if x > 264 else y)
    bdots = "".join('<use href="#ck-flower" transform="translate({0:.1f} {1:.1f}) rotate({2:.0f}) scale({3:.2f})"/>'.format(*lowpt(), B.uniform(0, 72), B.uniform(.7, 1.1)) for _ in range(110))
    bpts = []
    for x, y, r in bush_cl:
        for _ in range(16):
            a = B.uniform(0, 2 * math.pi); d = r * math.sqrt(B.random())
            bpts.append((x + d * math.cos(a), y + d * math.sin(a) * .8))
        for k in range(9):
            a = 2 * math.pi * k / 9
            if math.sin(a) > .5: continue
            bpts.append((x + r * .95 * math.cos(a), y + r * .76 * math.sin(a)))
    bback = "".join(f'<use href="#ck-flower-back" transform="translate({x:.1f} {y:.1f}) rotate({B.uniform(0,72):.0f}) scale({B.uniform(.55, .9):.2f})"/>' for x, y in bpts)
    right.append(f'<g opacity=".85">{bback}</g><g opacity=".85">{bdots}</g>')

    # Pagoda (gojū-no-tō style): deep dark roofs with sweeping, upturned gold-edged eaves,
    # narrow red storeys of posts, slatted windows and bracketed balconies, sorin spire.
    px = 281.0
    pag = []
    # (roof top y, corner-tip y, eave bottom at centre, eave half-width, top half-width), measured from the reference
    tiers = [(11.9, 14.6, 16.1, 11.7, .8), (18.9, 21.1, 22.6, 12.3, 6.3), (25.2, 27.4, 28.9, 12.7, 6.3), (31.5, 33.7, 35.2, 12.4, 6.3)]
    for (_, _, yb, _, _), (yt2, _, _, _, _) in zip(tiers, tiers[1:]):
        y0, y1 = yb - .4, yt2 + .3            # storey band; the eave above hides its top
        vt, vb = yb + .6, yt2 - .45            # visible window height between eave and rail
        pag.append(f'<rect x="{px-6.3:.2f}" y="{y0:.2f}" width="12.6" height="{y1-y0:.2f}" fill="{c["wallShade"]}"/>')
        slats = "".join(f'<rect x="{px+x-.38:.2f}" y="{vt:.2f}" width=".76" height="{vb-vt:.2f}"/>' for x in (-4.4, -2.95, -1.45, 0, 1.45, 2.95, 4.4))
        pag.append(f'<g fill="{c["window"]}">{slats}</g>')
        posts = "".join(f'<rect x="{px+x-.3:.2f}" y="{y0:.2f}" width=".6" height="{y1-y0:.2f}"/>' for x in (-6.0, -3.7, 3.7, 6.0))
        pag.append(f'<g fill="{c["wall"]}">{posts}</g>')
        pag.append(f'<path d="M{px-8.2:.2f} {yt2-.3:.2f}h2M{px-7.6:.2f} {yt2-.3:.2f}v.8M{px+6.2:.2f} {yt2-.3:.2f}h2M{px+7.6:.2f} {yt2-.3:.2f}v.8M{px-6.3:.2f} {yt2-.25:.2f}H{px+6.3:.2f}" stroke="{c["wall"]}" stroke-width=".38" fill="none"/>')
    for (yt, ytip, yb, w, tw) in tiers:
        L, R = px - w, px + w
        bottom = (f"M{L-.3:.2f} {ytip-.45:.2f}Q{L+2.1:.2f} {ytip+1.5:.2f} {L+5:.2f} {yb-.2:.2f}Q{px:.2f} {yb+.3:.2f} {R-5:.2f} {yb-.2:.2f}"
                  f"Q{R-2.1:.2f} {ytip+1.5:.2f} {R+.3:.2f} {ytip-.45:.2f}")
        roof = (f"M{px-tw:.2f} {yt:.2f}C{px-tw-1.4:.2f} {yt+1.2:.2f} {L+3.4:.2f} {ytip+.25:.2f} {L-.3:.2f} {ytip-.45:.2f}"
                + bottom[bottom.index("Q"):] +
                f"L{R+.3:.2f} {ytip-.45:.2f}C{R-3.4:.2f} {ytip+.25:.2f} {px+tw+1.4:.2f} {yt+1.2:.2f} {px+tw:.2f} {yt:.2f}Z")
        pag.append(f'<path d="{bottom}" transform="translate(0 .3)" fill="none" stroke="{c["roofDark"]}" stroke-width=".6"/>')
        pag.append(f'<path d="{roof}" fill="url(#ck-roof)"/>')
        pag.append(f'<path d="M{px-tw:.2f} {yt:.2f}C{px-tw-1.6:.2f} {yt+1.7:.2f} {L+4.2:.2f} {ytip+.5:.2f} {L+1:.2f} {ytip+.3:.2f}M{px+tw:.2f} {yt:.2f}C{px+tw+1.6:.2f} {yt+1.7:.2f} {R-4.2:.2f} {ytip+.5:.2f} {R-1:.2f} {ytip+.3:.2f}" fill="none" stroke="{c["roofHi"]}" stroke-width=".2" opacity=".75"/>')
        pag.append(f'<path d="{bottom}" fill="none" stroke="{c["trim"]}" stroke-width=".34" stroke-linecap="round"/>')
    # stone base, mostly hidden by the blossom mound
    pag.append(f'<rect x="{px-8.5}" y="35.4" width="17" height="1.1" fill="{c["roofDark"]}"/>')
    # sorin: base, tapering rings, slender rod and hōju finial
    pag.append(f'<rect x="{px-.9}" y="11.2" width="1.8" height="1.2" fill="{c["spire"]}"/>')
    rings = "".join(f'<ellipse cx="{px}" cy="{y:.2f}" rx="{rx:.2f}" ry=".32"/>' for y, rx in ((10.6, 1.25), (9.75, 1.12), (8.9, 1.0), (8.05, .88), (7.2, .76), (6.35, .64), (5.5, .52)))
    pag.append(f'<path d="M{px} 11.2V3.6" stroke="{c["spire"]}" stroke-width=".55"/><g fill="{c["spire"]}">{rings}</g>')
    pag.append(f'<circle cx="{px}" cy="3.3" r=".62" fill="{c["spire"]}"/><circle cx="{px-.18}" cy="3.12" r=".2" fill="{c["roofHi"]}" opacity=".7"/>')
    right += pag
    right += hedge
    # a few blossom clumps in the hedge tuck around the pagoda's base, as in the reference
    tuck = "".join(blob(x, y, r, random.Random(int(x*10))) for x, y, r in ((268.6, 36.6, 2.2), (271.8, 37.2, 1.8), (293.4, 36.8, 2.1), (290.4, 37.3, 1.7)))
    right.append(f'<path d="{tuck}" fill="{c["bush"]}"/>')
    right.append("".join(f'<use href="#ck-flower" transform="translate({x} {y}) rotate({r}) scale(.85)"/>' for x, y, r in ((268, 35.6, 10), (270.6, 36.4, 40), (272.4, 36.9, 5), (292.6, 35.9, 25), (294.6, 36.6, 60), (290.2, 36.9, 15))))
    if BRIDGE:
        # A small inlet cuts the shore just left of the pagoda; a dark wooden taiko bridge
        # carries the path across it toward the pagoda steps.
        right.append(f'<path d="M249.6 41.7Q251.6 39.6 253.8 38.9Q260 38.3 266.4 38.8Q268.6 39.5 270.6 41.7Z" fill="url(#ck-lake)"/>'
                     f'<path d="M253.8 38.9Q260 38.3 266.4 38.8" stroke="{c["ripple"]}" stroke-opacity="{c["rippleA"]}" stroke-width=".25" fill="none"/>')
        right.append(f'<path d="M250.6 39.8h3.2v1.9h-3.2ZM266.2 39.8h3.2v1.9h-3.2Z" fill="{c["shoreTop"]}"/>')
        right.append(f'<path d="M251.4 39.9Q260 32.6 268.6 39.9" fill="none" stroke="{c["wood"]}" stroke-width="1.15" stroke-linecap="round"/>'
                     f'<path d="M252.4 40.6Q260 34.6 267.6 40.6" fill="none" stroke="{c["wood"]}" stroke-width=".35"/>'
                     f'<path d="M251.6 38.2Q260 31.2 268.4 38.2" fill="none" stroke="{c["wood"]}" stroke-width=".34"/>'
                     + "".join(f'<path d="M{x:.2f} {y+.1:.2f}V{y-1.55:.2f}" stroke="{c["wood"]}" stroke-width=".32"/>' for x, y in
                               ((251.8, 39.6), (254.5, 37.3), (257.2, 36.1), (260, 35.7), (262.8, 36.1), (265.5, 37.3), (268.2, 39.6)))
                     + f'<path d="M251.4 39.9Q260 32.6 268.6 39.9" fill="none" stroke="{c["woodHi"]}" stroke-width=".24" transform="translate(0 -.4)"/>'
                     + f'<circle cx="251.6" cy="38" r=".36" fill="{c["trim"]}"/><circle cx="268.4" cy="38" r=".36" fill="{c["trim"]}"/>')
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

    # Panorama: the framing bough belongs to a real foreground tree.
    # On narrow screens this is outside the crop; on wider headers the
    # bank, trunk and canopy remain part of one continuous landscape.
    out.append(f'<path d="M{X0} 58Q-610 53 -440 60T-235 61Q-152 56 -113 61Q-77 62 -37 68H{X0}Z" fill="{c["shore"]}"/>')
    out.append(f'<path d="M{X0} 59Q-610 54 -440 61T-235 62Q-152 57 -113 62Q-77 63 -37 68L-67 68Q-100 64 -132 63Q-210 65 -235 64Q-420 64 {X0} 61Z" fill="{c["shoreTop"]}"/>')
    out.append(f'<path d="M-133 66Q-118 62 -115 51Q-111 35 -106 21Q-100 7 -79 3L-59 4V7L-79 8Q-93 13 -96 26Q-104 48 -103 58Q-101 63 -91 67L-111 64Z" fill="{c["branch"]}"/>')
    out.append(f'<path d="M-112 43Q-123 28 -144 17L-155 13 -140 16Q-126 20 -114 31L-107 24ZM-104 22Q-116 13 -122 -1L-117 1Q-109 13 -98 15ZM-104 12Q-98 5 -95 -4L-90 -2Q-94 9 -100 16Z" fill="{c["branch"]}"/>')
    out.append(f'<path d="M-111 61Q-110 42 -101 21Q-94 8 -79 6" fill="none" stroke="{c["branchHi"]}" stroke-width="1" stroke-linecap="round" opacity=".65"/>')
    ext = random.Random(172)
    for _ in range(102):
        x = ext.uniform(-155,-52)
        yy = ext.uniform(-5,15) + max(0, -x-100)*.07
        sz = ext.uniform(2.8,5.6)
        out.append(f'<use href="#ck-flower" transform="translate({x:.1f} {yy:.1f}) rotate({ext.uniform(0,72):.0f}) scale({sz:.2f})"/>')
    for _ in range(28):
        x = ext.uniform(-235,-53)
        y = ext.uniform(63,67)
        out.append(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{ext.uniform(.35,1.2):.2f}" ry=".42" fill="{c["petalMid"]}" opacity=".8"/>')
    # Foreground: the framing branch with large blossoms (top-left), extending off-screen west
    br = (f'<path d="M-60 4Q-20 2 0 5Q22 8.2 44 7.6Q70 5.2 92 8.7Q108 11 124 13L123.6 14.4Q108 13 92 11.2Q70 8.2 44 10.6Q22 11.6 0 8.2Q-20 5.4-60 7Z" fill="{c["branch"]}"/>'
          f'<path d="M30 9Q40 17 52 20.6Q62 23.6 70 22.6L70 23.4Q60 25 50 22Q39 18.4 29 9.8Z" fill="{c["branch"]}"/>'
          f'<path d="M14 7.2Q22 18 26 26Q30 34 33.4 47.4L32.6 47.6Q28.4 34.6 24.8 26.6Q20.6 18.4 13.2 7.8Z" fill="{c["branch"]}"/>'
          f'<path d="M66 7Q76 1.6 88 0.6L88.2 1.4Q76.6 2.6 66.8 7.8Z" fill="{c["branch"]}"/>'
          f'<path d="M92 10Q100 16 106 21.6L105.4 22.2Q99 16.8 91.4 10.6Z" fill="{c["branch"]}"/>'
          f'<path d="M0 6Q-8 14-14 22L-14.6 21.6Q-9 13.4-.8 5.6Z" fill="{c["branch"]}"/>')
    M = random.Random(29)
    mass = "".join(blob(M.uniform(-60, 118), M.uniform(-2, 24 - max(0, M.uniform(-5, 60)) * .1), M.uniform(4, 8), M) for _ in range(46))
    mass += "".join(blob(M.uniform(-30, 40), M.uniform(20, 40), M.uniform(4, 7), M) for _ in range(12))
    out.append(f'<path d="{mass}" fill="{c["canopyShade"]}" opacity=".75"/>')
    mdots = "".join(f'<use href="#ck-flower-back" transform="translate({M.uniform(-60, 120):.1f} {M.uniform(-2, 38):.1f}) rotate({M.uniform(0,72):.0f}) scale({M.uniform(.9, 1.7):.2f})"/>' for _ in range(520))
    out.append(f'<g>{mdots}</g>')
    out.append(br.replace(f'fill="{c["branch"]}"', f'fill="{c["branchDark"]}"').replace('<path d=', '<path transform="translate(0 .55)" d='))
    out.append(br)
    out.append(f'<path d="M-60 4.3Q-20 2.3 0 5.3Q22 8.8 44 8.3Q70 5.9 92 9.3Q108 11.5 123.5 13.5M30 9.3Q40 17.3 52 20.9Q62 23.9 70 22.9M14 7.5Q22 18.3 26 26.3Q30 34.3 33.2 47M66 7.3Q76 1.9 88 .9" fill="none" stroke="{c["branchHi"]}" stroke-width=".32" stroke-linecap="round" opacity=".9"/>')
    bark = "".join(f'<path d="M{x:.1f} {y:.1f}h{w:.1f}"/>' for x, y, w in ((-30, 4.6, 1.4), (6, 6.8, 1.6), (18, 8.4, 1.2), (36, 8.8, 1.5), (55, 7.4, 1.3), (78, 7.6, 1.5), (100, 11.2, 1.2), (24, 22, .9), (29, 33, .9)))
    out.append(f'<g stroke="{c["branchDark"]}" stroke-width=".25" stroke-linecap="round" opacity=".8">{bark}</g>')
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
    kinds = ["#ck-flower"] * 7 + ["#ck-cup"]
    blossoms = "".join(f'<use href="{F.choice(kinds)}" transform="translate({x:.1f} {y:.1f}) rotate({r if True else 0:.0f}) scale({s:.2f})"/>' for y, x, s, r in fl)
    leaves = "".join(f'<use href="#ck-leaf" transform="translate({x} {y}) rotate({r}) scale({k})"/>' for x, y, r, k in
                     ((121, 13.6, -10, 2.2), (88.4, .8, -40, 1.8), (106, 22, 60, 1.9), (70.2, 23, 20, 1.8), (33.4, 47.2, 95, 1.6), (58, 21.6, 160, 1.7), (113, 12.4, 200, 1.6)))
    buds = "".join(f'<use href="#ck-bud" transform="translate({x} {y}) rotate({r}) scale({k})"/>' for x, y, r, k in
                   ((124.5, 11.6, 30, 1.1), (90, -.4, 20, 1), (107.5, 23.6, 160, 1.1), (72, 21.4, -30, 1), (34.4, 49.2, 170, 1), (118, 16.8, 140, 1)))
    out.append(f'{leaves}<g>{blossoms}</g>{buds}')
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

