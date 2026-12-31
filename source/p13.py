s=open('cu12.py').read()
a=s.index("js='''")+6;b=s.index("'''",a)
js='''const FLY=250,IN=L[4],OUT=IN+400,WAVE=OUT+520,END=WAVE+680;window.LEN=END;window.T={IN,OUT,WAVE};
const ANG=D.map(d=>((Math.atan2(d.y-100,d.x-100)*180/Math.PI-150+720)%360)/360),snap=u=>u<.5?u*.5:.25+.75*((u-.5)/.5)**2.6;
window.frame=t=>{
 const joy=Math.max(0,wob(t-IN,60,140))*.06,kick=wob(t-OUT,50,110)*4.5;
 document.querySelector('#star').setAttribute('transform',`translate(${100+kick} ${100-joy*30}) rotate(${kick*.6}) scale(${Z*(1+joy)}) translate(-100 -100.5)`);
 P.forEach((p,i)=>{const d=D[i],h=d.h||[0,0,0],n=d.loose?NEAR:0,hx=d.x+h[0]*n,hy=d.y+h[1]*n,l=t-L[i],a=Math.atan2(hy-100,hx-100),k=snap(at(l,-FLY,0));let x,y,r,s=l<0?kf(l,[[-FLY,.4],[-FLY+130,1.12,'o'],[-50,1.08],[0,1]]):1,sq=wob(l,24,65)*.15;
  const fly=(q,spin)=>{x=d.x+h[0]*q+Math.cos(a)*36*(1-k);y=d.y+h[1]*q+Math.sin(a)*36*(1-k);r=h[2]*q+spin*(1-k)};
  if(i===1){ // love: bounces off, and rocks to a stop
   const m=l<0?1:kf(l,[[0,1],[40,1],[230,-.5,'o'],[470,.1],[640,0]]);fly(NEAR+(1-NEAR)*m,-40);r+=wob(l-60,75,210)*26;y-=Math.sin(at(l,40,330)*Math.PI)*5}
  else if(i===3){ // rest: touches, spins right around, and settles
   const m=l<0?1:kf(l,[[0,1],[40,1],[300,-.35,'o'],[620,0]]);fly(NEAR+(1-NEAR)*m,40);r+=l<40?0:-360*E.o(at(l,40,680))+wob(l-560,70,120)*7}
  else if(i===4){ // family: clicks right in... and pops back out
   const w=t-OUT,m=w<0?1:kf(w,[[0,1],[190,-.55,'o'],[430,0]]);fly(NEAR+(1-NEAR)*m,-40);y-=Math.sin(at(w,0,290)*Math.PI)*9;r+=wob(w-50,65,190)*22;s*=1+Math.sin(at(w,0,260)*Math.PI)*.12;if(w<0)sq-=at(t,OUT-120,OUT)*.1}
  else{x=hx+Math.cos(a)*36*(1-k);y=hy+Math.sin(a)*36*(1-k);r=mix(i%2?24:-24,0,k)}
  if(l>0&&!d.loose)for(const j in L){const o=D[j],u=t-L[j];if(+j===i||u<=0||u>260)continue;const ox=o.x+(o.h?o.h[0]:0),oy=o.y+(o.h?o.h[1]:0),dx=x-ox,dy=y-oy,q=Math.hypot(dx,dy);if(q<34){const v=wob(u,24,60)*2.8;x+=dx/q*v;y+=dy/q*v}}
  // the other two feel it when family pops out
  if(i===1||i===3)r+=wob(t-OUT-40,70,150)*(i===1?-9:9);
  const v=t-WAVE-ANG[i]*300,up=Math.sin(at(v,0,190)*Math.PI);s*=1+up*.12;y-=up*2.5;const g=p.querySelector('.gl path'),c=v<0?1:kf(v,[[0,1],[70,1.25,'o'],[190,0,'i']]);g.setAttribute('transform',`translate(12 12.5) scale(${Math.max(c,.001)}) translate(-12 -12.5)`);g.style.visibility=c<=0?'hidden':'inherit';
  p.style.visibility=l>-FLY?'visible':'hidden';p.setAttribute('opacity',at(l,-FLY,-FLY+60));p.setAttribute('transform',`translate(${x} ${y}) rotate(${r}) scale(${s*(1+sq)} ${s*(1-sq)}) translate(${-d.x} ${-d.y})`)});
'''
s=s[:a]+js+s[b:]
i=s.index("land={6:");j=s.index("}",i)+1
s=s[:i]+"land={6:290,7:370,8:520,9:595,10:670,11:810,0:930,2:1010,5:1090,1:1320,3:1540,4:1800}"+s[j:]
assert s.count("open('cu12.html','w')")==1;s=s.replace("open('cu12.html','w')","open('cu13.html','w')")
open('cu13.py','w').write(s)
