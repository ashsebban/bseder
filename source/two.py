import re
src=open('/home/claude/bseder/src/features/logos/content/shapes.ts').read()
TILE=re.search(r'TILE = "([^"]+)"',src).group(1)
CH=re.findall(r'"(M[^"]+)"',re.search(r'CHECKS = \[(.*?)\];',src,re.S).group(1))
TB=re.findall(r'"(M[^"]+)"',re.search(r'TABLETS = \[(.*?)\];',src,re.S).group(1))
def grad(i,a,b,y0,y1): return f'<linearGradient id="{i}" x1="0" y1="{y0}" x2="0" y2="{y1}" gradientUnits="userSpaceOnUse"><stop stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'
def tile(k,a,b,body,defs=''):
    return f'<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><defs>{grad(k+"t",a,b,0,200)}<clipPath id="{k}c"><path d="{TILE}"/></clipPath><filter id="{k}s" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#0A2A22" flood-opacity=".3"/></filter>{defs}</defs><g clip-path="url(#{k}c)"><rect width="200" height="200" fill="url(#{k}t)"/>{body}</g></svg>'
def tick(cx,cy,s,c,w): return f'<path d="M{cx-9.5*s} {cy+.8*s}L{cx-2.6*s} {cy+7.6*s}L{cx+10*s} {cy-7.2*s}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
G1,G2='#17A77D','#075C46'
def bar(x,y,w,h,c): return f'<rect x="{x}" y="{y-h/2}" width="{w}" height="{h}" rx="{h/2}" fill="{c}"/>'
def lu(k,kind):
    d=grad(k+'st','#FFFDF5','#F0E3C8',30,172)+grad(k+'g','#2BD576','#0FA957',50,150)+grad(k+'o','#FFB02E','#F07A0A',60,150)
    tab=f'<g filter="url(#{k}s)">'+''.join(f'<path d="{x}" fill="url(#{k}st)"/>' for x in TB)+'</g>'
    side=f'<g transform="rotate(90 100 101)">{tab}</g>'.replace(k+'st',k+'sv');d+=f'<linearGradient id="{k}sv" x1="26" y1="0" x2="174" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="#FFFDF5"/><stop offset="1" stop-color="#F0E3C8"/></linearGradient>'
    L='#C2A976'
    if kind=='now': b=tab+bar(41.5,80,40,11,L)+bar(41.5,104,40,11,L)+bar(41.5,128,30,11,L)+f'<path d="M118.5 107L132.5 121.5L158.5 87" fill="none" stroke="url(#{k}o)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>'
    if kind=='ten': b=tab+''.join(bar(41.5+77*c,66+i*22,(40,34,40,30,38)[(i+c*2)%5],8.5,L) for c in(0,1) for i in range(5) if not(c==1 and i==4))+f'<circle cx="140" cy="150" r="24" fill="{G2}"/><circle cx="140" cy="150" r="19" fill="url(#{k}o)"/>'+tick(140,150,.95,'#fff',5.5)
    if kind=='rows': b=side+''.join(f'<circle cx="58" cy="{y}" r="17.5" fill="url(#{k}o)"/>'+tick(58,y,.9,'#fff',5.4)+bar(86,y,w,13,L) for y,w in((62.5,58),(139.5,46)))
    if kind=='next': b=side+f'<circle cx="58" cy="62.500" r="17.500" fill="url(#{k}o)"/>'+tick(58,62.5,.9,'#fff',5.4)+bar(86,62.5,58,13,L)+f'<circle cx="58" cy="139.500" r="14.500" fill="none" stroke="{L}" stroke-width="6"/>'+bar(86,139.5,46,13,L)
    if kind=='half': b=side+bar(46,51.5,84,12,L)+bar(46,74,58,12,L)+f'<path d="M72 141L91 160L128 118" fill="none" stroke="url(#{k}o)" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>'
    return tile(k,G1,G2,b,d)
def six(k,kind):
    d=grad(k+'n','#2A3A63','#141E3C',15,185)+grad(k+'g','#3BE07F','#12A854',112,186)
    CX,CY=105,149
    navy=lambda extra='':f'<g filter="url(#{k}s)"{extra}>'+''.join(f'<path d="{x}" fill="url(#{k}n)"/>' for i,x in enumerate(CH) if i!=3)+'</g>'
    def cut(r): return f'<mask id="{k}m"><rect width="200" height="200" fill="#fff"/><circle cx="{CX}" cy="{CY}" r="{r}" fill="#000"/></mask>'
    if kind=='now': b=navy()+f'<path d="{CH[3]}" fill="url(#{k}g)"/>'
    if kind=='ring': d+=cut(39);b=navy(f' mask="url(#{k}m)"')+f'<circle cx="{CX}" cy="{CY}" r="30" fill="none" stroke="url(#{k}g)" stroke-width="8"/>'+tick(CX,CY,1.5,f'url(#{k}g)',9.5)
    if kind=='badge': d+=cut(38);b=navy(f' mask="url(#{k}m)"')+f'<circle cx="{CX}" cy="{CY}" r="32" fill="url(#{k}g)"/>'+tick(CX,CY,1.7,'#fff',10)
    if kind=='out': d+=cut(39);b=navy(f' mask="url(#{k}m)"')+f'<path d="M{CX+17} {CY-24.800}A30 30 0 1 0 {CX+29.600} {CY-5}" fill="none" stroke="url(#{k}g)" stroke-width="8.500" stroke-linecap="round"/>'+f'<path d="M92 147L104 159L133 118" fill="none" stroke="url(#{k}g)" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>'
    if kind=='soft': d+=f'<mask id="{k}m"><rect width="200" height="200" fill="#fff"/><path d="{CH[3]}" fill="#000"/></mask>';b=f'<circle cx="107" cy="147" r="40" fill="#C9F5DA"/>'+navy()+f'<path d="{CH[3]}" fill="url(#{k}g)"/>'
    return tile(k,'#FFFFFF','#E3E8F5',b,d)
