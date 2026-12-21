"""Original vector panoramas for the Chagim and Mishkan collections.

Uses the existing approved ritual-object drawings from the CSS registry, and
extends the surrounding artwork to an opaque 1950x82 scene. No runtime SVG
generation, mirrored hero objects, raster textures, or repeated scene tiles.
Run with Python 3 from any directory.
"""
from pathlib import Path
from chagim_mishkan_finish import finish
import math
import random
import re
from urllib.parse import unquote
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
NAV = (ROOT / "app/theme-navigation.css").read_text()
GLOBAL = (ROOT / "app/globals.css").read_text()
NS = "http://www.w3.org/2000/svg"
XLINK = "http://www.w3.org/1999/xlink"
ET.register_namespace("", NS)
ET.register_namespace("xlink", XLINK)
LEFT, RIGHT, H = -780, 1170, 82
W = RIGHT-LEFT

def art(name, night):
    mode = "dark" if night else "light"
    css = GLOBAL if name=="chanukah" and night else NAV
    if name in ("choshen", "precious metals"):
        key = "--choshen-art:url(" if name=="choshen" else "--precious-sculpture:url("
        lines = [l for l in css.splitlines() if key in l]
    else:
        lines = [l for l in css.splitlines() if f'[data-theme="{name}"]' in l
                 and f'data-appearance="{mode}"' in l and IMAGE_URL.search(l)]
    if not lines: raise ValueError((name,mode))
    return ET.fromstring(load_image(IMAGE_URL.search(lines[-1]).group(1)))

# The CSS holds each drawing either inline (a data URI) or, for larger ones,
# as a link to a file in public/, e.g. url("/themes/chagim/matza/art-light-2.svg").
IMAGE_URL = re.compile(r'url\("(data:image/svg\+xml,[^"]+|/themes/[^"]+\.svg)"\)')

def load_image(url):
    if url.startswith("data:image/svg+xml,"):
        return unquote(url[len("data:image/svg+xml,"):])
    return (ROOT / "public" / url.lstrip("/")).read_text()

def embed(name, night, x,y,w,h, *, drop=(), keep=None, opacity=1):
    root=art(name,night)
    for i,e in reversed(list(enumerate(root))):
        if i in drop or (keep is not None and i not in keep): root.remove(e)
    root.set("x", str(x));root.set("y",str(y));root.set("width",str(w));root.set("height",str(h))
    root.set("preserveAspectRatio","xMidYMid meet")
    root.set("opacity",str(opacity))
    return ET.tostring(root,encoding="unicode")

def linear(id, colors, x2="0%", y2="100%"):
    stops = "".join(f'<stop offset="{i/(len(colors)-1):.3f}" stop-color="{c}"/>' for i,c in enumerate(colors))
    return f'<linearGradient id="{id}" x1="0%" y1="0%" x2="{x2}" y2="{y2}">{stops}</linearGradient>'

def radial(id,color,op=.8):
    return f'<radialGradient id="{id}"><stop stop-color="{color}" stop-opacity="{op}"/><stop offset="1" stop-color="{color}" stop-opacity="0"/></radialGradient>'

def rect(x,y,w,h,fill,**extra):
    props=" ".join(f'{k.replace("_","-")}="{v}"' for k,v in extra.items())
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" {props}/>'

def ellipse(x,y,rx,ry,fill,**extra):
    props=" ".join(f'{k.replace("_","-")}="{v}"' for k,v in extra.items())
    return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{fill}" {props}/>'

def path(d,fill="none",**extra):
    props=" ".join(f'{k.replace("_","-")}="{v}"' for k,v in extra.items())
    return f'<path d="{d}" fill="{fill}" {props}/>'

def svg(defs,body):
    return f'<svg xmlns="{NS}" xmlns:xlink="{XLINK}" width="{W}" height="{H}" viewBox="{LEFT} 0 {W} {H}"><defs>{defs}</defs>{body}</svg>'

