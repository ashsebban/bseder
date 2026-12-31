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
const E={o:t=>1-(1-t)**3,i:t=>t*t,io:t=>t<.5?2*t*t:1-2*(1-t)**2,b:t=>1+2.9*(t-1)**3+1.9*(t-1)**2},at=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a))),mix=(a,b,k)=>a+(b-a)*k;
// when each piece leaves the pile: slow at first so you see one thing get done, then it gets going
const gaps=[0,290,215,165,130,110,95,85,80],GO={};let s=700;ORDER.forEach((n,k)=>{s+=gaps[k];GO[n]=s});const FLY=330,last=s+FLY;[3,4,1].forEach((n,k)=>GO[n]=last-60+k*90);
const STOP=last+400,SOLVE=STOP+330,SHINE=SOLVE+HOLD,OUT=SHINE+520;window.LEN=SHINE+1150;window.T={last,STOP,SOLVE,SHINE,OUT};
window.frame=t=>{
 const beat=t>SHINE?Math.sin(at(t,SHINE,SHINE+420)*Math.PI)*.07:0,z=Z*(1+beat);
 $('#star').setAttribute('transform',`translate(100 100) scale(${z}) translate(-100 -100.5)`);
 // the plan: where everything goes
 const sl=at(t,420,660)*(1-at(t,SHINE,SHINE+200));document.querySelectorAll('.slot').forEach((e,i)=>{const go=D[i].loose?SOLVE-230:GO[i]-190,c=at(t,go,go+150)*(1-at(t,go+430,go+560));e.setAttribute('fill-opacity',.1+c*.5);e.setAttribute('stroke-opacity',.5+c*.5);e.setAttribute('stroke-width',1.3+c*1.1)});$('#slots').setAttribute('opacity',sl);
 P.forEach((p,i)=>{const d=D[i],h=[H[i][0],H[i][1]+4,H[i][2]],go=GO[i],fly=d.loose?460:FLY,k=at(t,go,go+fly),drop=at(t,i*11,i*11+290);
  let x,y,r,sx=1,sy=1,hue=0;
  // heap: they tumble in and settle
  const b=at(t,i*11+290,i*11+410);x=h[0];y=mix(h[1]-190,h[1],E.i(drop))-Math.sin(b*Math.PI)*7;r=h[2]+(1-drop)*120-Math.sin(b*Math.PI)*8;
  const hm=d.h||[0,0,0],nr=d.loose?NEAR:0,tx=d.x+hm[0]*nr,ty=d.y+hm[1]*nr,tr=hm[2]*nr;let turn=((tr-h[2]+540)%360)-180;
  if(k>0){const e=E.io(k);x=mix(h[0],tx,e);y=mix(h[1],ty,e)-Math.sin(e*Math.PI)*(d.loose?14:26);r=h[2]+turn*e;hue=at(k,.55,1);
   const l=t-go-fly;if(!d.loose&&l>0){const v=Math.exp(-l/70)*Math.cos(l/30)*.16;sx=1+v;sy=1-v}
   else if(!d.loose&&k<1){sx=sy=1+Math.sin(e*Math.PI)*.14}
   if(d.loose&&t>go+fly&&t<SOLVE){const f=(t-go-fly)/260;y+=Math.sin(f+i)*1.3;r+=Math.sin(f*.8+i)*2}}
  if(d.loose&&t>=SOLVE){const j=[3,4,1].indexOf(i),inn=E.b(at(t,SOLVE+j*50,SOLVE+j*50+230)),m=mix(NEAR,1,inn);x=d.x+hm[0]*m;y=d.y+hm[1]*m;r=hm[2]*m;hue=1}
  const con=E.b(at(t,SHINE-40,SHINE+260));sx*=1+con*.105;sy*=1+con*.105;const G=p.querySelector('.gl');if(G){G.setAttribute('opacity',1-at(t,SHINE+20,SHINE+260));G.firstChild.setAttribute('stroke',hue>.5?'#3A1A9C':'#fff')}
  p.setAttribute('transform',`translate(${x} ${y}) rotate(${r}) scale(${sx} ${sy}) translate(${-d.x} ${-d.y})`);p.querySelector('.hue').setAttribute('opacity',hue);p.querySelector('.dull').setAttribute('opacity',hue>=1?0:1);
  p.querySelector('.in').style.filter=!d.loose&&k>=1&&t<go+fly+190?`brightness(${1+.35*(1-at(t,go+fly,go+fly+190))})`:''});
 const q=at(t,SHINE,SHINE+560);$('#ring').setAttribute('r',mix(48,104,E.o(q)));$('#ring').setAttribute('opacity',q&&q<1?(1-q)*.8:0);
 const g=at(t,SHINE+60,SHINE+560);$('#gleam').setAttribute('transform',`translate(${mix(0,320,g)} 0)`);$('#gleam').setAttribute('opacity',g&&g<1?.28:0);
};frame(0);'''
js=js.replace('HOLD','620' if G else '300').replace('DATA',json.dumps(TR),1).replace('ORD,',json.dumps(order)+',',1).replace('HEAPS',json.dumps(HEAP)).replace('NEARV',str(NEAR)).replace('ZZ',str(Z),1)
open('cu3g.html' if G else 'cu3.html','w').write(f'<body style="margin:0;background:#DDE5F3;width:720px;height:720px;display:grid;place-items:center">{svg}<script>{js}</script>')
