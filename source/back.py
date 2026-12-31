import re
from two import TILE,CH,TB
R='/home/claude/bseder/src/features/logos/'
CSS=open(R+'logos.css').read();MK=open(R+'components/logo-mark.tsx').read()
B=re.search(r'const B = "([^"]+)"',MK).group(1);HOLES=re.findall(r'"(M[^"]+)"',re.search(r'const HOLES = \[(.*?)\];',MK).group(1))
def shade(i,a,b,y0=0,y1=200): return f'<linearGradient id="{i}" x1="0" y1="{y0}" x2="0" y2="{y1}" gradientUnits="userSpaceOnUse"><stop style="stop-color:{a}"/><stop offset="1" style="stop-color:{b}"/></linearGradient>'
def sh(k,d,c,o,dn=3): return f'<path d="{d}" transform="translate(0 {dn})" style="fill:{c}" opacity="{o}" filter="url(#{k}b)"/>'
ar=lambda x,y:f'transform-box:view-box;transform-origin:{x}px {y}px;'
def wrap(k,logo,t1,t2,defs,body,play): return f'<svg viewBox="0 0 200 200" data-logo="{logo}" {"data-play=true" if play else ""}><defs>{shade(k+"t",t1,t2)}<clipPath id="{k}c"><path d="{TILE}"/></clipPath><filter id="{k}b" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="3.6"/></filter>{defs}</defs><g clip-path="url(#{k}c)"><rect width="200" height="200" fill="url(#{k}t)"/>{body}</g></svg>'
def luchos(k,play=False):
    d=shade(k+'s','var(--stone-1)','var(--stone-2)',30,172)+shade(k+'l','#CDB888','#B9A170',76,132)+shade(k+'k','var(--tick-1)','var(--tick-2)',82,126)
    b=f'<circle class="logo-ring" cx="100" cy="104" r="62" fill="none" stroke="#FFFDF6" stroke-width="4" style="{ar(100,104)}"/><g class="logo-land" style="{ar(100,172)}"><g class="logo-turn" style="{ar(100,101)}">'
    for i,p in enumerate(TB):
        b+=f'<g class="logo-split" style="--x:{-3.6 if i else 3.6}px;--out:{5.5 if i else -5.5}px"><g class="{"nod" if i else ""}" style="{ar(138.5,172)}">{sh(k,p,"var(--shade)",.42)}<path d="{p}" fill="url(#{k}s)"/>'
        if i: b+=f'<path class="logo-tick" style="animation-delay:2.86s" pathLength="1" d="M118.5 107L132.5 121.5L158.5 87" fill="none" stroke="url(#{k}k)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>'
        else: b+=''.join(f'<rect class="logo-write" style="animation-delay:{2.43+j*.13}s;{ar(41.5,y)}" x="41.5" y="{y-5.2}" width="{30 if j==2 else 40}" height="10.4" rx="5.2" fill="url(#{k}l)"/>' for j,y in enumerate((80,104,128)))
        b+='</g></g>'
    b+='</g></g>'
    b+=f'<g class="logo-b" style="{ar(100,101)}">{sh(k,B,"var(--shade)",.42)}<path d="{B}" fill="url(#{k}s)"/>'+''.join(f'<path class="logo-hole" style="animation-delay:{.5+i*.09}s;{ar(92,72.5+i*57)}" d="{h}" fill="url(#{k}t)"/>' for i,h in enumerate(HOLES))+'</g>'
    return wrap(k,'luchos','var(--tile-1)','var(--tile-2)',d,b,play)
CX,CY,CR=107,147,37
def six(k,kind='soft',play=False):
    d=shade(k+'n','var(--check-1)','var(--check-2)',15,185)+shade(k+'g','var(--last-1)','var(--last-2)',118,186)
    b=''
    if kind!='pure': b+=f'<g class="spot" style="{ar(CX,CY)}">'+(f'<circle class="spot-ring" cx="{CX}" cy="{CY}" r="{CR-2.5}" fill="none" stroke="#B4BEDA" stroke-width="5" pathLength="1" stroke-dasharray="1.01 1.1" transform="rotate(-90 {CX} {CY})"/>' if play else '')+f'<circle class="spot-fill" style="{ar(CX,CY)}" cx="{CX}" cy="{CY}" r="{CR}" fill="#A9EFC4"/></g>'
    b+=f'<g class="logo-thump" style="{ar(100,98.5)}">'+''.join(f'<g class="logo-swing" style="animation-delay:{.08+i*.15}s;{ar(100,98.5)}">{sh(k,CH[n],"var(--shade,#0E1830)",.26,2.4)}<path d="{CH[n]}" fill="url(#{k}n)"/></g>' for i,n in enumerate((4,5,0,1,2)))+'</g>'
    b+=f'<circle class="logo-ring" cx="{CX}" cy="{CY}" r="{CR}" fill="none" stroke="#3BDB7E" stroke-width="5" style="{ar(CX,CY)}"/><g class="logo-stamp" style="{ar(105,146)}">{sh(k,CH[3],"var(--last-2)",.5)}<path d="{CH[3]}" fill="url(#{k}g)"/></g>'
    return wrap(k,'six-checks','var(--white-tile-1)','var(--white-tile-2)',d,b,play)
