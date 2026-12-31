// Two logos to compare. Each one is the same on the home screen and in the app. 'be': the bet, where Rimon is the dot. 'rimon': only him.
let kind='be';const FULL={x:34,y:60.5,S:3.7,f:'grin',lid:1};
const GAG=()=>kind==='be'?5800:5000,rest=()=>{const be=kind==='be';for(const i of['q-cam','q-side','q-bot','q-top','q-done','q-cr'])$(i).removeAttribute('transform');$('q-cam').style.display=be?'':'none';$('q-tile').setAttribute('fill',be?'url(#tile)':'url(#gold)');O('q-side',1);O('q-ring',0);O('q-rip',0);O('q-done',be);O('q-ck',1);$('q-ck').setAttribute('stroke-dashoffset',0);pose({on:0})};
// Draws him. x, y and S: where he is and how big, 1 is the size of the dot. f: his mouth.
function pose({on=1,x=0,y=0,S=1,sx=1,sy=1,r=0,f='smile',lid=0,blush=0,stars=0,lx=0,ly=0,bw=0,shut=0,hit=-1,smear=0,t=0}){
 T($('r-hero'),x,y,S*sx,S*sy,66,121);T($('r-shake'),0,0,1,1,66,104,r);O('r-hero',on);const hurt=f==='splat';
 O('r-open',!hurt);O('r-ouch',hurt);O('r-press',hurt*.16);O('r-brow',!hurt);$('r-brow').setAttribute('transform',`translate(0 ${bw})`);for(const n of['smile','smirk','woozy','oops','grin','splat'])O('r-'+n,f===n);O('r-tongue',f==='grin');
 O('r-blush',blush*.75);O('r-lid',lid>0);$('r-lid').setAttribute('transform',`translate(0 ${mix(-30,2,E.o(lid))})`);for(const [i,cx,cy] of[['r-eyel',73,113],['r-eyer',127,109]])T($(i),0,0,1,Math.max(.07,1-shut),cx,cy);
 document.querySelectorAll('.r-pu').forEach(e=>e.setAttribute('transform',`translate(${lx} ${ly})`));O('r-stars',stars);if(stars)document.querySelectorAll('.r-st').forEach(e=>{const q=t/170+e.dataset.n*2.094;e.setAttribute('transform',`translate(${66+Math.cos(q)*17} ${84+Math.sin(q)*4}) scale(${.62+Math.sin(q)*.16}) translate(-66 -77)`)});
 const h=at(hit,0,360);document.querySelectorAll('.r-hit').forEach(e=>{const a=+e.dataset.a,D=mix(62,96,E.o(h));e.setAttribute('transform',`translate(${Math.sin(a*Math.PI/180)*D} ${-Math.cos(a*Math.PI/180)*D}) rotate(${a} 100 100)`);e.setAttribute('opacity',h&&h<1?1-h:0)});O('r-glass',hit>=0?Math.max(0,1-hit/800):0);
 if(smear)$('r-smear').setAttribute('d',`M45 66h110v${30+Math.max(0,Math.min(y,140)-45)}q-55 26 -110 0z`);O('r-smear',smear*.2)}