def room(wall,trim,table,night, style):
    # Wide architectural rails stay at the same y everywhere. Distinct panel
    # widths avoid a stamped/tiling look; center of portrait remains uncluttered.
    s=rect(LEFT,0,W,H,wall)
    for x,w in [(-790,196),(-580,176),(-390,181),(-195,183),(4,103),(283,103),(402,167),(584,183),(784,176),(975,183)]:
        s+=rect(x,5,w,37,"none",rx=2,stroke=trim,stroke_width=.65,opacity=.42)
        s+=rect(x+3,8,w-6,31,"none",rx=1,stroke=trim,stroke_width=.35,opacity=.22)
    s+=rect(LEFT,44,W,3,trim,opacity=.35)+rect(LEFT,47,W,35,table)
    s+=path(f"M{LEFT} 47H{RIGHT}",stroke=trim,stroke_width=1.1,opacity=.66)
    return s

def apple(night):
    wall = ["#35202c","#6e2938","#8a4144"] if night else ["#aa685d","#edc8ac","#f7dec0"]
    table = ["#795035","#3c2530","#532c35"] if night else ["#f7ecd6","#e8c28b","#c5955f"]
    trim = "#d7ab73" if night else "#a95d4f"
    defs=linear("hwall",wall)+linear("htable",table)+linear("hrunner",["#7a2639","#a84149","#5b2033"] if night else ["#b9494d","#e28574","#a94943"])+linear("hsky",["#322445","#7b4251","#e5a26d"] if night else ["#e6b290","#ffdeac","#fff3ce"])+radial("hglow","#ffcb79",.5 if night else .28)
    b=room("url(#hwall)",trim,"url(#htable)",night,"apple")
    # Wide orchard window framed in warm wood (not the same window as Chanukah).
    b+=rect(112,-12,166,56,trim,rx=3,stroke="#55313a" if night else "#e7c28e",stroke_width=2)
    b+=rect(116,-10,158,52,"url(#hsky)",rx=2)
    if night:b+=path("M232 4A9 9 0 1 0 237 19A8 8 0 0 1 232 4Z","#f8d79a")
    else:b+=ellipse(229,13,9,9,"#fff4cd",opacity=.90)
    b+=path("M116 34Q151 20 181 33T239 31T274 30V42H116Z","#8b5149" if night else "#c38c56")
    # silhouettes of small apple orchard trees through window
    for x,y,z in [(125,29,5),(139,30,6),(159,33,5),(258,27,7),(269,31,5)]:
        b+=rect(x-.5,y,1,12,"#6d3a31" if night else "#846442")
        b+=ellipse(x,y,z*1.3,z,"#713b39" if night else "#a3804e")
        b+=ellipse(x+2,y-1,z*.7,z*.8,"#8d5145" if night else "#b79c63",opacity=.8)
    b+=path("M195 -10V42M116 17H274",stroke=trim,stroke_width=1.4,opacity=.85)
    b+=rect(108,42,174,3,trim,rx=1)
    # One red woven runner follows the table across the entire landscape.
    b+=path(f"M{LEFT} 62 Q-240 59 195 60T{RIGHT} 62V82H{LEFT}Z","url(#hrunner)")
    for y in [64,66,78,80]:
        b+=path(f"M{LEFT} {y}Q-240 {y-3} 195 {y-2}T{RIGHT} {y}",stroke="#e2b47a" if night else "#f8d3a1",stroke_width=.6,opacity=.55)
    b+=ellipse(195,50,104,53,"url(#hglow)")
    # Keep the approved artist-drawn plate, apple and honey jar in the foreground.
    b+=embed("apple & honey",night,122,-5,146,90,drop=(1,))
    return svg(defs,b)

