import re
src=open('/home/claude/logo/cu9.py').read()
def rep(a,b,n=1):
    global src
    assert src.count(a)==n,(src.count(a),a[:80]);src=src.replace(a,b)
rep("PUT=['shul','heart','cart','book','people','challah','candle','cup','cal','clock','pot','tzedaka']","GL['daven']='M7.500 3H19V21H7.500C4.300 21 4.300 16.800 7.500 16.800H19M7.500 3C6 3 5 4 5 5.500V18.800M12.200 5.600L15.200 10.900H9.200ZM12.200 12.700L9.200 7.400H15.200Z'\nGL['rest']='M5.500 11.500V8C5.500 6 7 5 8.500 5H15.500C17 5 18.500 6 18.500 8V11.500M3 12.500C3 10.500 6.500 10.500 6.500 13V14.500H17.500V13C17.500 10.500 21 10.500 21 12.500V18.500H3ZM6 18.500V20.500M18 18.500V20.500'\nPUT=['shul','heart','cart','rest','people','challah','candle','cup','cal','clock','pot','tzedaka']")
i=src.index("land={");j=src.index("}\n",i)+2
src=src[:i]+"land={6:300,7:400,8:610,9:710,10:810,11:1000,0:1190,2:1290,5:1390,1:1840,3:2260,4:3020}\n"+src[j:]
rep("s2\"})\"/>{glyph(i,t)}</g>'","s2\"})\"/>{glyph(i,t)}</g>'")
rep('<g id="star">{back}</g>','<g id="star">{mag}{back}</g>')
rep("svg=f'","mag=''.join(f'<g class=\"mag\" data-i=\"{i}\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.600\" stroke-linecap=\"round\"><path d=\"M0 -8A13 13 0 0 1 0 8\"/><path d=\"M6 -12A19 19 0 0 1 6 12\"/></g>' for i in(1,3,4))\nsvg=f'")
i=src.index("const FLY=200");j=src.index("};frame(0);")
js='''const FLY=250,IN=L[4],OUT=IN+520,WAVE=OUT+560,END=WAVE+1330;window.LEN=END;window.T={IN,OUT,WAVE};
const ANG=D.map(d=>((Math.atan2(d.y-100,d.x-100)*180/Math.PI-150+720)%360)/360),MAG=[...document.querySelectorAll('.mag')];
// magnets. Turned the right way, a tile floats in and SNAPS. Turned the wrong way, it is pushed off and floats beside its spot.
const snap=u=>u<.55?u*.42:.231+.769*((u-.55)/.45)**3;
// 1 is in its spot, 0 is where it ends up
const M={1:[[L[1]-420,-3.4],[L[1],.5,'o'],[L[1]+70,.5],[L[1]+240,-.42,'o'],[L[1]+520,0]],3:[[L[3]-520,-3.6],[L[3],.42,'o'],[L[3]+110,.42],[L[3]+320,-.36,'o'],[L[3]+680,0]]},SHOVE=t=>-.3*Math.sin(at(t,OUT+20,OUT+420)*Math.PI);
const CLK=P[9].querySelector('.gl path'),HRT=P[1].querySelector('.gl path'),hand=(a,l)=>`M12 12.5L${12+Math.sin(a)*l} ${12.5-Math.cos(a)*l}`;
window.frame=t=>{
 const w=[L[1],L[3],OUT].reduce((n,q)=>{const k=at(t,q-170,q+560);return n+k*k*(3-2*k)},0);CLK.setAttribute('d','M12 4A8.5 8.5 0 1 1 11.99 4Z'+hand(w*Math.PI*4,5.2)+hand(2.1+w*Math.PI*2,3.6));

 const joy=wob(t-IN,52,150)*.07,kick=wob(t-OUT,50,110)*4;
 document.querySelector('#star').setAttribute('transform',`translate(${100+kick+wob(t-IN,38,70)*2.4} ${100-Math.max(0,joy)*28}) rotate(${kick*.5}) scale(${Z*(1+joy)}) translate(-100 -100.5)`);
 P.forEach((p,i)=>{const d=D[i],h=d.h||[0,0,0],n=d.loose?NEAR:0,hx=d.x+h[0]*n,hy=d.y+h[1]*n;let x=hx,y=hy,r=h[2]*n,s=1,sq=0,on=1;const a=Math.atan2(hy-100,hx-100),l=t-L[i];
  // held up by the push: they float a little, and come to rest by the end
  const calm=1-at(t,WAVE,END-60),bob=(w)=>Math.sin(t/w+i*2)*calm;
  if(i===1||i===3){const m=kf(t,M[i])+SHOVE(t),q=NEAR+(1-NEAR)*m,st=at(l,200,700);on=t>=M[i][0][0];x=d.x+h[0]*q;y=d.y+h[1]*q+(i===3?0:0);r=h[2]*q;
   const away=kf(l,[[i===1?-420:-520,i===1?-70:80],[-60,0,'o'],[70,0],[240,i===1?-24:26,'o'],[560,0]]);r+=away+wob(l-240,60,200)*7;x+=bob(300)*1.1*st;y+=bob(230)*1.5*st;r+=bob(330)*3*st;
   if(i===3&&t<L[3]){x+=mix(34,0,at(t,M[3][0][0],L[3]))}
  }else if(i===4){const S=IN-860,G=S+400,Q=G+210;on=t>=S;const bx=d.x+h[0],by=d.y+h[1];
   if(t<G){x=kf(t,[[S,-26],[S+170,7,'o'],[S+330,7],[G,1]]);y=hy-2;r=kf(t,[[S,-40],[S+170,-14,'o'],[S+250,-26],[S+330,-14],[G,-4]])}
   else if(t<Q){const k=at(t,G,Q);x=mix(1,17,k);y=mix(hy-2,hy-9,k)-Math.sin(k*Math.PI)*15;r=mix(-4,12,k)}
   else if(t<IN){const k=snap(at(t,Q,IN));x=mix(17,bx,k);y=mix(hy-9,by,k);r=mix(12,h[2],k);sq=wob(t-Q,24,60)*.13}
   else if(t<OUT){x=bx;y=by;r=h[2];sq=wob(l,24,60)*.15;const k=at(t,OUT-260,OUT);x+=Math.sin(t/9)*k*1.1;r+=Math.sin(t/11)*k*2.6}
   else{const w=t-OUT,k=kf(w,[[0,0],[170,1.5,'o'],[470,1]]),st=at(w,250,700);x=mix(bx,hx,k)+bob(300)*1.1*st;y=mix(by,hy,k)-Math.sin(at(w,0,300)*Math.PI)*12+bob(230)*1.5*st;r=mix(h[2],h[2]*NEAR,k)+wob(w-150,60,210)*16+bob(330)*3*st;s=1+Math.sin(at(w,0,260)*Math.PI)*.13}
  }else{on=l>-FLY;const k=snap(at(l,-FLY,0)),cx=hx+Math.cos(a)*30,cy=hy+Math.sin(a)*30;x=mix(cx,hx,k);y=mix(cy,hy,k);s=kf(l,[[-FLY,.35],[-FLY+110,1.16,'o'],[-60,1.12],[0,1,'i']]);r+=mix(i%2?20:-20,0,k);sq=wob(l,22,55)*.13;
   // a click is felt by the ones it touches
   if(l>0)for(const j in L){const o=D[j],u=t-L[j];if(+j===i||o.loose||u<=0||u>260)continue;const dx=x-o.x,dy=y-o.y,q=Math.hypot(dx,dy);if(q<34){const v=wob(u,24,55)*2.4;x+=dx/q*v;y+=dy/q*v}}}
  const v=t-WAVE-(i===1?1010:ANG[i]*430),beat=i===1?Math.sin(at(t,WAVE+610,WAVE+760)*Math.PI)*.8+Math.sin(at(t,WAVE+790,WAVE+980)*Math.PI):0,up=Math.sin(at(v,0,210)*Math.PI);s*=1+up*.12+beat*.09;y-=up*2.5;const g=p.querySelector('.gl path'),c=v<0?1:kf(v,[[0,1],[80,1.3,'o'],[210,0,'i']]);g.setAttribute('transform',`translate(12 12.5) scale(${Math.max(c,.001)*(1+beat*.22)}) translate(-12 -12.5)`);g.style.visibility=c<=0?'hidden':'inherit';
  p.style.visibility=on?'visible':'hidden';p.setAttribute('transform',`translate(${x} ${y}) rotate(${r}) scale(${s*(1+sq)} ${s*(1-sq)}) translate(${-d.x} ${-d.y})`)});
 // the push itself: two little curves, for a blink
 MAG.forEach(g=>{const i=+g.dataset.i,d=D[i],T0=i===4?OUT-10:L[i]+50,k=at(t,T0,T0+380),ox=d.x+d.h[0],oy=d.y+d.h[1],a=Math.atan2(oy-100,ox-100),R=Math.hypot(ox-100,oy-100)-(i===4?21:20)+E.o(k)*9;g.setAttribute('transform',`translate(${100+Math.cos(a)*R} ${100+Math.sin(a)*R}) rotate(${a*180/Math.PI}) scale(${mix(.6,1.05,E.o(k))})`);g.setAttribute('opacity',k&&k<1?Math.sin(k*Math.PI)*.95:0)});
'''
src=src[:i]+js+src[j:]
rep("open('cu9.html','w')","open('cu11.html','w')")
exec(compile(src,'cu10','exec'))
