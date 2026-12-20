"""Second-pass vector art direction. Called by the panorama generator.
Coordinates are in the same 1950 x 82 scene; only the central composition
changes between narrow and wide displays, through normal background cropping.
"""
from xml.etree import ElementTree as E
import math,random
NS='http://www.w3.org/2000/svg'
E.register_namespace('',NS)
E.register_namespace('xlink','http://www.w3.org/1999/xlink')
L,R,W,H=-780,1170,1950,82
Q=lambda s:E.fromstring(f'<g xmlns="{NS}" xmlns:xlink="http://www.w3.org/1999/xlink">{s}</g>')
def tag(e): return e.tag.split('}')[-1]
def fmt(x):return f'{x:.2f}'
def rect(x,y,w,h,f,**k):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{f}" '+attrs(k)+'/>'
def ell(x,y,a,b,f,**k):
    return f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{f}" '+attrs(k)+'/>'
def path(d,f='none',**k):
    return f'<path d="{d}" fill="{f}" '+attrs(k)+'/>'
def attrs(k):return ' '.join(f'{a.replace("_","-")}="{v}"' for a,v in k.items())
def line(x1,y1,x2,y2,c,w=.5,op=1):return path(f'M{x1} {y1}L{x2} {y2}',stroke=c,stroke_width=w,opacity=op)
def grad(id,colors,xy=('0%','0%','0%','100%')):
    a,b,c,d=xy
    stops=''.join(f'<stop offset="{i/(len(colors)-1):.3f}" stop-color="{v}"/>' for i,v in enumerate(colors))
    return f'<linearGradient id="{id}" x1="{a}" y1="{b}" x2="{c}" y2="{d}">{stops}</linearGradient>'
def glow(id,c,op=.65):
    return f'<radialGradient id="{id}"><stop offset="0" stop-color="{c}" stop-opacity="{op}"/><stop offset=".42" stop-color="{c}" stop-opacity="{op*.42}"/><stop offset="1" stop-color="{c}" stop-opacity="0"/></radialGradient>'
def pol(r,defs,s,extras=()):
    r[0].extend(Q(defs)); old=list(r)[1:]
    for e in old:r.remove(e)
    r.extend(Q(s));r.extend(extras)
    return r
def add(r,defs,s,index=None):
    r[0].extend(Q(defs))
    if index is None:r.extend(Q(s))
    else:
        for i,e in enumerate(Q(s)):r.insert(index+i,e)
def hero(r,x,y,w,h):
    e=next(e for e in r if tag(e)=='svg')
    for k,v in dict(x=x,y=y,width=w,height=h).items():e.set(k,str(v))
    return e
def vignette(id,c,op=.16):
    return f'<linearGradient id="{id}" x1="0%" x2="0%" y1="0%" y2="100%"><stop stop-color="{c}" stop-opacity="{op}"/><stop offset=".2" stop-color="{c}" stop-opacity="0"/><stop offset=".82" stop-color="{c}" stop-opacity="0"/><stop offset="1" stop-color="{c}" stop-opacity="{op}"/></linearGradient>'
def star(x,y,z,c):return path(f'M{x} {y-z}q.2 {z} {z} {z}q-{z} .2 -{z} {z}q-.2 -{z} -{z} -{z}q{z} -.2 {z} -{z}Z',c)
LEAF_DEF='<g id="finish-leaf"><path d="M0 0Q-6 -5 -9 -16Q4 -15 5 -7Q4 -2 0 0Z"/><path d="M0 0Q-2 -7 -7 -13" fill="none" stroke="#e7c37e" stroke-width=".35" opacity=".55"/></g>'
def leaf(x,y,ang,c,scale=1):
    return f'<use xlink:href="#finish-leaf" fill="{c}" transform="translate({x:.2f} {y:.2f}) rotate({ang:.2f}) scale({scale:.2f})"/>'
