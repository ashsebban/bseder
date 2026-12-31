from cu import *
# the pieces of Jewish life
GL=dict(candle='M12 10V21M8.5 21H15.5M12 2.500C14.500 5.500 14 8.500 12 8.500S9.500 5.500 12 2.500Z',book='M12 6.500C9 4.500 6 4.500 3 5.500V19C6 18 9 18 12 20C15 18 18 18 21 19V5.500C18 4.500 15 4.500 12 6.500ZM12 6.500V20',cup='M7 4H17L16 11C15.500 14 8.500 14 8 11ZM12 13.500V19.500M8 20H16',shul='M4 20V11L12 4L20 11V20ZM10 20V15H14V20',heart='M12 20C4 14 3 9 6 6.500C8.500 4.500 11 6 12 8C13 6 15.500 4.500 18 6.500C21 9 20 14 12 20Z',clock='M12 4A8 8 0 1 0 12 20A8 8 0 1 0 12 4M12 8V12L15 14',cal='M4 6H20V20H4ZM4 10.500H20M8 3V7.500M16 3V7.500',challah='M3 14C3 9 8 8 12 8S21 9 21 14C21 17.500 17 17.500 12 17.500S3 17.500 3 14ZM8 9L10 17M12 8L14.500 17M16.500 9L18.500 16',people='M8 11A3 3 0 1 0 8 5A3 3 0 1 0 8 11M16.500 11A2.800 2.800 0 1 0 16.500 5.400M2.500 20C2.500 14 13.500 14 13.500 20M16 14.500C19.500 14.500 21.500 17 21.500 20',tzedaka='M5 9.500H19V20H5ZM9 9.500V5H15V9.500M10 14H14',cart='M2.500 5H6L8 15.500H18L20.500 8H7M9 19.500V19.600M17 19.500V19.600',pot='M5 10H19V17C19 19 17.500 20 15.500 20H8.500C6.500 20 5 19 5 17ZM2 12H5M19 12H22M9 6.500V4M15 6.500V4')
PUT=['shul','heart','cart','book','people','challah','candle','cup','cal','clock','pot','tzedaka']
def glyph(i,t):
    r=-(t['h'][2] if t['h'] else 0);up=t['d'];return f'<g class="gl" transform="translate({t["x"]} {t["y"]}) rotate({r}) scale(.77) translate(-12 -12.500)"><path d="{GL[PUT[i]]}" fill="none" stroke="#3A1A9C" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round"/></g>'
