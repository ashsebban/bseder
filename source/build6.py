import subprocess,re
subprocess.run('cp todo3.py todo4.py && python3 patch5.py && python3 todo4.py',shell=True,check=True,stdout=subprocess.DEVNULL)
from art2 import *
h=open('pomegranate-todos.html').read()
def rep(a,b,n=1):
    global h
    assert h.count(a)==n,(h.count(a),a[:90]);h=h.replace(a,b)
def cut(a,b,new):
    global h
    i=h.index(a);j=h.index(b,i);h=h[:i]+new+h[j:]
# the same flat Rimon everywhere
cut('<symbol id="icon"','</symbol>',f'<symbol id="icon" viewBox="0 0 200 200"><path d="{T}" fill="url(#gold)"/><g transform="translate(13 5.500) scale(.87)">{body("ic")}{face("ic")}</g>')
f=face('r-')
eyeL=f[:f.index('<ellipse cx="127"')];eyeR=f[f.index('<ellipse cx="127"'):f.index('<path d="M110 65')];brow=f[f.index('<path d="M110 65'):f.index('<path d="M83 157')]
white,pu=eyeL[:eyeL.index('<circle')],eyeL[eyeL.index('<circle'):eyeL.index('<clipPath')];lid=eyeL[eyeL.index('<clipPath'):].replace('<g transform="rotate','<g id="r-lid"><g transform="rotate').replace('</g></g>','</g></g></g>')
wr,pr=eyeR[:eyeR.index('<circle')],eyeR[eyeR.index('<circle'):]
old=h[h.index('<g id="r-pom"'):h.index('<g id="r-stars">')]
g=lambda i:re.search(r'<path id="r-%s"[^>]*/>'%i,old)[0]
b=body('r-');stroke=lambda x:re.sub(r'/>$',f' fill="none" stroke="{K}" stroke-width="9.500" stroke-linecap="round" stroke-linejoin="round"/>',x)
pom=f'<g id="r-pom" transform="translate(66 104) scale(.232) translate(-100 -129)">{b}<g id="r-blush" fill="#FF7E93"><ellipse cx="43" cy="150" rx="15" ry="10"/><ellipse cx="163" cy="146" rx="14" ry="10"/></g><ellipse id="r-press" cx="100" cy="132" rx="72" ry="62" fill="#fff" opacity="0"/><g id="r-open"><g id="r-eyel">{white}<g class="r-pu">{pu}</g>{lid}</g><g id="r-eyer">{wr}<g class="r-pu">{pr}</g></g></g>{stroke(g("ouch"))}<g id="r-brow">{brow}</g>{stroke(g("smile"))}{stroke(g("smirk"))}{stroke(g("woozy"))}{stroke(g("oops"))}{g("splat")}'
m=f[f.index('<path d="M83 157'):];pom+=m.replace('<path d="M83','<path id="r-grin" d="M83').replace('<path d="M98','<path id="r-tongue" d="M98')+'</g>'
h=h.replace(old,pom)
rep("S:3.7,f:'grin'","S:3.75,f:'grin'")
rep("function pose({on=1,x=0,y=0,S=1,sx=1,sy=1,r=0,f='smile',lid=0,blush=0,stars=0,lx=0,ly=0,bw=0,shut=0,hit=-1,smear=0,t=0}){","function pose({on=1,x=0,y=0,S=1,sx=1,sy=1,r=0,f='smile',lid=0,blush=0,stars=0,lx=0,ly=0,bw=0,shut=0,hit=-1,smear=0,t=0}){const near=1-at(S,1,3.3);x-=4.5*near;y+=3*near;if(lx>0)lx*=.3;")
# the ב: a bigger mark in a taller opening
def crown(c):return f'<g transform="translate(16 13.800) scale(.165) translate(-100 -66)" fill="{c}"><path d="{C}"/></g>'
h=re.sub(r'<g transform="translate\(16 13\.6\) scale\(\.158\) translate\(-100 -63\)" fill="(#\w+)"><path d="[^"]*"/></g>',lambda m:crown(m[1]),h)
rep('<svg x="48" y="72.600" width="36" height="45" viewBox="0 0 32 40">','<svg x="38.080" y="70.400" width="46.860" height="58.570" viewBox="0 0 32 40">')
rep('.mark .f{left:24%;top:36.300%;width:18%;height:22.500%}','.mark .f{left:19.040%;top:35.200%;width:23.430%;height:29.290%}')
cut('<circle id="q-ring"','<filter id="r-bl"','<circle id="q-ring" cx="61.500" cy="107" r="17.500" fill="#1B36A8" fill-opacity=".5" stroke="#fff" stroke-width="5.500"/><circle id="q-rip" cx="61.500" cy="107" r="20" fill="none" stroke="#9BE58A" stroke-width="4"/><g id="q-done"><g transform="translate(61.500 107) scale(1.464) translate(-16 -25)"><g id="q-cr">'+crown('#3CC463')+'</g><circle cx="16" cy="25" r="14" fill="#3CC463"/><path id="q-ck" pathLength="1" stroke-dasharray="1" d="M9.600 25.500L14.200 30.100L22.900 20.500" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></g></g>')
h=h.replace(',66,101',',61.5,107');rep("$('q-cr'),0,0,w[0],w[1],66,88)","$('q-cr'),0,0,w[0],w[1],16,14)")
rep('[1080,-52,9,1,1','[1080,-50,3.5,1,1');rep('[1120,-46,11,1.24,.74','[1120,-44,7,1.24,.74');rep('[1230,-24,-4,.95,1.06','[1230,-22,-7,.95,1.06')
h=h.replace('-64.4,105.3,','-64.4,111.5,');rep('-64.4,89,','-64.4,95,');rep('[.72,0,50.6,','[.72,0,63,');rep('[.78,0,58.6,','[.78,0,71,');rep(',51.7,73.7,',',51.7,67.5,');rep('[.74,0,-25,1],[.8,0,-25,1]','[.74,0,-31,1],[.8,0,-31,1]')
h=h.replace('M9.800 25.400L14.200 29.800L22.600 20.600','M9.600 25.500L14.200 30.100L22.900 20.500').replace('stroke-width="3.200"','stroke-width="3.500"')
for a,b in [('#4A82DE','#4A74F5'),('#2A5FBE','#2546D6'),('#B4CFFC','#AFC6FF'),('#CBDDFB','#C9D8FF'),('#FFD45E"/><stop offset="1" stop-color="#FF9F2B','#FFCF4D"/><stop offset="1" stop-color="#FFB22E')]:assert a in h,a;h=h.replace(a,b)
h=re.sub(r'<linearGradient id="(skin|crown)".*?</linearGradient>\n','',h,flags=re.S);h=re.sub(r'<symbol id="fruit".*?</symbol>\n','',h,flags=re.S)
assert 'url(#skin)' not in h and 'url(#crown)' not in h and '#fruit' not in h
open('pomegranate-todos.html','w').write(h)
