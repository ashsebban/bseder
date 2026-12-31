import re
src=open('/home/claude/logo/cu9.py').read()
def rep(a,b,n=1):
    global src
    assert src.count(a)==n,(src.count(a),a[:80]);src=src.replace(a,b)
rep("PUT=['shul','heart','cart','book','people','challah','candle','cup','cal','clock','pot','tzedaka']","GL['daven']='M7.500 3H19V21H7.500C4.300 21 4.300 16.800 7.500 16.800H19M7.500 3C6 3 5 4 5 5.500V18.800M12.200 5.600L15.200 10.900H9.200ZM12.200 12.700L9.200 7.400H15.200Z'\nGL['rest']='M5.500 11.500V8C5.500 6 7 5 8.500 5H15.500C17 5 18.500 6 18.500 8V11.500M3 12.500C3 10.500 6.500 10.500 6.500 13V14.500H17.500V13C17.500 10.500 21 10.500 21 12.500V18.500H3ZM6 18.500V20.500M18 18.500V20.500'\nPUT=['shul','heart','cart','rest','people','challah','candle','cup','cal','clock','pot','tzedaka']")
i=src.index("land={");j=src.index("}\n",i)+2
src=src[:i]+"land={6:290,7:370,8:520,9:595,10:670,11:810,0:930,5:1010,2:1730,1:1545,3:1545,4:2090}\n"+src[j:]
rep("s2\"})\"/>{glyph(i,t)}</g>'","s2\"})\"/>{glyph(i,t)}</g>'")
rep('<g id="star">{back}</g>','<g id="star">{back}</g>')
rep("svg=f'","mag=''.join(f'<g class=\"mag\" data-i=\"{i}\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.600\" stroke-linecap=\"round\"><path d=\"M0 -8A13 13 0 0 1 0 8\"/><path d=\"M6 -12A19 19 0 0 1 6 12\"/></g>' for i in(1,3,4))\nsvg=f'")
i=src.index("const FLY=200");j=src.index("};frame(0);")
js='''const FLY=250,IN=L[4],OUT=IN+400,WAVE=OUT+500,HIT=L[2]-205,END=WAVE+680;window.LEN=END;P[2].parentNode.appendChild(P[2]);window.T={IN,OUT,WAVE};
const ANG=D.map(d=>((Math.atan2(d.y-100,d.x-100)*180/Math.PI-150+720)%360)/360),snap=u=>u<.5?u*.5:.25+.75*((u-.5)/.5)**2.6;
window.frame=t=>{
 const joy=Math.max(0,wob(t-IN,60,140))*.06,kick=wob(t-OUT,50,110)*4.5;
 document.querySelector('#star').setAttribute('transform',`translate(${100+kick} ${100-joy*30}) rotate(${kick*.6}) scale(${Z*(1+joy)}) translate(-100 -100.5)`);
 P.forEach((p,i)=>{const d=D[i],h=d.h||[0,0,0],n=d.loose?NEAR:0,hx=d.x+h[0]*n,hy=d.y+h[1]*n,l=t-L[i],a=Math.atan2(hy-100,hx-100),k=snap(at(l,-FLY,0));let x,y,r,s=l<0?kf(l,[[-FLY,.4],[-FLY+130,1.12,'o'],[-50,1.08],[0,1]]):1,sq=wob(l,24,65)*.15;
  const fly=(q,spin)=>{x=d.x+h[0]*q+Math.cos(a)*36*(1-k);y=d.y+h[1]*q+Math.sin(a)*36*(1-k);r=h[2]*q+spin*(1-k)};
  // LOVE, no time to even try: the only slow one in a rush. Leans toward its spot, never gets there, waits.
  if(i===1){const A=520,BK=1270,k2=at(t,A,A+560),e=1-(1-k2)**3,m=kf(t,[[A,-.5],[A+500,-.1,'o'],[BK-60,.8],[BK,.8],[BK+270,-.24,'o'],[BK+620,0]]),q=NEAR+(1-NEAR)*m;
   x=d.x+h[0]*q+42*(1-e);y=d.y+h[1]*q-16*(1-e);r=h[2]*q+22*(1-e)+Math.sin(t/210)*2.4*(1-at(t,WAVE-200,WAVE+200));s=1;sq=0;p.style.visibility=t>A?'visible':'hidden'}
  // REST, something else comes first: a hair away when the cart cuts in and sends it spinning
  else if(i===3){const m=t<HIT?1:kf(t,[[HIT,.8],[HIT+90,.35],[HIT+260,-.7,'o'],[HIT+600,0]]),k3=at(t,HIT-430,HIT),e=1-(1-k3)**2,q=NEAR+(1-NEAR)*(t<HIT?.8*e:m);
   x=d.x+h[0]*q+26*(1-e)+(t<HIT?0:Math.sin(at(t,HIT,HIT+520)*Math.PI)*8);y=d.y+h[1]*q+40*(1-e)+(t<HIT?0:Math.sin(at(t,HIT,HIT+460)*Math.PI)*13);r=h[2]*q+18*(1-e)+(t<HIT?0:360*E.o(at(t,HIT,HIT+720)))+wob(t-HIT-600,70,120)*6;s=1;sq=wob(t-HIT,24,65)*.13;p.style.visibility=t>HIT-430?'visible':'hidden'}
  // the cart: in a hurry, straight through
  else if(i===2){const k4=at(t,L[2]-360,L[2]),u=k4,cx=96,cy=153,sx=-4,sy=163;x=(1-u)**2*sx+2*u*(1-u)*cx+u*u*hx;y=(1-u)**2*sy+2*u*(1-u)*cy+u*u*hy;r=mix(-14,0,u)-Math.sin(u*Math.PI)*8+(l>0?wob(l,40,90)*5:0);s=1}
  else if(i===4){ // family: clicks right in... and pops back out
   const w=t-OUT,m=w<0?1:kf(w,[[0,1],[190,-.55,'o'],[430,0]]);fly(NEAR+(1-NEAR)*m,-40);y-=Math.sin(at(w,0,290)*Math.PI)*9;r+=wob(w-50,65,190)*22;s*=1+Math.sin(at(w,0,260)*Math.PI)*.12;if(w<0)sq-=at(t,OUT-120,OUT)*.1}
  else{x=hx+Math.cos(a)*36*(1-k);y=hy+Math.sin(a)*36*(1-k);r=mix(i%2?24:-24,0,k)}
  if(l>0&&!d.loose)for(const j in L){const o=D[j],u=t-L[j];if(+j===i||+j===1||+j===3||u<=0||u>260)continue;const ox=o.x+(o.h?o.h[0]:0),oy=o.y+(o.h?o.h[1]:0),dx=x-ox,dy=y-oy,q=Math.hypot(dx,dy);if(q<34){const v=wob(u,24,60)*2.8;x+=dx/q*v;y+=dy/q*v}}
  // the other two feel it when family pops out
  if(i===1||i===3)r+=wob(t-OUT-40,70,150)*(i===1?-9:9);
  const v=t-WAVE-ANG[i]*300,up=Math.sin(at(v,0,190)*Math.PI);s*=1+up*.12;y-=up*2.5;const g=p.querySelector('.gl path'),c=v<0?1:kf(v,[[0,1],[70,1.25,'o'],[190,0,'i']]);g.setAttribute('transform',`translate(12 12.5) scale(${Math.max(c,.001)}) translate(-12 -12.5)`);g.style.visibility=c<=0?'hidden':'inherit';
  if(i===1||i===3)p.setAttribute('opacity',1);else{const f=i===2?360:FLY;p.style.visibility=l>-f?'visible':'hidden';p.setAttribute('opacity',at(l,-f,-f+60))};p.setAttribute('transform',`translate(${x} ${y}) rotate(${r}) scale(${s*(1+sq)} ${s*(1-sq)}) translate(${-d.x} ${-d.y})`)});
'''
src=src[:i]+js+src[j:]
rep("open('cu9.html','w')","open('cu16.html','w')")
exec(compile(src,'cu10','exec'))