def matza(night):
    wall=["#2d2724","#544237","#866b4f"] if night else ["#d9c5a9","#f8ecd7","#e7d6bd"]
    table=["#9c805c","#62503d","#604a39"] if night else ["#fff7e6","#e7d5b6","#c9a479"]
    trim="#a48259" if night else "#bd986d"
    defs=linear("mwall",wall)+linear("mcloth",table)+linear("mcover",["#f2dfbd","#bda17c","#70533e"] if night else ["#fffdf4","#ead9bc","#c9aa7d"])+linear("msilver",["#8f8172","#faf1db","#b8a388","#fdf8ea","#8c7968"],"100%","0%")+linear("mwine",["#f0c0ae","#913e47","#542833"])+radial("mglow","#ffc982",.48 if night else .18)
    b=rect(LEFT,0,W,H,"url(#mwall)")
    # A softly arched dining-room niche, with linen-textured plaster rather
    # than the harvest-room's rectangular wood paneling.
    for x,w in [(-660,155),(-334,170),(-30,128),(116,158),(292,128),(590,170),(914,155)]:
        b+=path(f"M{x} 46V21Q{x} -12 {x+w/2:.1f} -12Q{x+w} -12 {x+w} 21V46",stroke=trim,stroke_width=1.1,opacity=.48)
        b+=path(f"M{x+4} 46V22Q{x+4} -6 {x+w/2:.1f} -6Q{x+w-4} -6 {x+w-4} 22V46",stroke=trim,stroke_width=.4,opacity=.32)
    b+=rect(LEFT,45,W,37,"url(#mcloth)")
    b+=rect(LEFT,44,W,1.5,trim,opacity=.62)
    # Warm pools of reflected light from the dining room, rather than a
    # second copy of the harvest window.
    b+=ellipse(45,18,50,37,"url(#mglow)",opacity=.5)
    b+=ellipse(345,18,50,37,"url(#mglow)",opacity=.5)
    # Lace table edge and a fine runner, rendered as actual vector weave.
    b+=path(f"M{LEFT} 65Q-200 58 195 62T{RIGHT} 65V82H{LEFT}Z","#947653" if night else "#f5e7ce")
    for y in (66,67.5,78,79.5):
        b+=path(f"M{LEFT} {y}Q-220 {y-3} 195 {y-3}T{RIGHT} {y}",stroke=trim,stroke_width=.55,opacity=.78)
    b+=ellipse(193,48,103,47,"url(#mglow)")
    # Embroidered cloth beneath the round matzot. The cover stays folded back.
    b+=ellipse(194,73,72,7,"#272219",opacity=.18)
    b+=path("M120 57Q149 50 174 51L265 58L268 72Q224 79 169 73L119 69Z","url(#mcover)",stroke=trim,stroke_width=.7)
    b+=path("M126 66Q180 70 260 67M126 68Q180 73 260 69",stroke=trim,stroke_width=.7,opacity=.85)
    for x in range(133,259,5):
        b+=path(f"M{x} 68l2 -2 2 2 -2 2Z","none",stroke=trim,stroke_width=.4,opacity=.8)
    # Seder plate to one side, and a distinct wine cup and open Haggadah
    # to the other; the matzot remain the focal point.
    b+='<g transform="translate(77 18) scale(.65)">'
    b+=ellipse(88,64,30,10,"#39291c",opacity=.22)+ellipse(88,61,28,9,"url(#msilver)",stroke=trim,stroke_width=.8)
    for x,y,c in [(72,60,"#7d7840"),(81,57,"#c38865"),(94,56,"#e4cca2"),(105,61,"#a6744c"),(88,64,"#ab8d61")]:
        b+=ellipse(x,y,5,2.8,c,stroke="#b4a078",stroke_width=.4)
    b+=ellipse(88,61,22,6,"none",stroke=trim,stroke_width=.55)+'</g>'
    b+='<g transform="translate(-22 10) scale(.92)">'
    b+=ellipse(300,67,19,4,"#3d241b",opacity=.24)
    b+=path("M291 38H309L307 50Q306 54 301 55V63L309 65V67H291V65L299 63V55Q294 54 293 50Z","url(#msilver)",stroke=trim,stroke_width=.55)
    b+=ellipse(300,38,9,2.4,"url(#mwine)",stroke="#dfcfba",stroke_width=.8)+'</g>'
    b+=path("M318 55Q332 51 347 56Q361 52 374 57L370 70Q353 66 347 69Q333 65 316 70Z","#694b3b" if night else "#c4a079")
    b+=path("M318 54Q333 50 347 55Q360 51 373 56L368 67Q356 64 347 67Q333 63 317 67Z","#ead6b1" if night else "#fff3d8",stroke=trim,stroke_width=.4)
    for k in range(4):
        b+=path(f"M321 {56+k*2}q11 -2 22 1M351 {57+k*2}q9 -2 18 0",stroke="#a28e6d",stroke_width=.5,opacity=.65)
    b+=embed("matza",night,132,15,121,58)
    return svg(defs,b)