def harvest(r,n):
    h=hero(r,110,-9,170,97)
    # An actual orchard panorama beyond a long bay window, not generic wall
    # panels. Warm cherry wood, red apples and brushed golden honey.
    d=grad('fsky',['#322038','#6e4257','#bf745f'] if n else ['#e0b689','#ffe5b2','#f9d393'])+grad('fground',['#5f3b38','#322a28'] if n else ['#b69859','#806039'])+grad('fwood',['#6c3e35','#371f2b','#75473b','#2e1c26'] if n else ['#c69b70','#f2d4a4','#a96d49','#e2b789'])+grad('frunner',['#8d3750','#5c253b','#432236'] if n else ['#ba5155','#e77f6d','#a8414b'])+glow('fgold','#ffce83',.83 if n else .46)+vignette('fvig','#2d1725')
    b=rect(L,0,W,H,'url(#fsky)')
    b+=ell(222,15,47,36,'url(#fgold)')
    if n:
        b+=path('M225 5A10 10 0 1 0 237 17A9 9 0 0 1 225 5Z','#ffedb9')
        for x,y in [(122,8),(151,16),(267,7),(82,9),(333,17),(-60,9),(476,10)]:b+=star(x,y,1.4,'#f7ddb2')
    else:b+=ell(222,14,11,11,'#fff0bc')
    b+=path(f'M{L} 32Q-560 17 -360 29T0 28T195 35T410 25T790 31T{R} 26V48H{L}Z','#8a584e' if n else '#c69a66')
    b+=path(f'M{L} 41Q-250 20 60 38T510 35T{R} 36V51H{L}Z','url(#fground)')
    rng=random.Random(45)
    for x in range(-780,1190,26):
        y=38+rng.uniform(-4,4);sz=rng.uniform(5,10)
        b+=rect(x-1,y,2,12,'#553c30')
        for dx,dy,rr in [(-4,-1,.82),(3,-3,1),(6,1,.72),(-1,-5,.74)]:
            b+=ell(x+dx,y+dy,sz*rr,sz*.73*rr,('#68423e' if n else '#8a7948') if dx<0 else ('#765144' if n else '#aa984f'))
        for _ in range(4):
            b+=ell(x+rng.uniform(-5,6),y+rng.uniform(-6,3),.8,.9,'#cf7462' if n else '#c3513f',opacity=.88)
    # Glazing divisions and sill extend across all widths. Side margins are
    # rendered orchard, rather than rectangular background patches.
    for x in [-580,-205,78,312,600,980]:
        b+=rect(x,0,6,46,'url(#fwood)')+rect(x+1.2,0,1,46,'#edc39b',opacity=.35)
    b+=rect(L,44,W,5,'url(#fwood)')+line(L,45,R,45,'#f0d2a7',.8,.8)
    b+=rect(L,49,W,33,'url(#fwood)')
    b+=path(f'M{L} 69Q-310 62 195 60Q700 62 {R} 69V82H{L}Z','url(#frunner)')
    for y in (69,71,78,80):b+=path(f'M{L} {y}Q-250 {y-7} 195 {y-9}Q640 {y-7} {R} {y}',stroke='#e5bd83',stroke_width=.65,opacity=.66)
    b+=ell(195,46,103,47,'url(#fgold)')+ell(195,77,76,3,'#3d2525',opacity=.23)
    # Orchard branch in foreground (visible at the edges of narrow headers).
    for side in [-1,1]:
        x=195+side*109
        b+=path(f'M{x+side*32} -4Q{x+side*5} 3 {x-side*15} 23',stroke='#65392c' if n else '#88633f',stroke_width=2.2,stroke_linecap='round')
        for k in range(5):b+=leaf(x+side*(25-k*8),k*4-1,side*(40+k*8),'#996343' if n else ['#a08b44','#cd9554','#8e8043'][k%3],.75)
    return pol(r,d+LEAF_DEF,b,[h])