const blinkAt=(t,...L)=>Math.max(0,...L.map(b=>t>b&&t<b+130?Math.sin((t-b)/130*Math.PI):0));
// Everything is done. In the bet, the dot wakes up as Rimon and looks around. In both, he leaps out to say hi, hits the glass, slides down,
// peeks back over the edge to see who noticed, and plays it cool. The logo stays where it is and never gets bigger.
function gag(t){const m=box($('mark')),be=kind==='be';$('big').style.transform=`translate(${m.x-95}px,${m.y-95}px) scale(${m.w/190})`;
 const POP=450,A=be?1500:700,W=A+170,SL=W+420,DR=SL+780,PK=DR+480,UP=PK+800,COOL=UP+280,END=be?GAG()-300:GAG();
 if(be){const w=t<POP?Math.sin(t/24)*16*at(t,0,POP):0,k=at(t,END,END+260),ds=k?mix(1.4,1,E.b(k)):1+at(t,0,POP)*.12;O('q-done',t<POP||t>=END);T($('q-done'),0,0,ds,ds,66,101,w)}
 const boom=t>W?Math.exp(-(t-W)/100)*Math.sin((t-W)/16):0;$('q-cam').setAttribute('transform',`translate(${boom*4} ${boom*3})`);
 const cr=KF(t,[[A-170,0],[A-40,1,'o'],[A+20,0]])[0],o={t,on:be?t>=POP&&t<END:1};
 if(t<A){if(be){const p=at(t,POP,POP+240);Object.assign(o,{S:p?mix(.55,1,E.b(p)):1,bw:-4,lx:KF(t,[[720,0],[790,-10],[960,-10],[1040,8],[1200,8],[1270,0]])[0],shut:blinkAt(t,660,1240)})}else Object.assign(o,FULL,{lid:1-at(t,80,220),lx:KF(t,[[200,0],[270,-9],[400,-9],[470,0]])[0]});o.sx=1+cr*.18;o.sy=1-cr*.22}
 else if(t<DR+230){const k=E.i(at(t,A,W)),z=t-W,f=be?{x:0,y:0,S:1}:FULL;Object.assign(o,{S:mix(f.S,be?3.75:4,k),x:mix(f.x,33,k),y:mix(f.y,be?45:52,k),f:'grin'});
  if(z<0){o.sx=.95;o.sy=1.1}else{const v=Math.exp(-z/95)*Math.cos(z/31),q=1-at(t,DR,DR+90);o.sx=1+.13*q+v*.13;o.sy=(1-.09*q-v*.12)*(1+at(t,SL,DR)*.1);o.f='splat';o.hit=z;o.y+=KF(t,[[SL,0],[SL+190,8],[SL+390,11],[DR,46,'i'],[DR+220,230,'i']])[0];o.r=KF(t,[[SL,0],[DR,-7],[DR+220,-16]])[0];o.smear=t>SL?1:0}}
 else{const end=be?E.io(at(t,END-300,END)):0,up=E.b(at(t,UP,UP+260)),F=be?{x:33,y:42,S:3.35}:FULL,low=F.y+(be?81:60);Object.assign(o,{on:t>=PK&&(!be||t<END),S:mix(F.S,.72,end),x:mix(F.x,0,end),y:mix(t<UP?mix(low+100,low,E.o(at(t,PK,PK+220))):mix(low,F.y,up),0,end),smear:Math.max(0,1-at(t,DR,PK))});if(t<PK)o.smear=0;
  if(t<UP){const c=t-PK;o.f='oops';o.bw=-8;o.lx=KF(c,[[230,0],[300,-13],[450,-13],[520,9],[660,9],[730,-2]])[0];o.shut=blinkAt(c,700)}
  else if(t<COOL){o.f='oops';o.bw=-9;o.lx=-2;o.blush=at(t,UP+60,UP+200)}
  else{const c=t-COOL;o.blush=1-(be?0:at(c,500,900));o.f=c<120?'oops':!be&&c>900?'grin':'smirk';o.lid=at(c,60,220);o.bw=-1-6*Math.sin(at(c,260,520)*Math.PI);o.lx=KF(c,[[0,-2],[80,-13,'o'],[200,2]])[0]*(1-(be?0:at(c,800,900)));o.r=KF(c,[[60,0],[230,-7,'o'],[be?1400:850,-5],[be?1401:1000,be?-5:0]])[0]*(1-end)+end*360}}
 pose(o)}
const back=()=>{$('big').style.visibility='hidden';$('mark').style.visibility=''};
async function party(){const me=++run;if(calm)return;rest();gag(0);$('big').style.visibility='visible';$('mark').style.visibility='hidden';await play(GAG(),gag,()=>me===run);if(me===run)back()}