def sukkos(night):
    sky=["#142b31","#284e45","#637151"] if night else ["#b5d4d0","#e2e9cc","#f6e8bb"]
    garden=["#253c2b","#344e32"] if night else ["#78945e","#a3b97b"]
    wood=["#593d28","#a46e37","#543524"] if night else ["#ac8651","#d5b17a","#8f693c"]
    fabric=["#425743","#90937a","#4b654e"] if night else ["#b3b58c","#faf4d7","#d6d4af"]
    defs=linear("ssky",sky)+linear("sgarden",garden)+linear("swood",wood,"100%","0%")+linear("sfabric",fabric,"100%","0%")+linear("stable",["#927b51","#4f4932"] if night else ["#e9dbb6","#a99b68"])+radial("slamp","#ffce79",.62)+linear("slantern",["#b07a42","#fce6a0","#99602b"],"100%","0%")
    # Garden seen through one continuous shelter: roof, support posts and
    # curtain panels follow the same structure in day and night.
    b=rect(LEFT,0,W,H,"url(#ssky)")
    b+=path(f"M{LEFT} 49Q-620 28 -456 43T-123 45T195 44T480 39T821 48T{RIGHT} 42V82H{LEFT}Z","url(#sgarden)")
    rng=random.Random(711)
    for x in range(-780,1170,18):
        height=rng.uniform(3,9)
        b+=ellipse(x,46,rng.uniform(10,18),height,garden[0],opacity=.35)
    b+=rect(LEFT,49,W,33,"url(#stable)")
    b+=rect(LEFT,49,W,1,"#d8bd82" if night else "#f2e7c9",opacity=.7)
    # Broad timber rails and roof beams: no cropped wooden beam at old border.
    b+=rect(LEFT,0,W,19,"#223b22" if night else "#73834a")
    for i,x in enumerate(range(-810,1210,44)):
        b+=path(f"M{x} 0L{x+25} 23L{x+34} 23L{x+9} 0Z","url(#swood)",opacity=.95)
    # Continue the original schach artwork with varied rotations. Clip only
    # the roof itself, never feather or mask the complete scene.
    old=art("sukkos",True)
    use_defs="".join(ET.tostring(e,encoding="unicode") for e in old[0] if e.get("id") in {"leaf","leaf2","roofleaf","light","glass","brass"})
    # Prefix all borrowed IDs to avoid collisions with the daytime ritual drawing.
    for id in ("leaf2","leaf","roofleaf","light","glass","brass"):
        use_defs=use_defs.replace(f'id="{id}"',f'id="roof-{id}"').replace(f'url(#{id})',f'url(#roof-{id})')
    defs+=use_defs+'<clipPath id="roofBand"><rect x="-780" y="0" width="1950" height="24"/></clipPath>'
    b+='<g clip-path="url(#roofBand)">'
    for row in range(2):
        for x in range(-820+row*18,1230,37):
            y=3+row*9+rng.uniform(-3,3)
            b+=f'<use xlink:href="#roof-roofleaf" transform="translate({x} {y:.1f}) rotate({rng.uniform(-29,29):.1f}) scale({rng.uniform(.64,.93):.2f})" opacity="{.75 if night else .94}"/>'
    b+='</g>'
    if night:b+=rect(LEFT,0,W,20,"#182f23",opacity=.23)
    b+=rect(LEFT,18,W,6,"url(#swood)")+rect(LEFT,19,W,1,"#e0b57a",opacity=.52)
    for x in (-650,-320,20,370,700,1040):
        b+=rect(x-3,21,7,61,"url(#swood)",rx=.9)
        b+=path(f"M{x+3} 23q25 -4 57 0q-12 8 -12 27q0 14 10 31h-55Z","url(#sfabric)",opacity=.88)
        b+=path(f"M{x+15} 25Q{x+11} 43 {x+13} 50T{x+19} 81",stroke="#4a5139" if night else "#afa581",stroke_width=.8,opacity=.5)
        b+=path(f"M{x+4} 50q16 5 43 0",stroke="#b99b5b",stroke_width=1.5)
    if night:
        b+=ellipse(195,32,96,61,"url(#slamp)")
        lamp="".join(ET.tostring(e,encoding="unicode") for e in list(old[1])[35:])
        for id in ("light","glass","brass"):
            lamp=lamp.replace(f'url(#{id})',f'url(#roof-{id})')
        b+=path("M195 0V11",stroke="#b88c50",stroke_width=1.1)
        b+=f'<g transform="translate(-18.6 -6) scale(.913)">{lamp}</g>'
        b+=path("M20 25Q98 48 146 25M244 25Q294 48 370 25",stroke="#4b442e",stroke_width=.8)
        for x,y in [(44,31),(70,35),(98,34),(124,29),(266,29),(294,35),(322,35),(348,31)]:
            b+=ellipse(x,y,4,4,"url(#slamp)")+ellipse(x,y,1.3,1.7,"#fff0bb")
        # Same ritual objects remain as a quiet detail on the table at night.
        b+=embed("sukkos",False,146,38,98,43,opacity=.77)
    else:
        b+=ellipse(195,53,92,44,"url(#slamp)",opacity=.35)
        b+=embed("sukkos",False,118,8,154,71)
    return svg(defs,b)