def pesach(r,n):
    h=hero(r,140,12,112,65)
    # Limestone arch, subtle gold tapestry and a linen-covered seder table.
    d=grad('pstone',['#362b2a','#6b4f3c','#876b51'] if n else ['#bda184','#ead8b6','#fff1d5'])+grad('pcloth',['#8d7358','#594635','#3f2f29'] if n else ['#fffaf0','#e4d3b6','#c6a985'])+grad('pbronze',['#7d4d2a','#e1be83','#ac7946','#f4ddab','#8c5c32'],('0%','0%','100%','0%'))+grad('pwindow',['#282439','#553f42','#b2784c'] if n else ['#8ea7b5','#ece0bf','#ffefce'])+glow('pambient','#ffd6a0',.62 if n else .35)
    b=rect(L,0,W,H,'url(#pstone)')
    # Large vaulted stone masonry; intentionally not a copy of the harvest window.
    for x in [-670,-355,-43,109,291,610,925]:
        w=172 if x!=109 else 172
        b+=path(f'M{x} 52V24Q{x} -4 {x+w/2} -4Q{x+w} -4 {x+w} 24V52Z','#6f5240' if n else '#bda384',stroke='#a78a63',stroke_width=1.1,opacity=.7)
        b+=path(f'M{x+5} 52V24Q{x+5} 1 {x+w/2} 1Q{x+w-5} 1 {x+w-5} 24V52Z','url(#pwindow)' if x==109 else 'url(#pstone)',stroke='#d4b387',stroke_width=.7)
        for y in (30,40,50):b+=line(x-13,y,x-2,y,'#8c7155',.5,.6)
    # Jerusalem rooftops seen in the central arched opening.
    for i,x in enumerate(range(116,277,13)):
        y=33+((i*11)%9)
        b+=rect(x,y,12,17,'#8d6752' if n else '#b49a7c')
        b+=rect(x+3,y+3,2.3,3,'#f6ce8e' if n and i%3==0 else '#6e635e',opacity=.8)
        if i%4==0:b+=path(f'M{x+3} {y}Q{x+7} {y-8} {x+11} {y}Z','#c0a58b' if not n else '#604c44')
    b+=path('M195 0V48M114 29H276',stroke='#ac875d',stroke_width=1.5)
    b+=rect(L,49,W,33,'url(#pcloth)')+line(L,49,R,49,'#f6dec0',1,.65)
    # Embroidered runner and cloth texture, gently following table perspective.
    b+=path(f'M{L} 73Q-280 66 195 61Q670 66 {R} 73V82H{L}Z','#765441' if n else '#f8e7cd')
    for y in [70,72,78,80]:
        b+=path(f'M{L} {y+3}Q-250 {y-5} 195 {y-8}Q650 {y-5} {R} {y+3}',stroke='#b48c58',stroke_width=.65,opacity=.75)
    b+=ell(195,45,116,50,'url(#pambient)')
    b+=ell(195,74,81,6,'#2b2019',opacity=.23)
    b+=path('M122 56Q170 49 267 57L274 74Q203 80 116 73Z','#c8a783' if n else '#fff2d7',stroke='#bd9768',stroke_width=.7)
    b+=path('M123 69Q195 76 267 69M122 71Q195 79 268 71',stroke='#9c7443',stroke_width=.65)
    # Seder plate: six distinct small symbolic settings around a shallow dish.
    b+='<g transform="translate(42 9) scale(.76 .88)">'
    b+=ell(115,67,35,10,'#291e19',opacity=.25)+ell(115,64,34,11,'url(#pbronze)',stroke='#b68f62',stroke_width=.7)
    b+=ell(115,63,29,8,'#ead9b9',stroke='#af8b58',stroke_width=.65)
    for x,y,c in [(97,62,'#827e3a'),(107,58,'#9b6544'),(122,58,'#f1d7a1'),(135,62,'#926544'),(124,67,'#a47948'),(107,67,'#66805a')]:
        b+=ell(x,y,5.4,2.5,c,stroke='#c9b389',stroke_width=.4)
        b+=ell(x-1.6,y-.8,2,.7,'#fff0cb',opacity=.42)
    b+='</g>'
    # Silver wine becher with wine visible, and open Haggadah.
    b+='<g transform="translate(-13 0)">'
    b+=ell(273,72,15,3,'#2e2019',opacity=.32)
    b+=path('M260 40L264 68Q273 72 282 68L286 40Z','url(#msilver)',stroke='#9f8c76',stroke_width=.75)
    b+=ell(273,40,13,3,'#e3d2b4',stroke='#8a7965',stroke_width=.65)+ell(273,40,10.6,2,'#792d3d')
    b+=path('M264 49Q273 51 282 49M265 52Q273 54 281 52M267 65Q273 66 279 65',stroke='#87715c',stroke_width=.65)
    b+='</g>'
    b+=path('M299 55Q315 50 331 56Q348 50 364 56L360 73Q345 68 331 71Q314 68 295 73Z','#9b7150')
    b+=path('M299 54Q314 49 331 55Q348 49 363 55L359 69Q344 65 331 68Q312 65 296 70Z','#f4e4c2',stroke='#bba076',stroke_width=.65)
    for k in range(4):b+=path(f'M303 {56+k*2.5}q12 -2 24 1M336 {56+k*2.5}q11 -2 22 0',stroke='#9c8465',stroke_width=.5)
    return pol(r,d,b,[h])
