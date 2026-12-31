from cu import *
Z=1.13
# when each tile lands: tap-tap, tap, tap-tap-tap... like a person, not a machine
land={6:300,7:390,8:590,9:680,10:770,11:940,0:1130,2:1220,5:1310,1:1560,3:1830,4:2560}
back=''.join(f'<g class="p" data-i="{i}"><path d="{t["d"]}" fill="url(#g{i})" filter="url(#{"sh" if t["loose"] else "s2"})"/></g>' for i,t in enumerate(TR))
svg=f'<svg width="640" viewBox="0 0 200 200">{base}<g clip-path="url(#tc)"><g id="star">{back}</g></g></svg>'
js='''
const D=DATA,L=LAND,NEAR=NEARV,Z=ZZ,P=[...document.querySelectorAll('.p')];
const at=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a))),mix=(a,b,k)=>a+(b-a)*k,E={l:t=>t,o:t=>1-(1-t)**3,i:t=>t*t,io:t=>t<.5?2*t*t:1-2*(1-t)**2};
const wob=(t,f,d)=>t<=0?0:Math.exp(-t/d)*Math.sin(t/f);
const kf=(t,K)=>{if(t<=K[0][0])return K[0][1];for(let n=1;n<K.length;n++)if(t<=K[n][0])return mix(K[n-1][1],K[n][1],E[K[n][2]||'io'](at(t,K[n-1][0],K[n][0])));return K.at(-1)[1]};
const FLY=190,BUMP=L[4],SHIMMY=BUMP+780;window.LEN=SHIMMY+640;window.T={BUMP,SHIMMY};
window.frame=t=>{
 // the late one bumps into the star, and the star scoots over a little
 const push=wob(t-BUMP,55,120)*5,b=wob(t-SHIMMY-150,44,110)*.045;
 document.querySelector('#star').setAttribute('transform',`translate(${100+push} ${100-Math.abs(wob(t-SHIMMY,60,170))*5}) rotate(${push*.7}) scale(${Z*(1-b)} ${Z*(1+b)}) translate(-100 -100.5)`);
 P.forEach((p,i)=>{const d=D[i],h=d.h||[0,0,0],n=d.loose?NEAR:0,hx=d.x+h[0]*n,hy=d.y+h[1]*n;let x=hx,y=hy,r=h[2]*n,s=1,sq=0,on=1;
  const a=Math.atan2(hy-100,hx-100),l=t-L[i];
  if(i===4){ // late. Everyone is done, and here it comes: two hops, bonk, and it sits down right there
   const S=BUMP-520;on=t>=S;const m1=at(t,S,S+260),m2=at(t,S+260,BUMP),bx=hx+h[0]*.42,by=hy+h[1]*.3;
   if(t<BUMP){x=t<S+260?mix(-22,14,m1):mix(14,bx,m2);y=mix(hy+4,by,at(t,S,BUMP))-Math.sin((t<S+260?m1:m2)*Math.PI)*(t<S+260?20:15);r+=t<S+260?mix(-30,10,m1):mix(10,h[2]*.6,m2);sq=wob(t-S-260,26,60)*.18}
   else{const k=E.o(at(l,0,240));x=mix(bx,hx,k);y=mix(by,hy,k)-Math.sin(at(l,0,240)*Math.PI)*7;r=mix(r+h[2]*(.6-n)*1,r,k)+wob(l-200,46,190)*14;sq=wob(l-10,24,70)*-.2}
  }else if(i===3){ // slides in from the side like it is on ice, goes a bit too far, and drifts back
   on=l>-300;const k=E.o(at(l,-300,60)),o=kf(l,[[60,0],[190,1],[420,0]]);x=mix(hx+95,hx,k)-o*7;y=hy+Math.sin(at(l,-300,60)*Math.PI)*3;r+=mix(150,0,k)-o*16;
  }else if(i===1){ // tossed in, and it spins down like a coin
   on=l>-FLY;const k=E.i(at(l,-FLY,0));x=mix(hx+30,hx,k);y=mix(hy-46,hy,k);s=mix(1.5,1,k);r+=mix(-120,0,k)+wob(l,52,250)*26;sq=wob(l,30,90)*.17;
  }else{ // placed by hand, from its own side
   on=l>-FLY;const k=E.i(at(l,-FLY,0));x=mix(hx+Math.cos(a)*16,hx,k);y=mix(hy+Math.sin(a)*16-14,hy,k);s=mix(1.42,1,k);r+=mix(i%2?18:-18,0,k);sq=wob(l,24,70)*.15}
  // neighbors feel it when one lands next to them
  if(on&&(i===4?t>BUMP:l>0))for(const j in L){const o=D[j],u=t-L[j];if(+j===i||u<=0||u>400)continue;const dx=x-o.x,dy=y-o.y,q=Math.hypot(dx,dy);if(q<44){const v=wob(u,26,70)*(1-q/60)*3.4;x+=dx/q*v;y+=dy/q*v;r+=v*(i%2?1.2:-1.2)}}
  // one cute try, all together: a hop toward their spots, a shimmy, and that will do
  if(d.loose){const v=t-SHIMMY-[0,0,0,55,110][i],m=E.o(at(v,0,140))*(1-E.io(at(v,140,330)));const f=i===3?.1:.3;x+=h[0]*m*f;y+=h[1]*m*f+Math.sin(at(v,0,300)*Math.PI)*(i===3?3:-4);r+=h[2]*m*.4+wob(v-120,38,120)*11}
  p.style.visibility=on?'visible':'hidden';p.setAttribute('transform',`translate(${x} ${y}) rotate(${r}) scale(${s*(1+sq)} ${s*(1-sq)}) translate(${-d.x} ${-d.y})`)});
};frame(0);'''
js=js.replace('DATA',json.dumps(TR),1).replace('LAND',json.dumps(land),1).replace('NEARV',str(NEAR)).replace('ZZ',str(Z),1)
open('cu7.html','w').write(f'<body style="margin:0;background:#DDE5F3;width:720px;height:720px;display:grid;place-items:center">{svg}<script>{js}</script>')