def chanukah(night):
    wall=["#17263f","#293c60","#3e4a69"] if night else ["#9eb8d6","#dae6f1","#c4d1e2"]
    trim="#7182a1" if night else "#8fa8c6"
    defs=linear("cwall",wall)+linear("csill",["#68778d","#35445d","#1f2a42"] if night else ["#eff3f3","#b9cadc","#8da6c3"])+radial("cglow","#ffcc76",.54 if night else .18)
    b=rect(LEFT,0,W,H,"url(#cwall)")
    # Long stone courses and rail connect the window to its surrounding room.
    for y in (8,24,40,56,71):
        b+=path(f"M{LEFT} {y}H{RIGHT}",stroke=trim,stroke_width=.65,opacity=.32)
        for x in range(-820+(29 if y%2 else 0),1200,58):
            if 111<x<279:continue
            b+=path(f"M{x} {y-16}v16",stroke=trim,stroke_width=.5,opacity=.24)
    b+=path("M137 70V31Q137 3 195 3Q253 3 253 31V70Z","#496182" if night else "#94b1d2",stroke=trim,stroke_width=2)
    b+=rect(LEFT,71,W,11,"url(#csill)")
    b+=path(f"M{LEFT} 71H{RIGHT}",stroke="#b4c2d3" if night else "#eff6fb",stroke_width=1.1,opacity=.7)
    b+=ellipse(195,40,93,54,"url(#cglow)")
    b+=ellipse(86,70,19,3,"#202537",opacity=.2)
    b+=rect(68,65,37,5,"#9b783f" if night else "#718aa8",rx=1,stroke=trim,stroke_width=.45)
    b+=rect(70,66,33,2.8,"#e2d4b7",rx=.4)
    b+=rect(68,64,37,1.3,"#c6a770" if night else "#5476a4",rx=.4)
    b+=ellipse(303,70,12,2.4,"#202537",opacity=.23)
    b+=path("M299 46H307V51Q316 54 313 63Q311 70 303 70Q295 70 293 63Q290 54 299 51Z","#c09249" if night else "#bca879",stroke="#a47e47",stroke_width=.6)
    b+=ellipse(303,46,4.6,1.6,"#966c36")
    b+=path("M297 56Q294 60 298 65",stroke="#f7dda0",stroke_width=1.4,opacity=.7)
    b+=rect(299,43,8,3.5,"#b49161",rx=.6)
    
    # Original nine-branched lamp, day unlit / night glowing, coins,
    # and the blue window are kept at their established proportions.
    b+=embed("chanukah",night,112,-1,166,85,drop=(1,2))
    return svg(defs,b)