def hut(r,n):
    # Retain the carefully drawn palm roof, lantern, lulav and etrog. Add more
    # natural depth behind the openings and finish timber/drapery at scale.
    rng=random.Random(543)
    d=glow('samber','#ffd891',.78 if n else .43)+grad('shills',['#34594b','#1d4039'] if n else ['#88b9a0','#5a946c'])+grad('sfar',['#23465a','#55766b'] if n else ['#bbd9d7','#d9dfb5'])+grad('scloth2',['#e0cfa2','#806c50'] if n else ['#fff7d6','#c9b58b'])+vignette('svig','#18342b',.18)
    b=rect(L,0,W,49,'url(#sfar)')
    b+=path(f'M{L} 45Q-550 21 -340 38T-10 39T210 37T510 34T{R} 39V49H{L}Z','url(#shills)')
    for x in range(-760,1190,29):
        y=41+rng.uniform(-5,3);size=rng.uniform(4,8)
        b+=path(f'M{x-1} 48Q{x-2} {y+2} {x} {y-4}M{x} {y+1}l-5 -5M{x} {y+2}l5 -6',stroke='#304a39' if n else '#617a48',stroke_width=.8,opacity=.8)
        for j in range(6):
            dx=rng.uniform(-7,7);dy=rng.uniform(-5,3)
            b+=leaf(x+dx,y+dy,[-68,-35,35,65,95,-95][j],['#415f45','#607b55','#779167'][j%3] if n else ['#6e905a','#9db77c','#c0ce91'][j%3],rng.uniform(.28,.53))
    if n:
        for x,y in [(104,28),(132,25),(252,26),(286,31),(334,28),(-80,34),(506,27)]:b+=star(x,y,.9,'#f6d9a1')
    else:
        b+=ell(97,25,19,13,'url(#samber)')+ell(97,25,5.7,5.7,'#fff2be',opacity=.9)
    # Insert immediately after old background/hills, before table and roof.
    idx=next(i for i,e in enumerate(r) if tag(e)=='rect' and e.get('y')=='49')
    add(r,d+LEAF_DEF,b,idx)
    # Glints on schach beneath the rafters, natural hanging leaves crossing the
    # edge of the roof instead of a straight artificial seam.
    details=''
    for x in range(-770,1180,31):
        if 155<x<232:continue
        yy=19+rng.uniform(-2,2)
        details+=leaf(x,yy,160+rng.uniform(-23,23),'#5d7346' if n else '#9db06a',.52+rng.random()*.3)
    # Keep layers behind the centerpiece and lantern.
    idx=next(i for i,e in enumerate(r) if tag(e)=='g' and e.get('transform') and '913' in e.get('transform','')) if n else len(r)-1
    add(r,'',details,idx)
    # Small golden fabric bands and light pools anchor the objects to the table.
    for x in [-650,-320,20,370,700,1040]:
        add(r,'',path(f'M{x+5} 50Q{x+24} 55 {x+45} 50',stroke='#e1c589',stroke_width=.7,opacity=.85),len(r)-1)
    h=next(e for e in r if tag(e)=='svg')
    if n:
        h.set('x','137');h.set('width','116'); h.set('y','35');h.set('height','47');h.set('opacity','.89')
    else:
        h.set('x','109');h.set('width','172');h.set('y','5');h.set('height','76')
    return r
