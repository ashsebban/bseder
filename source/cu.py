import re,json,random
S=open('/home/claude/bseder/src/features/logos/content/shapes.ts').read()
T=re.search(r'TILE = "(.*?)"',S)[1]
b=re.search(r'TRIANGLES[^=]*= \[(.*?)\n\];',S,re.S)[1];TR=[]
for m in re.finditer(r'\{ d: "([^"]+)", color: (\d), loose: (\w+), x: ([\d.]+), y: ([\d.]+)(?:, home: \{ x: ([-\d.]+), y: ([-\d.]+), turn: ([-\d.]+) \})?',b):
    TR.append(dict(d=m[1],c=min(int(m[2]),4),loose=m[3]=='true',x=float(m[4]),y=float(m[5]),h=[float(m[6]),float(m[7]),float(m[8])] if m[6] else None))
assert len(TR)==12 and sum(t['loose'] for t in TR)==3,(len(TR),)
COL=[('#7FE0FF','#36B7F5'),('#FF9C86','#FF6547'),('#7FF3CC','#2BD69D'),('#FFE27A','#FFB931'),('#FFFFFF','#DCD2FF')]
NEAR=.42 # how much closer the three loose ones sit than before
HEAP=[(38,158,24),(66,170,-50),(100,160,200),(132,171,75),(163,158,-20),(52,139,140),(83,146,10),(118,142,-95),(150,138,160),(30,176,95),(100,178,-10),(172,177,40)]
defs=''.join(f'<linearGradient id="g{i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="{t["y"]-13}" y2="{t["y"]+13}"><stop stop-color="{COL[t["c"]][0]}"/><stop offset="1" stop-color="{COL[t["c"]][1]}"/></linearGradient>' for i,t in enumerate(TR))
def tf(t,k):h=t['h'];return f'translate({t["x"]+h[0]*k} {t["y"]+h[1]*k}) rotate({h[2]*k}) translate({-t["x"]} {-t["y"]})'
slot=lambda t,o:f'<path d="{t["d"]}" transform="{tf(t,1)}" fill="#fff" opacity="{o}"/>'
base=f'<defs><linearGradient id="t" x2="0" y2="1"><stop stop-color="#8B5CFF"/><stop offset="1" stop-color="#4A1FD0"/></linearGradient>{defs}<filter id="sh" x="-40%" y="-40%" width="180%" height="200%"><feDropShadow dx="0" dy="3" stdDeviation="2.500" flood-color="#17045E" flood-opacity=".42"/></filter><filter id="s2" x="-40%" y="-40%" width="180%" height="200%"><feDropShadow dx="0" dy="1.500" stdDeviation="1.200" flood-color="#17045E" flood-opacity=".3"/></filter><clipPath id="tc"><path d="{T}"/></clipPath></defs><path d="{T}" fill="url(#t)"/>'
def still(size,near=NEAR,ghost=.13):
    return f'<svg width="{size}" viewBox="0 0 200 200">{base}'+''.join(slot(t,ghost) for t in TR if t['loose'] and ghost)+''.join(f'<path d="{t["d"]}" fill="url(#g{i})" filter="url(#{"sh" if t["loose"] else "s2"})" '+(f'transform="{tf(t,near)}"' if t['loose'] else '')+'/>' for i,t in enumerate(TR))+'</svg>'
if __name__=='__main__':
    row=lambda n,f:f'<div style="text-align:center"><div style="font:700 20px DejaVu Sans;margin-bottom:12px">{n}</div>{f(260)}<div style="display:flex;gap:16px;align-items:end;justify-content:center;margin-top:14px">{f(84)}{f(56)}{f(36)}</div></div>'
    open('cu-still.html','w').write('<body style="margin:0;background:#DDE5F3;color:#1c2a5a;width:1240px"><div style="padding:30px;display:flex;gap:36px">'+row('Now',lambda z:still(z,0,0))+row('Closer',lambda z:still(z,.42,0))+row('Closer, empty spots',lambda z:still(z,.36,.14))+row('Lighter spots',lambda z:still(z,.36,.2))+'</div>')
    print([(i,t['c'],t['loose'],t['x'],t['y'],t['h']) for i,t in enumerate(TR)])