def wood(night):
    palette=["#271811","#5e3925","#835335","#4a2a1a"] if night else ["#a9703d","#d2a367","#edca93","#b7834c"]
    right=["#3b2217","#74452c","#94603b"] if night else ["#9d632e","#c1894d","#e5b77a"]
    grain="#422719" if night else "#89542d";shine="#d4a176" if night else "#ffe2ae"
    joint="M195 0V15H213V30H195V46H213V62H195V82"
    leftp="M-780 0H195V15H213V30H195V46H213V62H195V82H-780Z"
    rightp="M195 0H1170V82H195V62H213V46H195V30H213V15H195Z"
    defs=linear("woodl",palette,"55%","100%")+linear("woodr",right,"65%","100%")+f'<clipPath id="leftwood">{path(leftp,"white")}</clipPath><clipPath id="rightwood">{path(rightp,"white")}</clipPath>'
    b=path(leftp,"url(#woodl)")+path(rightp,"url(#woodr)")
    rng=random.Random(6821)
    b+='<g clip-path="url(#leftwood)">'
    for i in range(47):
        y=-25+i*2.8
        d=f"M-800 {y:.1f}"
        for k,x in enumerate(range(-680,260,112)):
            y2=y+6*math.sin(i*.23+k*.7)+rng.uniform(-1.8,1.8)
            d+=f" Q{x-58} {y2+3*math.sin(k+i):.1f} {x} {y2:.1f}"
        b+=path(d,stroke=shine if i%6==0 else grain,stroke_width=1 if i%6==0 else .5,opacity=.35 if i%6==0 else .5)
    for x,y,scale,rot in [(114,40,1,-8),(-160,21,.75,5),(-510,60,.8,-9)]:
        b+=f'<g transform="translate({x} {y}) rotate({rot}) scale({scale})">'
        for i in range(9):
            b+=ellipse(0,0,7+i*4.8,1.4+i*1.85,"none",stroke=shine if i%3==0 else grain,stroke_width=.65,opacity=.57)
        b+=ellipse(0,0,4,1.2,grain,opacity=.8)+'</g>'
    b+='</g><g clip-path="url(#rightwood)">'
    # End-grain growth rings curve outward with the grain instead of
    # repeating a small square of wood texture.
    for i in range(65):
        x=180+i*17
        b+=path(f"M{x-18} -18Q{x+15} 24 {x-4} 48T{x+19} 108",stroke=shine if i%5==0 else grain,stroke_width=.72 if i%5==0 else .54,opacity=.34 if i%5==0 else .48)
        if i%3==0:b+=path(f"M{x-13} -10Q{x+20} 28 {x+1} 52T{x+24} 98",stroke=grain,stroke_width=.35,opacity=.22)
    b+='</g>'+path(joint,stroke="#3b251a" if night else "#75482a",stroke_width=2.2,stroke_linejoin="round")+path(joint,stroke=shine,stroke_width=.7,transform="translate(-1.1 -.7)",opacity=.8)
    return svg(defs,b)