def lights(r,n):
    h=hero(r,105,-4,180,90)
    for e in list(h)[1:20 if n else 14]:h.remove(e)
    d=grad('couter',['#17263f','#344867','#273858'] if n else ['#8eaac9','#d3e2ec','#c1d3e3'])+grad('cglass',['#101b36','#263e65','#4e536d'] if n else ['#b0cbe0','#e4edf4','#f3e6c8'])+grad('cstone',['#26374e','#53647c','#2b405a'] if n else ['#9ab4ca','#e8edf0','#a0b6cc'])+grad('cedge',['#52657b','#25354f','#18273a'] if n else ['#edf5f6','#b9cfdb','#8eabc5'])+glow('clight','#ffd38a',.85 if n else .29)
    b=rect(L,0,W,H,'url(#couter)')
    # Long stone wall with inset arches in matching proportional rhythm.
    for y in range(6,71,13):
        b+=line(L,y,R,y,'#7d93ab' if n else '#92aac0',.52,.31)
        for x in range(-800+int(y%2)*25,1200,52):b+=line(x,y-13,x,y,'#758ca9',.4,.24)
    for x in [-640,-360,-80,104,308,590,870]:
        w=164 if x==104 else 144
        a=x+w/2
        b+=path(f'M{x} 72V31Q{x} 2 {a} 1Q{x+w} 2 {x+w} 31V72Z','url(#cstone)',stroke='#758ba7',stroke_width=1.2)
        b+=path(f'M{x+6} 72V31Q{x+6} 7 {a} 7Q{x+w-6} 7 {x+w-6} 31V72Z','url(#cglass)',stroke='#b0c4d3',stroke_width=.65)
        b+=path(f'M{a} 8V72M{x+7} 39H{x+w-7}',stroke='#8da6bc',stroke_width=1.1)
        if n:
            for i in range(3):b+=star(x+25+31*i,18+i*5,1.1,'#b9cae7')
            if x==104:b+=path('M248 10A7 7 0 1 0 256 20A6 6 0 0 1 248 10Z','#f4dfab')
        for i in range(5):
            xx=x+8+i*25
            b+=rect(xx,57+(i%3)*4,23,14,'#435774' if n else '#b1bdc4',opacity=.7)
            if n:b+=rect(xx+6,61+(i%3)*4,3,3,'#b69d78',opacity=.72)
        b+=line(x-2,70,x+w+2,70,'#c0d0dc',.9,.7)
    b+=rect(L,70,W,12,'url(#cedge)')+line(L,71,R,71,'#e4edf0',.9,.64)
    b+=ell(195,37,105,54,'url(#clight)')
    # Oil jug and coins: supporting objects with real volumes.
    b+=ell(302,71,14,3.2,'#1c2a41',opacity=.3)
    b+=path('M299 44H307V50Q318 55 314 64Q311 71 303 71Q293 71 291 63Q289 55 299 50Z','#b68a4f' if n else '#bfaa7b',stroke='#9b794e',stroke_width=.8)
    b+=path('M298 52Q293 58 297 65',stroke='#f7d99d',stroke_width=1.7,opacity=.68)
    b+=path('M309 52Q322 50 321 58Q320 63 313 64',stroke='#ad884b',stroke_width=2.4)
    b+=ell(303,44,4.6,1.6,'#936c35')+rect(299,41,8,3,'#c2a370',rx=.6)
    for i in range(6):b+=ell(78+i*4,69+(i%2)*1.4,3.6,1.3,'#e0b76b',stroke='#8e6e39',stroke_width=.55)
    return pol(r,d,b,[h])
