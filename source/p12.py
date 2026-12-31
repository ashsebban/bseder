s=open('cu11.py').read()
a=s.index("js='''")+6;b=s.index("'''",a)
js='''const FLY=280,FADE=2060,END=2480;window.LEN=END;window.T={FADE};
const soft=k=>k*k*(3-2*k),CTR=8,snap=u=>1-(1-u)**3;
window.frame=t=>{
 document.querySelector('#star').setAttribute('transform',`translate(100 100) scale(${Z}) translate(-100 -100.5)`);
 P.forEach((p,i)=>{const d=D[i],h=d.h||[0,0,0],n=d.loose?NEAR:0,hx=d.x+h[0]*n,hy=d.y+h[1]*n,l=t-L[i],a=Math.atan2(hy-100,hx-100),k=snap(at(l,-FLY,0));let x,y,r,s=mix(.5,1,at(l,-FLY,-60)),sq=wob(l,26,60)*.09;
  if(d.loose){ // same flight as the rest, all the way to its spot. It just does not hold.
   const m=l<0?1:kf(l,[[0,1],[70,1],[330,-.2,'o'],[620,0]]),q=NEAR+(1-NEAR)*m;x=d.x+h[0]*q+Math.cos(a)*34*(1-k);y=d.y+h[1]*q+Math.sin(a)*34*(1-k);r=h[2]*q+mix(20,0,k)}
  else{x=hx+Math.cos(a)*34*(1-k);y=hy+Math.sin(a)*34*(1-k);r=mix(i%2?18:-18,0,k)}
  if(l>0&&!d.loose)for(const j in L){const o=D[j],u=t-L[j];if(+j===i||u<=0||u>260)continue;const ox=o.x+(o.h?o.h[0]:0),oy=o.y+(o.h?o.h[1]:0),dx=x-ox,dy=y-oy,q=Math.hypot(dx,dy);if(q<34){const v=wob(u,26,60)*1.9;x+=dx/q*v;y+=dy/q*v}}
  const g=p.querySelector('.gl path'),f=soft(at(t,FADE+(d.x+d.y-120)*.7,FADE+(d.x+d.y-120)*.7+240));g.setAttribute('opacity',1-f);
  p.style.visibility=l>-FLY?'visible':'hidden';p.setAttribute('opacity',at(l,-FLY,-FLY+90));p.setAttribute('transform',`translate(${x} ${y}) rotate(${r}) scale(${s*(1+sq)} ${s*(1-sq)}) translate(${-d.x} ${-d.y})`)});
'''
s=s[:a]+js+s[b:]
i=s.index("land={6:");j=s.index("}",i)+1
s=s[:i]+"land={6:330,7:405,8:480,9:555,10:630,11:705,0:790,2:865,5:940,1:1040,3:1130,4:1220}"+s[j:]
for x,y in (("{mag}{back}","{back}"),("open('cu11.html','w')","open('cu12.html','w')")):
    assert s.count(x)==1,x;s=s.replace(x,y)
open('cu12.py','w').write(s)
