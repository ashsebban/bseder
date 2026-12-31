import re
src=open('/home/claude/logo/cu9.py').read()
def rep(a,b,n=1):
    global src
    assert src.count(a)==n,(src.count(a),a[:80]);src=src.replace(a,b)
rep("PUT=['shul','heart','cart','book','people','challah','candle','cup','cal','clock','pot','tzedaka']","GL['daven']='M7.500 3H19V21H7.500C4.300 21 4.300 16.800 7.500 16.800H19M7.500 3C6 3 5 4 5 5.500V18.800M12.200 5.600L15.200 10.900H9.200ZM12.200 12.700L9.200 7.400H15.200Z'\nGL['rest']='M5.500 11.500V8C5.500 6 7 5 8.500 5H15.500C17 5 18.500 6 18.500 8V11.500M3 12.500C3 10.500 6.500 10.500 6.500 13V14.500H17.500V13C17.500 10.500 21 10.500 21 12.500V18.500H3ZM6 18.500V20.500M18 18.500V20.500'\nPUT=['shul','heart','cart','rest','people','challah','candle','cup','cal','clock','pot','tzedaka']")
i=src.index("land={");j=src.index("}\n",i)+2
src=src[:i]+"land={6:330,7:405,8:480,9:555,10:630,11:705,0:790,2:865,5:940,1:1040,3:1130,4:1220}\n"+src[j:]
rep("s2\"})\"/>{glyph(i,t)}</g>'","s2\"})\"/>{glyph(i,t)}</g>'")
rep('<g id="star">{back}</g>','<g id="star">{back}</g>')
rep("svg=f'","mag=''.join(f'<g class=\"mag\" data-i=\"{i}\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.600\" stroke-linecap=\"round\"><path d=\"M0 -8A13 13 0 0 1 0 8\"/><path d=\"M6 -12A19 19 0 0 1 6 12\"/></g>' for i in(1,3,4))\nsvg=f'")
i=src.index("const FLY=200");j=src.index("};frame(0);")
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
src=src[:i]+js+src[j:]
rep("open('cu9.html','w')","open('cu12.html','w')")
exec(compile(src,'cu10','exec'))