def timber(r,n):
    # Give the existing interlocking shape the look of real polished boards:
    # varied warm highlights, end-grain pores, and recessed/beveled seam.
    d=grad('wfinish',['#d9a66b','#b97943','#f6cb8a','#a76736'] if not n else ['#784a33','#4a2b20','#9c6747','#382017'])+glow('wlight','#f6c78d',.4 if n else .55)
    r[0].extend(Q(d))
    # Retain the irregular growth-ring and long-grain strokes in their clips.
    for i in (1,2):
        r[i].set('fill','url(#wfinish)' if i==1 else r[i].get('fill'))
    left=r[3];right=r[4]
    rng=random.Random(132)
    for x in range(-750,190,16):
        for _ in range(2):
            y=rng.uniform(1,81)
            left.extend(Q(path(f'M{x} {y:.1f}q{rng.uniform(3,7):.1f} -1 {rng.uniform(9,15):.1f} 0',stroke='#5f3825' if n else '#754928',stroke_width=.35,opacity=.33)))
    for x in range(195,1170,14):
        for _ in range(2):
            y=rng.uniform(1,80)
            right.extend(Q(ell(x+rng.uniform(-3,3),y,.48,1.4,'#3b2119' if n else '#a16438',opacity=.3)))
    for x,y,rot in [(270,29,-12),(448,60,9),(760,15,-16)]:
        for j in range(10):
            rx=3+j*3.8; ry=2+j*5.3
            right.extend(Q(ell(x,y,rx,ry,'none',stroke='#42271c' if n else '#8f5b31',stroke_width=.54,opacity=.34,transform=f'rotate({rot} {x} {y})')))
        right.extend(Q(ell(x,y,2.5,3.4,'#4d2d1e' if n else '#ae7445',opacity=.62)))
    # Three-dimensional dovetail boundaries, instead of a harsh flat seam.
    seam='M195 0V15H213V30H195V46H213V62H195V82'
    add(r,'',path(seam,stroke='#4b2c1c',stroke_width=4,opacity=.42,transform='translate(1.6 1)')+path(seam,stroke='#efbe80' if n else '#ffe2aa',stroke_width=.8,opacity=.8,transform='translate(-1.4 -.5)')+path(seam,stroke='#412417',stroke_width=.95,opacity=.86))
    add(r,'',ell(195,25,150,68,'url(#wlight)',opacity=.24))
    return r
def garments(r,n):
    # Fine hand-woven threads and fold shadows. Eliminate the overly uniform
    # appearance while preserving the established collar / hem concept.
    d=grad('fnew',['#102651','#255080','#5079a6','#143460'] if n else ['#ae9b7f','#f8f0d9','#e3d2b0','#fff8e8'])+glow('fsoft','#789ed0' if n else '#fff6d9',.57)
    r[0].extend(Q(d));r[1].set('fill','url(#fnew)')
    b=''
    for y in range(2,82,3):b+=path(f'M{L} {y}Q-250 {y-1} 195 {y+1}T{R} {y}',stroke='#98b6d5' if n else '#9c8b71',stroke_width=.3,opacity=.18 if n else .23)
    b+=ell(195,26,180,55,'url(#fsoft)',opacity=.28)
    # The collar becomes a defined embroidered opening, with a subtly shaded
    # seam that feels sewn rather than like a cut out.
    if not n:
        b+=path('M147 -4Q149 34 195 35Q241 34 243 -4',stroke='#927346',stroke_width=1.0,opacity=.72)
        b+=path('M143 -4Q145 39 195 40Q245 39 247 -4',stroke='#b79c6b',stroke_width=.6,stroke_dasharray='1.4 2',opacity=.86)
        for k in range(7):b+=path(f'M{166+k*9} 37l3 3 -3 3 -3 -3Z','#b09156',opacity=.76)
    add(r,'',b,2)
    # Gold details catch real light on the lower robe.
    if n:
        b=path(f'M{L} 50Q-300 49 195 50T{R} 50',stroke='#d7ba7b',stroke_width=.65,opacity=.7)
        b+=path(f'M{L} 75Q-300 78 195 75T{R} 75',stroke='#9cb1c4',stroke_width=.65,opacity=.4)
        add(r,'',b)
    return r
