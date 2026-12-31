from cu import *
# the pieces of Jewish life
GL=dict(candle='M12 10V21M8.5 21H15.5M12 2.500C14.500 5.500 14 8.500 12 8.500S9.500 5.500 12 2.500Z',book='M12 6.500C9 4.500 6 4.500 3 5.500V19C6 18 9 18 12 20C15 18 18 18 21 19V5.500C18 4.500 15 4.500 12 6.500ZM12 6.500V20',cup='M7 4H17L16 11C15.500 14 8.500 14 8 11ZM12 13.500V19.500M8 20H16',shul='M4 20V11L12 4L20 11V20ZM10 20V15H14V20',heart='M12 20C4 14 3 9 6 6.500C8.500 4.500 11 6 12 8C13 6 15.500 4.500 18 6.500C21 9 20 14 12 20Z',clock='M12 4A8 8 0 1 0 12 20A8 8 0 1 0 12 4M12 8V12L15 14',cal='M4 6H20V20H4ZM4 10.500H20M8 3V7.500M16 3V7.500',challah='M3 14C3 9 8 8 12 8S21 9 21 14C21 17.500 17 17.500 12 17.500S3 17.500 3 14ZM8 9L10 17M12 8L14.500 17M16.500 9L18.500 16',people='M8 11A3 3 0 1 0 8 5A3 3 0 1 0 8 11M16.500 11A2.800 2.800 0 1 0 16.500 5.400M2.500 20C2.500 14 13.500 14 13.500 20M16 14.500C19.500 14.500 21.500 17 21.500 20',tzedaka='M5 9.500H19V20H5ZM9 9.500V5H15V9.500M10 14H14',cart='M2.500 5H6L8 15.500H18L20.500 8H7M9 19.500V19.600M17 19.500V19.600',pot='M5 10H19V17C19 19 17.500 20 15.500 20H8.500C6.500 20 5 19 5 17ZM2 12H5M19 12H22M9 6.500V4M15 6.500V4')
PUT=['shul','heart','cart','book','people','challah','candle','cup','cal','clock','pot','tzedaka']
def glyph(i,t):
    r=-(t['h'][2] if t['h'] else 0);up=t['d'];return f'<g class="gl" transform="translate({t["x"]} {t["y"]}) rotate({r}) scale(.64) translate(-12 -12)"><path d="{GL[PUT[i]]}" fill="none" stroke="#fff" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round"/></g>'
