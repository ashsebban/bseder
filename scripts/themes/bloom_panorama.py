"""Extend the approved Bloom artwork outside its 390-unit portrait core.

Render static vector geometry once, rather than adding thousands of live DOM
elements. Lavender and Tulip use the same perspective and flower symbols as
their approved central scenes. Run from any directory; requires librsvg and
Pillow. The sun/moon sprites and the Tulip land mask are unchanged.
"""
from pathlib import Path
import importlib.util
import io
import random
import re
import subprocess
from xml.etree import ElementTree as ET

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
THEMES = ROOT / "public/themes"
SVG = "http://www.w3.org/2000/svg"
XLINK = "http://www.w3.org/1999/xlink"
ET.register_namespace("", SVG)
ET.register_namespace("xlink", XLINK)
DAY = ["#8456aa", "#8968bb", "#ac75c1", "#ca8bcb", "#d99ed3"]
NIGHT = ["#543482", "#664c9a", "#844ea1", "#805ba7", "#a76da8"]
TULIP_COLORS = {
    "day": ["#753A99", "#AB3C75", "#CCAB28", "#C4B9AB", "#CA625B"],
    "night": ["#76549F", "#945385", "#826B3A", "#8B7794", "#8E5B67"],
}


def el(parent, tag, **attrs):
    return ET.SubElement(parent, f"{{{SVG}}}{tag}", {k.replace("_", "-"): str(v) for k, v in attrs.items()})


def render(svg, scale):
    png = subprocess.run(["rsvg-convert", "-z", str(scale)], input=svg.encode(), check=True, capture_output=True).stdout
    return Image.open(io.BytesIO(png)).convert("RGBA")


def smooth_side(x):
    # Only supplemental detail fades into the existing plantings; the original
    # scene remains intact and opaque. No visible join at the portrait edges.
    distance = max(-x, x - 390, 0)
    return min(1, distance / 30)


def lerp(a, b, t):
    return a + (b - a) * t


def q(a, b, c, t):
    return (1-t)**2*a + 2*(1-t)*t*b + t*t*c


def lavender_field(source, mode):
    root = ET.fromstring(source)
    rng = random.Random(87531)
    palette = DAY if mode == "day" else NIGHT
    # Continue the actual layered Provençal hills, preserving the original
    # mountain silhouettes at the middle. No repeated or mirrored hero art.
    for node in root:
        d = node.get("d", "")
        if d.startswith("M-780 36H65"):
            node.set("d", d.replace("M-780 36H65", "M-780 31Q-690 21 -600 34T-420 29Q-350 17 -305 29L-245 23L-195 30Q-120 20 -65 33Q-30 36 0 36H65").replace("H1170V45", "H390Q445 27 495 21L558 29L620 24Q690 14 740 27L800 32Q900 20 975 32T1170 30V45"))
        elif d.startswith("M-780 32Q88 21"):
            # Subdivide the original quadratic at x=0 to maintain its shape.
            lo, hi = 0., 1.
            for _ in range(35):
                t = (lo+hi)/2
                if q(-780, 88, 175, t) < 0: lo = t
                else: hi = t
            t = (lo+hi)/2
            y = q(32, 21, 36, t)
            bx, by = lerp(88, 175, t), lerp(21, 36, t)
            node.set("d", f"M-780 38Q-685 24 -610 35T-445 39Q-333 26 -260 36T-95 34Q-45 32 0 {y:.3f}Q{bx:.3f} {by:.3f} 175 36Q262 51 335 31L390 31.527Q468 40 520 34T680 36Q770 27 850 36T1020 34Q1100 29 1170 39V46H-780Z")
        elif d.startswith("M-780 41H75"):
            node.set("d", d.replace("M-780 41H75", "M-780 43Q-675 35 -590 42T-420 41Q-325 34 -245 40T-100 42Q-50 38 0 41H75").replace("H1170V46", "Q490 43 570 38T730 41Q820 32 910 41T1090 40L1170 42V46"))
    # Extend dirt/flower beds to the entire panoramic width. Existing rows
    # continue into the outer foreground and use the same projected curves.
    row_fill = "#9965ad" if mode == "day" else "#553771"
    field = next(i for i,n in enumerate(root) if n.get("d") == "M-780 45H1170V68H-780Z")
    extra = ET.Element(f"{{{SVG}}}g")
    defs = el(extra, "defs")
    grad = el(defs, "linearGradient", id="lavSide", gradientUnits="userSpaceOnUse", x1=-780, x2=1170, y1=0, y2=0)
    for x, opacity in [(-780,1),(-30,1),(0,0),(390,0),(420,1),(1170,1)]:
        el(grad, "stop", offset=(x+780)/1950, stop_color="white", stop_opacity=opacity)
    mask = el(defs, "mask", id="lavSideMask", maskUnits="userSpaceOnUse", x=-780, y=40, width=1950, height=30)
    el(mask, "rect", x=-780, y=40, width=1950, height=30, fill="url(#lavSide)")
    beds = el(extra, "g", mask="url(#lavSideMask)")
    for i in list(range(-12,0))+list(range(24,36)):
        el(beds,"path",d=f"M{99+10*i} 44Q{-42+22*i} 55 {-329+43*i} 68h38Q{-27+22*i} 55 {109+10*i} 44Z",fill=row_fill)
    root.insert(field+1,extra)
    detail = el(root, "g", id="panoramic-lavender-texture")
    for i in range(-12,36):
        for j in range(1,32):
            t=j/31
            y=q(44,55,68,t)
            left=q(99+10*i,-42+22*i,-329+43*i,t)
            right=q(109+10*i,-27+22*i,-291+43*i,t)
            count=max(2,round((right-left)/(1.02+0.48*t)))
            for k in range(count):
                x=lerp(left,right,(k+rng.uniform(.15,.85))/count)
                if not -782 <= x <=1172: continue
                opacity=smooth_side(x)
                if opacity<=0: continue
                yy=y+rng.uniform(-.35,.35)
                el(detail,"circle",cx=f"{x:.2f}",cy=f"{yy:.2f}",r=f"{rng.uniform(.40,.84)*(.65+.55*t):.2f}",fill=rng.choice(palette),opacity=f"{opacity:.2f}")
                if j%3==0 and k%2==0:
                    use=el(detail,"use", transform=f"translate({x:.2f} {yy:.2f}) rotate({rng.randrange(-14,15)}) scale({.08+.16*t:.2f})", opacity=f"{opacity:.2f}")
                    use.set(f"{{{XLINK}}}href",f"#{mode}b{rng.randrange(5)}")
    return ET.tostring(root, encoding="unicode")


