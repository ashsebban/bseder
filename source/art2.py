import json
d=json.load(open('d-new.json'));T,P,C,F=d['T'],d['P'],d['C'],d['F'];K='#0E2B1A'
L,M,D='#62D36A','#3DB95A','#2C9F4C'   # light side, shade, crown
def body(i):  # one light, one shade, no gradients
    return f'<clipPath id="{i}bc"><path d="{F}"/></clipPath><path d="{C}" fill="{D}"/><path d="{F}" fill="{M}"/><g clip-path="url(#{i}bc)"><path d="{F}" transform="translate(-13 -15)" fill="{L}"/></g><path d="M35 113C39 99 46 89 56 82" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="8" stroke-linecap="round"/>'
def face(i,mouth='grin',lid=True):
    s=f'<ellipse cx="77" cy="114" rx="24" ry="28" fill="#fff"/><circle cx="84" cy="117" r="14.500" fill="{K}"/><circle cx="89" cy="111" r="4.800" fill="#fff"/>'
    if lid:s+=f'<clipPath id="{i}lc"><ellipse cx="77" cy="114" rx="24.500" ry="28.500"/></clipPath><g clip-path="url(#{i}lc)"><g transform="rotate(-5 77 114)"><rect x="40" y="60" width="80" height="41" fill="#4AC45F"/><rect x="40" y="98" width="80" height="6.500" fill="{K}"/></g></g>'
    s+=f'<ellipse cx="127" cy="109" rx="27.500" ry="33" fill="#fff"/><circle cx="133" cy="113" r="16.500" fill="{K}"/><circle cx="139" cy="106" r="5.500" fill="#fff"/><path d="M110 65C119 56.500 135 55.500 146 63" fill="none" stroke="{K}" stroke-width="9.500" stroke-linecap="round"/>'
    s+={'grin':f'<path d="M83 157C102 164 127 160 145 146.500C145.500 168 131 183 111.500 183C95 183 84 172 83 157Z" fill="#B8213F" stroke="{K}" stroke-width="7.500" stroke-linejoin="round"/><path d="M98 179C101 170 120 167 129 175C122 182.500 105 185 98 179Z" fill="#FF8593"/>','smirk':f'<path d="M85 161C99 173 128 169 143 150" fill="none" stroke="{K}" stroke-width="9.500" stroke-linecap="round"/>'}[mouth]
    return s
n=0
def rimon(size,mouth='grin',bg=('#FFCF4D','#FFB22E')):
    global n;n+=1;i=f'n{n}'
    return f'<svg width="{size}" viewBox="0 0 200 200"><defs><linearGradient id="{i}g" x2="0" y2="1"><stop stop-color="{bg[0]}"/><stop offset="1" stop-color="{bg[1]}"/></linearGradient></defs><path d="{T}" fill="url(#{i}g)"/><g transform="translate(13 5.500) scale(.87)">{body(i)}{face(i,mouth)}</g></svg>'
def mark(x,y,r,col='#3CC463',w=None):
    s=r/14
    return f'<g transform="translate({x} {y}) scale({s}) translate(-16 -25)"><g transform="translate(16 13.800) scale(.165) translate(-100 -66)" fill="{col}"><path d="{C}"/></g><circle cx="16" cy="25" r="14" fill="{col}"/><path d="M9.600 25.500L14.200 30.100L22.900 20.500" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></g>'
def bet(size,t=('#4A74F5','#2546D6'),r=20.5,x=61.5,y=107,col='#3DCB66',gap='#C9D8FF',side='#AFC6FF'):
    global n;n+=1;i=f'b{n}'
    return f'<svg width="{size}" viewBox="0 0 200 200"><defs><linearGradient id="{i}g" x2="0" y2="1"><stop stop-color="{t[0]}"/><stop offset="1" stop-color="{t[1]}"/></linearGradient></defs><path d="{T}" fill="url(#{i}g)"/><path d="{P["side"]}" fill="{side}"/><path d="{P["top"]+P["bottom"]}" fill="#fff"/><path d="{P["topGaps"]+P["bottomGaps"]}" fill="{gap}"/>{mark(x,y,r,col)}</svg>'
if __name__=='__main__':
    import re
    old=open('pomegranate-todos.html').read();defs=old[old.index('<svg width="0"'):old.index('</defs></svg>')+13]
    oldR=lambda z:f'<svg width="{z}" height="{z}" viewBox="0 0 200 200"><use href="#icon"/></svg>'
    oldB=lambda z:f'<svg width="{z}" height="{z}" viewBox="0 0 200 200"><use href="#logo"/><svg x="48" y="72.600" width="36" height="45" viewBox="0 0 32 40"><use href="#mk"/></svg></svg>'
    row=lambda n0,f:f'<div style="display:flex;gap:22px;align-items:end;margin-bottom:26px"><div style="width:90px;font:700 20px DejaVu Sans">{n0}</div>{f(270)}{f(100)}{f(62)}{f(40)}{f(24)}</div>'
    h=f'<body style="margin:0;background:#F4F6FB;color:#1c2a5a;width:1400px">{defs}<div style="padding:26px;display:grid;grid-template-columns:1fr 1fr">'+'<div>'+row('Before',oldR)+row('After',rimon)+row('Smirk',lambda z:rimon(z,'smirk'))+'</div><div>'+row('Before',oldB)+row('After',bet)+row('Yellow',lambda z:bet(z,col='#35C25F',gap='#D5DFF9',side='#FFD25A'))+'</div></div>'
    open('ref.html','w').write(h)