def gems(r,n):
    # Make the breastplate the centerpiece. The patterned fabric pulls from
    # the gemstones without overwhelming them.
    h=hero(r,103,-2,184,86)
    d=grad('jfield',['#261e3d','#493652','#1c3550'] if n else ['#e2d1bd','#f6ecda','#c4bbd3'])+grad('jbraid',['#825532','#e0b66d','#fff0bd','#a66d38','#ecd5a3'],('0%','0%','100%','0%'))+glow('jgleam','#ffe4aa',.64 if n else .43)
    b=rect(L,0,W,H,'url(#jfield)')
    # Fine woven diagonal chevrons in the dark fabric, not rectangular seams.
    for x in range(-820,1210,12):
        b+=path(f'M{x} -5L{x+37} 40L{x} 86',stroke='#c39cc0' if n else '#a48f88',stroke_width=.45,opacity=.22)
        b+=path(f'M{x+6} -5L{x+43} 40L{x+6} 86',stroke='#85a9c5' if n else '#fdf6e1',stroke_width=.55,opacity=.28)
    for y in (19,23,59,63):
        b+=path(f'M{L} {y}Q-240 {y+5} 195 {y}T{R} {y}',stroke='#c3a66b',stroke_width=.65,opacity=.35)
    b+=ell(195,40,115,48,'url(#jgleam)')
    for a,bx in [(92,162),(298,228)]:
        dpath=f'M{a} -3Q{(a+bx)/2} 2 {bx} 18'
        b+=path(dpath,stroke='#70492c',stroke_width=3.6)
        b+=path(dpath,stroke='url(#jbraid)',stroke_width=2.4)
        b+=path(dpath,stroke='#fff0bc',stroke_width=.8,stroke_dasharray='1 2.5')
    for a,bx in [(162,112),(228,278)]:
        dp=f'M{a} 64Q{(a+bx)/2} 73 {bx} 82'
        b+=path(dp,stroke='#83552c',stroke_width=3.2)+path(dp,stroke='url(#jbraid)',stroke_width=2.2)+path(dp,stroke='#fbe5b1',stroke_width=.65,stroke_dasharray='1 2.5')
    return pol(r,d,b,[h])
def metal(r,n):
    # Polished metal surfaces use fine hammered facets, distinct materials
    # and highlights in the middle. Preserve the continuous flowing bands.
    d=glow('mshine','#fff5d7',.76 if n else .63)
    r[0].extend(Q(d))
    colors={'pcopper':['#51281d','#ad6747','#e4a283','#6e3828','#bc7a53'], 'psilver':['#353e50','#939ba9','#e6e8e9','#6c7789','#b6bbc7'], 'pgold':['#59401c','#ac863f','#ffdc83','#826129','#c5a05a']} if n else {'pcopper':['#995134','#efb295','#a45b40','#ffe0c7','#bd7651'],'psilver':['#858d9b','#eef5f7','#afbaca','#ffffff','#8290a1'],'pgold':['#9d7331','#f7d487','#cc9b46','#fff5c8','#cc9e40']}
    for e in r[0]:
        if e.get('id') in colors:
            for stop,col in zip(e,colors[e.get('id')]):stop.set('stop-color',col)
    rng=random.Random(918)
    b=''
    for i,(yy,amp,h) in enumerate([(5,9,29),(25,12,30),(45,13,31)]):
        # Warm copper, cool silver and actual gold remain visibly distinct.
        highlights=[]; shadows=[]
        for x in range(-775,1175,9):
            v=yy+amp*math.sin((x-80+i*80)/130)+4*math.sin((x+80)/65)
            y=v+h*.35+rng.uniform(-3,10)
            if 1<y<80:
                highlights.append(f'M{x} {y:.1f}q2 -1.8 5 -.3')
                shadows.append(f'M{x} {y+1:.1f}q2 -1.5 5 -.2')
        b+=path(''.join(highlights),stroke='#fff0dc',stroke_width=.45,opacity=.32)
        b+=path(''.join(shadows),stroke='#3c2c27',stroke_width=.34,opacity=.2)
    b+=ell(192,36,90,64,'url(#mshine)',opacity=.27)
    for x,y,z in [(155,21,1.8),(228,45,2.6),(193,65,2)]:b+=star(x,y,z,'#fff5db')
    add(r,'',b)
    return r
def finish(slug,night,data):
    r=E.fromstring(data)
    lookup={'apple-honey':harvest,'matza':pesach,'sukkos':hut,'chanukah':lights,'atzei-shittim':timber,'bigdei-kehunah':garments,'choshen':gems,'precious-metals':metal}
    return E.tostring(lookup[slug](r,night),encoding='unicode')