def tulip_field(source, mode):
    # Keep the existing source syntax so the approved water/sky generator can
    # still perform its exact substitutions.
    rng = random.Random(10741)
    colors = TULIP_COLORS[mode]
    rows = re.findall(r'<path d="M([-\d.]+) 38\.4L([-\d.]+) 38\.4L([-\d.]+) 70L([-\d.]+) 70Z" fill="(#[\dA-Fa-f]{6})"/>', source)
    assert len([row for row in rows if row[4] in colors]) >= 40
    out = ['<g id="panoramic-tulip-texture">']
    for a,b,c,d,color in rows:
        if color not in colors: continue
        idx=colors.index(color)
        a,b,c,d=map(float,(a,b,c,d))
        for j in range(3,32):
            t=j/32
            y=lerp(38.4,70,t)
            lo,hi=lerp(a,d,t),lerp(b,c,t)
            count=max(1,round((hi-lo)/(1.0+2.8*t)))
            for k in range(count):
                x=lerp(lo,hi,(k+rng.uniform(.17,.83))/count)
                if not -782<=x<=1172: continue
                opacity=smooth_side(x)
                if opacity<=0: continue
                yy=y+rng.uniform(-.33,.33)
                scale=(.10+.49*t)*rng.uniform(.83,1.15)
                if j<10:
                    out.append(f'<ellipse cx="{x:.2f}" cy="{yy:.2f}" rx="{scale*1.5:.2f}" ry="{scale*.65:.2f}" fill="url(#petal{idx})" opacity="{opacity:.2f}"/>')
                else:
                    out.append(f'<use xlink:href="#f{idx}" transform="translate({x:.2f} {yy:.2f}) rotate({rng.randrange(-15,16)}) scale({scale:.3f})" opacity="{opacity:.2f}"/>')
    out.append('</g>')
    return source.replace('</svg>', ''.join(out)+'</svg>')


def main():
    spec = importlib.util.spec_from_file_location("tulip", Path(__file__).with_name("tulip-fields.py"))
    tulip = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(tulip)
    for mode in ("day","night"):
        folder=THEMES/"lavender-hills"
        sky=render((folder/f"{mode}Sky.svg").read_text(),2)
        field=render(lavender_field((folder/f"{mode}Field.svg").read_text(),mode),2)
        Image.alpha_composite(sky,field).convert("RGB").save(folder/f"{mode}.webp",quality=86,method=6)
        source=tulip_field((THEMES/"tulip-fields"/f"source-{mode}.svg").read_text(),mode)
        scene=getattr(tulip,mode)(source)
        render(scene,3).convert("RGB").save(THEMES/"tulip-fields"/f"{mode}.webp",quality=86,method=6)


if __name__=="__main__":
    main()
