from cu import *
# the pieces of Jewish life
GL=dict(candle='M12 10V21M8.5 21H15.5M12 2.500C14.500 5.500 14 8.500 12 8.500S9.500 5.500 12 2.500Z',book='M12 6.500C9 4.500 6 4.500 3 5.500V19C6 18 9 18 12 20C15 18 18 18 21 19V5.500C18 4.500 15 4.500 12 6.500ZM12 6.500V20',cup='M7 4H17L16 11C15.500 14 8.500 14 8 11ZM12 13.500V19.500M8 20H16',shul='M4 20V11L12 4L20 11V20ZM10 20V15H14V20',heart='M12 20C4 14 3 9 6 6.500C8.500 4.500 11 6 12 8C13 6 15.500 4.500 18 6.500C21 9 20 14 12 20Z',clock='M12 4A8 8 0 1 0 12 20A8 8 0 1 0 12 4M12 8V12L15 14',cal='M4 6H20V20H4ZM4 10.500H20M8 3V7.500M16 3V7.500',challah='M3 14C3 9 8 8 12 8S21 9 21 14C21 17.500 17 17.500 12 17.500S3 17.500 3 14ZM8 9L10 17M12 8L14.500 17M16.500 9L18.500 16',people='M8 11A3 3 0 1 0 8 5A3 3 0 1 0 8 11M16.500 11A2.800 2.800 0 1 0 16.500 5.400M2.500 20C2.500 14 13.500 14 13.500 20M16 14.500C19.500 14.500 21.500 17 21.500 20',tzedaka='M5 9.500H19V20H5ZM9 9.500V5H15V9.500M10 14H14',cart='M2.500 5H6L8 15.500H18L20.500 8H7M9 19.500V19.600M17 19.500V19.600',pot='M5 10H19V17C19 19 17.500 20 15.500 20H8.500C6.500 20 5 19 5 17ZM2 12H5M19 12H22M9 6.500V4M15 6.500V4')
PUT=['shul','heart','cart','book','people','challah','candle','cup','cal','clock','pot','tzedaka']
def glyph(i,t):
    r=-(t['h'][2] if t['h'] else 0);up=t['d'];return f'<g class="gl" transform="translate({t["x"]} {t["y"]}) rotate({r}) scale(.77) translate(-12 -12.500)"><path d="{GL[PUT[i]]}" fill="none" stroke="#3A1A9C" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round"/></g>'
Z=1.13
# when each tile lands: tap-tap, tap, tap-tap-tap... like a person, not a machine
land={6:280,7:390,8:600,9:710,10:820,11:1010,0:1220,2:1330,5:1440,1:1700,3:1980,4:2660}
back=''.join(f'<g class="p" data-i="{i}"><path d="{t["d"]}" fill="url(#g{i})" filter="url(#{"sh" if t["loose"] else "s2"})"/>{glyph(i,t)}</g>' for i,t in enumerate(TR))
svg=f'<svg width="640" viewBox="0 0 200 200">{base}<g clip-path="url(#tc)"><g id="star">{back}</g></g></svg>'
js='''
const D=DATA,L=LAND,NEAR=NEARV,Z=ZZ,P=[...document.querySelectorAll('.p')];
const at=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a))),mix=(a,b,k)=>a+(b-a)*k,E={l:t=>t,o:t=>1-(1-t)**3,i:t=>t*t,io:t=>t<.5?2*t*t:1-2*(1-t)**2};
const wob=(t,f,d)=>t<=0?0:Math.exp(-t/d)*Math.sin(t/f);
const kf=(t,K)=>{if(t<=K[0][0])return K[0][1];for(let n=1;n<K.length;n++)if(t<=K[n][0])return mix(K[n-1][1],K[n][1],E[K[n][2]||'io'](at(t,K[n-1][0],K[n][0])));return K.at(-1)[1]};
const FLY=190,IN=L[4],OUT=IN+430,FADE=OUT+520;window.LEN=FADE+700;window.T={IN,OUT,FADE};
window.frame=t=>{document.querySelector('#star').setAttribute('transform',`translate(100 100) scale(${Z}) translate(-100 -100.5)`);const pics=1-at(t,FADE,FADE+360);
 P.forEach((p,i)=>{const d=D[i],h=d.h||[0,0,0],n=d.loose?NEAR:0,hx=d.x+h[0]*n,hy=d.y+h[1]*n;let x=hx,y=hy,r=h[2]*n,s=1,sq=0,on=1;
  const a=Math.atan2(hy-100,hx-100),l=t-L[i];
  if(i===4){ // late. It hops in and clicks right into its spot. It fits! ...Pop. Oh well, it sits down next to it
   const S=IN-520;on=t>=S;const a1=at(t,S,S+260),a2=at(t,S+260,IN),bx=d.x+h[0],by=d.y+h[1];
   if(t<IN){x=t<S+260?mix(-22,12,a1):mix(12,bx,a2);y=mix(hy+4,by,at(t,S,IN))-Math.sin((t<S+260?a1:a2)*Math.PI)*(t<S+260?20:15);r=t<S+260?mix(-24,10,a1):mix(10,h[2],a2)}
   else if(t<OUT){x=bx;y=by;r=h[2];sq=wob(l,24,60)*.12;const k=at(t,OUT-110,OUT);s=1-k*.09}
   else{const k=E.o(at(t,OUT,OUT+300));x=mix(bx,hx,k);y=mix(by,hy,k)-Math.sin(at(t,OUT,OUT+300)*Math.PI)*13;r=mix(h[2],h[2]*NEAR,k);s=1+Math.sin(at(t,OUT,OUT+300)*Math.PI)*.14;sq=wob(t-OUT-300,28,70)*.13}
  }else if(i===3){ // slides in from the side and stops a little short
   on=l>-300;const k=E.o(at(l,-300,60));x=mix(hx+95,hx,k);r+=mix(120,0,k);
  }else if(i===1){ // tossed in, and lands crooked
   on=l>-FLY;const k=E.i(at(l,-FLY,0));x=mix(hx+30,hx,k);y=mix(hy-46,hy,k);s=mix(1.45,1,k);r+=mix(-90,0,k)+wob(l,44,120)*9;sq=wob(l,26,65)*.12;
  }else{ // placed by hand, from its own side
   on=l>-FLY;const k=E.i(at(l,-FLY,0));x=mix(hx+Math.cos(a)*16,hx,k);y=mix(hy+Math.sin(a)*16-14,hy,k);s=mix(1.42,1,k);r+=mix(i%2?18:-18,0,k);sq=wob(l,22,50)*.1}
  p.querySelector('.gl').setAttribute('opacity',pics);
  p.style.visibility=on?'visible':'hidden';p.setAttribute('transform',`translate(${x} ${y}) rotate(${r}) scale(${s*(1+sq)} ${s*(1-sq)}) translate(${-d.x} ${-d.y})`)});
};frame(0);'''
js=js.replace('DATA',json.dumps(TR),1).replace('LAND',json.dumps(land),1).replace('NEARV',str(NEAR)).replace('ZZ',str(Z),1)
open('cu8.html','w').write(f'<body style="margin:0;background:#DDE5F3;width:720px;height:720px;display:grid;place-items:center">{svg}<script>{js}</script>')
