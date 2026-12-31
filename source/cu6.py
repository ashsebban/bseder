from cu import *
Z=1.13
# around the middle first, then the points. The three crooked ones come last
order=[6,7,8,9,10,11,0,2,5,1,3,4]
pieces=''.join(f'<g class="p"><path d="{t["d"]}" fill="url(#g{i})" filter="url(#{"sh" if t["loose"] else "s2"})"/></g>' for i,t in enumerate(TR))
svg=f'<svg width="640" viewBox="0 0 200 200">{base}<g clip-path="url(#tc)"><g id="star">{pieces}</g></g></svg>'
js='''
const D=DATA,ORDER=ORD,NEAR=NEARV,Z=ZZ,P=[...document.querySelectorAll('.p')];
const at=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a))),mix=(a,b,k)=>a+(b-a)*k,E={o:t=>1-(1-t)**3,i:t=>t*t,io:t=>t<.5?2*t*t:1-2*(1-t)**2};
const spring=(t,f,d)=>t<=0?0:1-Math.exp(-t/d)*Math.cos(t/f),wob=(t,f,d)=>t<=0?0:Math.exp(-t/d)*Math.sin(t/f);
const GO={};ORDER.forEach((n,k)=>GO[n]=120+k*105+(k>8?(k-8)*70:0));const LAST=GO[4],TRY={1:LAST+520,3:LAST+640,4:LAST+760},BOP=LAST+1260;window.LEN=BOP+620;window.T={LAST,BOP};
window.frame=t=>{const b=wob(t-BOP,48,130)*.05;document.querySelector('#star').setAttribute('transform',`translate(100 ${100-Math.abs(wob(t-BOP,48,130))*4}) scale(${Z*(1-b)} ${Z*(1+b)}) translate(-100 -100.5)`);
 P.forEach((p,i)=>{const d=D[i],h=d.h||[0,0,0],u=t-GO[i];if(u<0){p.setAttribute('opacity',0);return}p.setAttribute('opacity',Math.min(1,u/50));
  const n=d.loose?NEAR:0;let x=d.x+h[0]*n,y=d.y+h[1]*n,r=h[2]*n,k=E.i(at(u,0,130));
  // placed by hand: comes down onto the tile, a tiny squash, done. The crooked ones wobble a bit more, like a coin
  const s=mix(1.55,1,k),l=u-130,sq=wob(l,d.loose?30:24,d.loose?120:75)*(d.loose?.16:.13);y-=mix(16,0,k);r+=mix(i%2?16:-16,0,k)+(d.loose?wob(l,42,190)*15:0);
  // one cute try: a little hop toward its spot, a wiggle, and back. Close enough
  if(d.loose){const v=t-TRY[i],a=at(v,0,150),c=at(v,150,330),m=E.o(a)*(1-E.io(c));x+=h[0]*m*.34;y+=h[1]*m*.34-Math.sin(at(v,0,330)*Math.PI)*3;r+=h[2]*m*.45+wob(v-300,34,130)*8}
  p.setAttribute('transform',`translate(${x} ${y}) rotate(${r}) scale(${s*(1+sq)} ${s*(1-sq)}) translate(${-d.x} ${-d.y})`)});
};frame(0);'''
js=js.replace('DATA',json.dumps(TR),1).replace('ORD,',json.dumps(order)+',',1).replace('NEARV',str(NEAR)).replace('ZZ',str(Z),1)
open('cu6.html','w').write(f'<body style="margin:0;background:#DDE5F3;width:720px;height:720px;display:grid;place-items:center">{svg}<script>{js}</script>')