Z=1.13
# when each tile lands: tap-tap, tap, tap-tap-tap... like a person, not a machine
land={6:260,7:350,8:570,9:660,10:750,11:940,0:1140,2:1230,5:1320,1:1590,3:1870,4:2790}
back=''.join(f'<g class="p" data-i="{i}"><path d="{t["d"]}" fill="url(#g{i})" filter="url(#{"sh" if t["loose"] else "s2"})"/>{glyph(i,t)}</g>' for i,t in enumerate(TR))
svg=f'<svg width="640" viewBox="0 0 200 200">{base}<g clip-path="url(#tc)"><g id="star">{back}</g></g></svg>'
js='''
const D=DATA,L=LAND,NEAR=NEARV,Z=ZZ,P=[...document.querySelectorAll('.p')];
const at=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a))),mix=(a,b,k)=>a+(b-a)*k,E={l:t=>t,o:t=>1-(1-t)**3,i:t=>t*t,io:t=>t<.5?2*t*t:1-2*(1-t)**2};
const wob=(t,f,d)=>t<=0?0:Math.exp(-t/d)*Math.sin(t/f);
const kf=(t,K)=>{if(t<=K[0][0])return K[0][1];for(let n=1;n<K.length;n++)if(t<=K[n][0])return mix(K[n-1][1],K[n][1],E[K[n][2]||'io'](at(t,K[n-1][0],K[n][0])));return K.at(-1)[1]};
const FLY=200,IN=L[4],OUT=IN+560,WAVE=OUT+560;window.LEN=WAVE+900;window.T={IN,OUT,WAVE};
// order of the wave that carries the pictures away: around the star, starting from the late one
const ANG=D.map(d=>((Math.atan2(d.y-100,d.x-100)*180/Math.PI-150+720)%360)/360);
window.frame=t=>{
 // the star is happy when it fits, and gives a small kick when it pops out
 const joy=wob(t-IN,52,150)*.075,kick=wob(t-OUT,50,110)*4.5,fin=wob(t-WAVE-430,60,130)*.04;
 document.querySelector('#star').setAttribute('transform',`translate(${100+kick+wob(t-IN,40,80)*2} ${100-Math.max(0,joy)*30}) rotate(${kick*.6}) scale(${Z*(1+joy+fin)} ${Z*(1+joy-fin*.5)}) translate(-100 -100.5)`);
 P.forEach((p,i)=>{const d=D[i],h=d.h||[0,0,0],n=d.loose?NEAR:0,hx=d.x+h[0]*n,hy=d.y+h[1]*n;let x=hx,y=hy,r=h[2]*n,s=1,sq=0,on=1;
  const a=Math.atan2(hy-100,hx-100),l=t-L[i];
  if(i===4){ // late. A corner peeks in. Two hops, and it clicks right in. It fits! ...squeeze... pop. Oh well, it sits down next to it
   const S=IN-860,G=S+400,M=G+210;on=t>=S;const bx=d.x+h[0],by=d.y+h[1];
   if(t<G){x=kf(t,[[S,-26],[S+170,7,"o"],[S+330,7],[G,1]]);y=hy-2;r=kf(t,[[S,-40],[S+170,-14,'o'],[S+250,-26],[S+330,-14],[G,-4]])}
   else if(t<IN){const a1=at(t,G,M),a2=at(t,M,IN);x=t<M?mix(1,15,a1):mix(15,bx,a2);y=mix(hy-2,by,at(t,G,IN))-Math.sin((t<M?a1:a2)*Math.PI)*(t<M?17:21);r=t<M?mix(-4,14,a1):mix(14,h[2],E.o(a2));sq=wob(t-M,24,60)*.16;s=1+Math.sin(a2*Math.PI)*.12}
   else if(t<OUT){x=bx;y=by;r=h[2];sq=wob(l,26,70)*.14;const k=E.i(at(t,OUT-230,OUT));sq-=k*.16;r+=Math.sin(t/15)*k*3}
   else{const w=t-OUT,k=kf(w,[[0,0],[210,1.28,'o'],[380,1]]);x=mix(bx,hx,k);y=mix(by,hy,k)-Math.sin(at(w,0,290)*Math.PI)*17;r=mix(h[2],h[2]*NEAR,k)+wob(w-230,48,170)*15;s=1+Math.sin(at(w,0,290)*Math.PI)*.16;sq=wob(w-290,26,75)*.17}
  }else if(i===3){ // slides in like it is on ice, goes a bit too far, and drifts back
   on=l>-300;const k=E.o(at(l,-300,60)),o=kf(l,[[60,0],[200,1],[430,0]]);x=mix(hx+95,hx,k)-o*6;r+=mix(140,0,k)-o*14;
  }else if(i===1){ // tossed in, and settles like a coin
   on=l>-FLY;const k=E.i(at(l,-FLY,0));x=mix(hx+30,hx,k);y=mix(hy-46,hy,k);s=mix(1.5,1,k);r+=mix(-120,0,k)+wob(l,48,190)*20;sq=wob(l,28,80)*.16;
  }else{ // placed by hand, from its own side
   on=l>-FLY;const k=E.i(at(l,-FLY,0));x=mix(hx+Math.cos(a)*16,hx,k);y=mix(hy+Math.sin(a)*16-14,hy,k);s=mix(1.42,1,k);r+=mix(i%2?18:-18,0,k);sq=wob(l,24,62)*.14}
  // the ones right next to a landing give a little
  if(on&&i!==4&&l>0)for(const j in L){const o=D[j],u=t-L[j];if(+j===i||+j===4||u<=0||u>300)continue;const dx=x-o.x,dy=y-o.y,q=Math.hypot(dx,dy);if(q<34){const v=wob(u,26,60)*2.3;x+=dx/q*v;y+=dy/q*v}}
  // the other two crooked ones perk up when the late one fits, and tip over to look when it pops out
  if(i===1||i===3){const a=t-IN-(i===3?70:30),c=t-OUT-(i===3?120:70);y-=Math.sin(at(a,0,220)*Math.PI)*(i===3?-2.5:5);r+=wob(a,50,120)*8+kf(c,[[0,0],[160,i===3?12:-13,'o'],[420,i===3?12:-13],[640,0]])}
  // the pictures leave in a wave: each tile gives a small hop as its own goes
  const v=t-WAVE-ANG[i]*430,up=Math.sin(at(v,0,210)*Math.PI);s*=1+up*.12;y-=up*2.5;const g=p.querySelector('.gl path'),c=v<0?1:kf(v,[[0,1],[80,1.3,'o'],[210,0,'i']]);g.setAttribute('transform',`translate(12 12.5) scale(${Math.max(c,.001)}) translate(-12 -12.5)`);g.style.visibility=c<=0?'hidden':'inherit';
  p.style.visibility=on?'visible':'hidden';p.setAttribute('transform',`translate(${x} ${y}) rotate(${r}) scale(${s*(1+sq)} ${s*(1-sq)}) translate(${-d.x} ${-d.y})`)});
};frame(0);'''
js=js.replace('DATA',json.dumps(TR),1).replace('LAND',json.dumps(land),1).replace('NEARV',str(NEAR)).replace('ZZ',str(Z),1)
open('cu9.html','w').write(f'<body style="margin:0;background:#DDE5F3;width:720px;height:720px;display:grid;place-items:center">{svg}<script>{js}</script>')