import sys;G=len(sys.argv)>1
Z=1.13
order=[6,11,7,10,8,9,0,5,2]  # from the middle out, then the points
pieces=''.join(f'<g class="p" data-i="{i}"><g class="in" filter="url(#{"sh" if t["loose"] else "s2"})"><path class="dull" d="{t["d"]}" fill="{["#A98DF0","#9C7DEB","#B49BF4"][i%3]}"/><path class="hue" d="{t["d"]}" fill="url(#g{i})"/>{glyph(i,t) if G else ""}</g></g>' for i,t in enumerate(TR))
slots=''.join(f'<path class="slot" d="{t["d"]}" transform="{tf(t,1) if t["loose"] else ""}" fill="#fff" fill-opacity=".1" stroke="#fff" stroke-opacity=".5" stroke-width="1.3"/>' for t in TR)
svg=f'<svg width="640" viewBox="0 0 200 200">{base}<g clip-path="url(#tc)"><g id="star"><g id="slots">{slots}</g><circle id="ring" cx="100" cy="100" r="50" fill="none" stroke="#fff" stroke-width="4"/>{pieces}</g><path id="gleam" d="M-60 -20H-20L-60 230H-100Z" fill="#fff" opacity="0"/></g></svg>'
js='''
const D=DATA,ORDER=ORD,H=HEAPS,NEAR=NEARV,Z=ZZ,$=s=>document.querySelector(s),P=[...document.querySelectorAll('.p')];
const E={l:t=>t,o:t=>1-(1-t)**3,i:t=>t*t,io:t=>t<.5?2*t*t:1-2*(1-t)**2,b:t=>1+2.9*(t-1)**3+1.9*(t-1)**2},at=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a))),mix=(a,b,k)=>a+(b-a)*k;
const kf=(t,L)=>{if(t<=L[0][0])return L[0][1];for(let n=1;n<L.length;n++)if(t<=L[n][0])return mix(L[n-1][1],L[n][1],E[L[n][2]||'io'](at(t,L[n-1][0],L[n][0])));return L.at(-1)[1]};
const gaps=[0,250,185,140,115,95,85,75,70],GO={},FLY=310;let s0=520;ORDER.forEach((n,k)=>{s0+=gaps[k];GO[n]=s0});const last=s0+FLY;[3,4,1].forEach((n,k)=>GO[n]=last-90+k*60);
// the three hard ones never make it. They push, slip a little, push harder. 0 is the logo, and it is the closest they ever get.
const S=last+200,REACH=(o)=>[[S+o,-1.32],[S+o+330,-.7,'o'],[S+o+470,-.86],[S+o+860,-.3,'o'],[S+o+1000,-.46],[S+o+1420,0,'o']],TRY={1:REACH(0),4:REACH(90),3:REACH(170)};
// how hard each one is pushing right now, 0 to 1
const PUSH=(t,o)=>{const u=t-S-o;return Math.max(.6*Math.sin(at(u,0,400)*Math.PI),.8*Math.sin(at(u,430,930)*Math.PI),kf(u,[[960,0],[1250,1,'o'],[1720,1],[2060,0]]))},OFF={1:0,4:90,3:170};
const END=S+1960;window.LEN=END+460;window.T={last,S,END};
window.frame=t=>{
 // the whole star leans in with them
 const all=(PUSH(t,0)+PUSH(t,90)+PUSH(t,170))/3,jx=Math.sin(t/12)*all*.45,jr=Math.sin(t/14)*all*.35;
 $('#star').setAttribute('transform',`translate(${100+jx} 100) rotate(${jr}) scale(${Z*(1-all*.018)}) translate(-100 -100.5)`);
 // the plan, and at the end the three empty spots light up once: we know where these go
 document.querySelectorAll('.slot').forEach((e,i)=>{const loose=D[i].loose,go=(GO[i]??0)-170,c=loose?0:at(t,go,go+140)*(1-at(t,go+400,go+520)),plan=at(t,380,600)*(1-(loose?at(t,END-150,END+250):at(t,last,last+260))),h=loose?PUSH(t,OFF[i]):0;e.setAttribute('fill-opacity',Math.max(plan*.1,c*.6,h*.3*plan));e.setAttribute('stroke-opacity',Math.max(plan*.5,c,h*.95*plan));e.setAttribute('stroke-width',1.3+Math.max(c,h)*1.1)});
 const pics=1-at(t,END-120,END+260);
 P.forEach((p,i)=>{const d=D[i],h=H[i],hm=d.h||[0,0,0];let x=d.x,y=d.y,r=0,sx=1,sy=1,hue=1,m=d.loose?kf(t,TRY[i]):1;
  let A=0,st=0;if(d.loose){const n=NEAR+(1-NEAR)*m,w=PUSH(t,OFF[i]);x+=hm[0]*n+Math.sin(t/9+i)*w*.55;y+=hm[1]*n+Math.cos(t/8+i)*w*.55;r=hm[2]*n+Math.sin(t/10+i*2)*w*1.6;A=Math.atan2(hm[1],hm[0])*180/Math.PI;st=w*.13}
  {const go=GO[i],fly=d.loose?420:FLY,k=at(t,go,go+fly),a=i*10,drop=at(t,a,a+260),b=at(t,a+260,a+370);
   if(k<1){const tx=x,ty=y,tr2=r,e=E.io(k),turn=((tr2-h[2]+540)%360)-180,hy=mix(h[1]-186,h[1]+4,E.i(drop))-Math.sin(b*Math.PI)*7;x=mix(h[0],tx,e);y=mix(hy,ty,e)-Math.sin(e*Math.PI)*(d.loose?12:24);r=h[2]+turn*e+(1-drop)*120-Math.sin(b*Math.PI)*8;sx=sy=1+Math.sin(e*Math.PI)*.12}
   hue=at(k,.55,1);const l=t-go-fly;if(!d.loose&&l>0){const v=Math.exp(-l/65)*Math.cos(l/28)*.15;sx=1+v;sy=1-v}
   p.querySelector('.in').style.filter=!d.loose&&l>0&&l<180?`brightness(${1.35-.35*l/180})`:''}
  p.setAttribute('transform',`translate(${x} ${y}) rotate(${A}) scale(${1+st} ${1-st*.6}) rotate(${r-A}) scale(${sx} ${sy}) translate(${-d.x} ${-d.y})`);p.querySelector('.hue').setAttribute('opacity',hue);p.querySelector('.dull').setAttribute('opacity',hue>=1?0:1);const g=p.querySelector('.gl');if(g){g.setAttribute('opacity',pics);g.firstChild.setAttribute('stroke',hue>.5?'#3A1A9C':'#fff')}});
 $('#ring').setAttribute('opacity',0);
};frame(0);'''
L=sys.argv[1]=='life';js=js.replace('LIFEV','true' if L else 'false').replace('DATA',json.dumps(TR),1).replace('ORD,',json.dumps(order)+',',1).replace('HEAPS',json.dumps(HEAP)).replace('NEARV',str(NEAR)).replace('ZZ',str(Z),1)
open('cu5.html','w').write(f'<body style="margin:0;background:#DDE5F3;width:720px;height:720px;display:grid;place-items:center">{svg}<script>{js}</script>')