def fabric(night):
    base=["#10274a","#284b80","#123263","#335e95"] if night else ["#bdb09c","#f7f1df","#ded2b8","#fff8e8"]
    defs=linear("fcloth",base)+linear("fgold",["#8e6029","#f8dfa1","#bd8e4c","#fff2bf","#a87533"],"100%","0%")+linear("fhem",["#dbcda9","#fbefd2","#b7a07a"] if not night else ["#0e2344","#426b9d","#1b3c64"])
    b=rect(LEFT,0,W,H,"url(#fcloth)")
    rng=random.Random(31)
    for x in range(-800,1190,9):
        w=rng.uniform(2,7);bend=rng.uniform(-5,8)
        b+=path(f"M{x} -4Q{x+bend:.2f} 23 {x-3} 42T{x+4} 86",stroke="#96b7de" if night and x%4==0 else "#0e2449" if night else "#fffdf3" if x%3==0 else "#9c9078",stroke_width=f"{w:.1f}",opacity=.24 if night else .18)
    if not night:
        # Linen collar, gold stitching and midriff. The embroidery is a woven
        # continuous border, so naturally repeated at the same scale.
        neck="M156 -6Q160 26 195 27Q230 26 234 -6Z"
        b+=path(neck,"#302c28",stroke="#c7ad75",stroke_width=3)
        b+=path("M158 -3Q162 24 195 25Q228 24 232 -3",stroke="#fff5d8",stroke_width=1.4)
        b+=path("M155 -2Q158 30 195 31Q232 30 235 -2",stroke="#916d40",stroke_width=.85,stroke_dasharray="1.3 1.8")
        b+=path(f"M{LEFT} 55Q-170 51 195 55T{RIGHT} 55V77Q590 73 195 75T{LEFT} 77Z","url(#fhem)")
        b+=path(f"M{LEFT} 56Q-170 52 195 56T{RIGHT} 56",stroke="#9b784a",stroke_width=1)
        b+=path(f"M{LEFT} 75Q-170 71 195 74T{RIGHT} 75",stroke="#9b784a",stroke_width=1)
        for i,x in enumerate(range(-780,1171,11)):
            y=65+1.4*math.cos((x-195)/220)
            c=["#96535a","#41658c","#b48a4f","#786094"][i%4]
            b+=path(f"M{x} {y-5:.2f}l5 5 -5 5 -5 -5Z",c,stroke="#8d734b",stroke_width=.7)
            b+=path(f"M{x} {y-2.7:.2f}l2.7 2.7 -2.7 2.7 -2.7 -2.7Z","none",stroke="#ffefd2",stroke_width=.6)
    else:
        # The me'il ends in alternating bells and pomegranate motifs.
        b+=path(f"M{LEFT} 53q165 3 325 0t325 0t325 0t325 0t325 0t325 0v29H{LEFT}Z","#101c30")
        b+=path(f"M{LEFT} 52Q-400 56 195 52T{RIGHT} 52",stroke="#94b5dd",stroke_width=1.1)
        for i,x in enumerate(range(-775,1175,13)):
            y=55+.9*math.sin(x*.07)
            b+=path(f"M{x} {y-2:.2f}v4",stroke="#d3ad71",stroke_width=.8)
            if i%2==0:
                b+=path(f"M{x-1.8} {y+3:.2f}Q{x-5} {y+5:.2f} {x-4} {y+11:.2f}L{x-6} {y+14:.2f}Q{x} {y+17:.2f} {x+6} {y+14:.2f}L{x+4} {y+11:.2f}Q{x+5} {y+5:.2f} {x+1.8} {y+3:.2f}Z","url(#fgold)",stroke="#a67438",stroke_width=.45)
                b+=ellipse(x,y+16,1.1,.9,"#f6d58c")
            else:
                c=["#a44a62","#7a518b","#426a9b"][(i//2)%3]
                b+=path(f"M{x-2} {y+3:.2f}l-2 -2 4 1 4 -1 -2 2Q{x+8} {y+6:.2f} {x+4} {y+13:.2f}Q{x} {y+18:.2f} {x-4} {y+13:.2f}Q{x-8} {y+6:.2f} {x-2} {y+3:.2f}Z",c,stroke="#ceb68c",stroke_width=.45)
                b+=path(f"M{x} {y+4:.2f}q-2 6 0 11",stroke="#eac5b6",stroke_width=.45,opacity=.65)
    return svg(defs,b)

def choshen(night):
    defs=linear("jlinen",["#261e3e","#48395c","#192f45"] if night else ["#cab4d3","#f5e9d9","#bccee2"])+linear("jgold",["#9a6838","#f8e0ad","#c08a44","#fae9bf","#92713e"],"100%","0%")+radial("jshine","#fff0cc",.35)
    b=rect(LEFT,0,W,H,"url(#jlinen)")
    # Woven threads make the field feel material instead of a flat rainbow.
    for x in range(-780,1171,12):
        b+=path(f"M{x} -2q8 29 -2 48t4 40",stroke="#c5acd6" if night else "#fff8eb",stroke_width=1.3,opacity=.23)
    for y in range(3,82,4):
        b+=path(f"M{LEFT} {y}H{RIGHT}",stroke="#161629" if night else "#917ba0",stroke_width=.35,opacity=.18)
    b+=ellipse(195,40,102,44,"url(#jshine)")
    # Two continuous braided chains connect to the central breastplate,
    # instead of abruptly terminating at the tiny original illustration.
    for d in ("M91 -5Q135 5 163 22","M299 -5Q255 5 227 22","M163 60Q137 68 115 82","M227 60Q253 68 275 82"):
        b+=path(d,stroke="#795937",stroke_width=3.4,stroke_linecap="round")
        b+=path(d,stroke="url(#jgold)",stroke_width=2.3,stroke_linecap="round")
        b+=path(d,stroke="#fff0cb",stroke_width=.7,stroke_dasharray="1 2.8",opacity=.9)
    b+=embed("choshen",night,116,1,158,78,keep=(0,2))
    # Subtle facet sparkle; no flashing animation.
    for x,y,z in [(181.2,13.6,2.8),(209,29.5,2.3),(195,47,2.1)]:
        b+=path(f"M{x} {y-z}L{x+.55} {y-.55}L{x+z} {y}L{x+.55} {y+.55}L{x} {y+z}L{x-.55} {y+.55}L{x-z} {y}L{x-.55} {y-.55}Z","#fff8dc",opacity=.9)
    return svg(defs,b)

def metals(night):
    defs=linear("pbase",["#241f2a","#433b3d","#26252c"] if night else ["#e4d7bd","#c6b69d","#f1e4c8"])
    for id,stops in [
        ("pcopper",["#82452e","#de9875","#874831","#f3b699","#b76d4c"]),
        ("psilver",["#737883","#e5e9e7","#a4aab4","#faf7ef","#777c86"]),
        ("pgold",["#916329","#e3b75e","#b18534","#fff0ba","#b78637"]),
    ]:
        defs+=linear(id,stops,"2%","100%")
    defs+=radial("pglint","#fff5df",.55)
    b=rect(LEFT,0,W,H,"url(#pbase)")
    # Three sculptural continuous brushed ribbons. Each undulates through
    # the same wide composition, with no copy/pasted central metal object.
    for i,(id,y,amp,h) in enumerate([("pcopper",5,9,29),("psilver",25,12,30),("pgold",45,13,31)]):
        def wave(x):
            return y+amp*math.sin((x-80+i*80)/130)+4*math.sin((x+80)/65)
        xs=list(range(-800,1201,24))
        top=[(x,wave(x)) for x in xs]
        def route(points):return " ".join(f"{x:.1f} {v:.1f}" for x,v in points)
        shape="M"+route(top)+"L"+route([(x,v+h) for x,v in reversed(top)])+"Z"
        b+=path(shape,"#211b22",transform="translate(0 3)",opacity=.28)
        b+=path(shape,f"url(#{id})",stroke="#3b3030",stroke_width=.45)
        for k in range(1,17):
            z=k*h/17
            b+=path("M"+route([(x,v+z+.33*math.sin((x+k*9)/34)) for x,v in top]),stroke="#fff5df" if k%4==0 else "#503b33",stroke_width=.36,opacity=.28 if k%4==0 else .18)
        b+=path("M"+route([(x,v+1.2) for x,v in top]),stroke="#fff2d5",stroke_width=.75,opacity=.68)
        b+=path("M"+route([(x,v+h*.28) for x,v in top]),stroke="#fff8e7",stroke_width=1.5,opacity=.34)
        b+=path("M"+route([(x,v+h*.74) for x,v in top]),stroke="#503b33",stroke_width=1.6,opacity=.19)
    if night:b+=rect(LEFT,0,W,H,"#1c1926",opacity=.17)
    b+=ellipse(205,34,58,29,"url(#pglint)",opacity=.22)
    return svg(defs,b)

def main():
    themes={"chagim":{"apple-honey":apple,"matza":matza,"sukkos":sukkos,"chanukah":chanukah},"mishkan":{"atzei-shittim":wood,"bigdei-kehunah":fabric,"choshen":choshen,"precious-metals":metals}}
    for group, items in themes.items():
        out=ROOT/"public/themes"/group;out.mkdir(parents=True,exist_ok=True)
        for slug,fn in items.items():
            for mode in ("day","night"):
                data=finish(slug, mode=="night", fn(mode=="night"))
                ET.fromstring(data)
                (out/f"{slug}-{mode}.svg").write_text(data)

if __name__=="__main__":
    main()

