import json,base64
d=json.load(open('d.json'));T,P,C,F=d['T'],d['P'],d['C'],d['F'];k='#0D2C1B'
hdr='data:image/jpeg;base64,'+base64.b64encode(open('hdr.jpg','rb').read()).decode()
html=f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pomegranate to-dos</title>
<meta name="claude:search" content="A tappable mockup of the Beseder to-do list. It starts on a phone home screen with a grinning green pomegranate as the app icon. Tapping it plays a short logo opening. Each finished circle in the list is a flat green check with a small crown, and finishing everything makes the pomegranate jump out of the logo with a huge grin. Blue silk look, sized like a phone app.">
<style>
/* One palette on purpose: the app's Techelet theme by day. */
body{{color-scheme:light;--page:#D9EBFF;--card:#fff;--ink:#12295C;--soft:#4D5E83;--line:#CFE0F5;--blue:#1A4FC9}}
*{{box-sizing:border-box;min-width:0}}
body{{margin:0;background:var(--page);color:var(--ink);font:16px/1.45 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;overflow-x:clip;-webkit-tap-highlight-color:transparent}}
button{{font:inherit;color:inherit;cursor:pointer}}
:focus-visible{{outline:3px solid var(--blue);outline-offset:2px}}
@media (prefers-reduced-motion:reduce){{*,*::before,*::after{{animation:none!important;transition:none!important}}}}
main{{display:grid;justify-content:center;grid-template-columns:minmax(0,430px)}}
@media(min-width:860px){{main{{grid-template-columns:390px 330px;gap:64px;align-items:center;min-height:100vh;padding:28px}}#app{{border-radius:34px;box-shadow:0 0 0 9px #12295C,0 30px 60px #12295c40}}}}
</style></head><body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="skin" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="50" y2="205"><stop stop-color="#CDF27E"/><stop offset=".5" stop-color="#6CCB55"/><stop offset="1" stop-color="#239650"/></linearGradient>
<linearGradient id="crown" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="8" y2="62"><stop stop-color="#BDEB72"/><stop offset="1" stop-color="#2F9C4C"/></linearGradient>
<linearGradient id="tile" x2="0" y2="1"><stop stop-color="#4A82DE"/><stop offset="1" stop-color="#2A5FBE"/></linearGradient>
<symbol id="fruit" viewBox="0 0 200 216" overflow="visible"><path d="{C}" fill="url(#crown)"/><path d="{F}" fill="url(#skin)"/><path d="M36 112C41 95 52 82 68 75" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="9" stroke-linecap="round"/></symbol>
<symbol id="mk" viewBox="0 0 32 40" overflow="visible"><g transform="translate(16 13.6) scale(.158) translate(-100 -63)" fill="#3CC463"><path d="{C}"/></g><circle cx="16" cy="25" r="14" fill="#3CC463"/><path d="M9.800 25.400L14.200 29.800L22.600 20.600" fill="none" stroke="#fff" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="logo" viewBox="0 0 200 200"><path d="{T}" fill="url(#tile)"/><path d="{P['side']}" fill="#B4CFFC"/><path d="{P['top']+P['bottom']}" fill="#fff"/><path d="{P['topGaps']+P['bottomGaps']}" fill="#CBDDFB"/></symbol>
<linearGradient id="gold" x2="0" y2="1"><stop stop-color="#FFD45E"/><stop offset="1" stop-color="#FF9F2B"/></linearGradient>
<symbol id="icon" viewBox="0 0 200 200"><path d="{T}" fill="url(#gold)"/><g transform="translate(14 7.6) scale(.86)"><path d="{C}" fill="url(#crown)"/><path d="{F}" fill="url(#skin)"/><path d="M36 112C41 95 52 82 68 75" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="8" stroke-linecap="round"/>
<ellipse cx="73" cy="113" rx="22.5" ry="26.5" fill="#fff"/><circle cx="79" cy="116" r="13.5" fill="{k}"/><circle cx="84" cy="110" r="4.300" fill="#fff"/><ellipse cx="125" cy="109" rx="25.5" ry="31" fill="#fff"/><circle cx="131" cy="112" r="15" fill="{k}"/><circle cx="137" cy="106" r="4.800" fill="#fff"/>
<clipPath id="le"><ellipse cx="73" cy="113" rx="23" ry="27"/></clipPath><g clip-path="url(#le)"><g transform="rotate(5 73 113)"><rect x="28" y="56" width="90" height="48" fill="#4FAE4E"/><rect x="28" y="99" width="90" height="5.500" fill="{k}"/></g></g>
<path d="M104 69C113 59 133 57 145 66" fill="none" stroke="{k}" stroke-width="9" stroke-linecap="round"/><path d="M82 154C101 160 124 156 142 143C143 165 129 180 110 180C94 180 84 169 82 154Z" fill="#C22745" stroke="{k}" stroke-width="7" stroke-linejoin="round"/><path d="M97 176C101 166 119 164 127 173C120 180 104 182 97 176Z" fill="#FF7D8C"/></g></symbol>
</defs></svg>
<main>
<style>
#app{{position:relative;background:var(--page);overflow:hidden;min-height:720px;padding-bottom:84px}}
header{{height:68px;background:url({hdr}) 0 0/100% 100%;border-bottom:1px solid #b9d3f3;position:relative}}
.mark{{position:absolute;left:16px;top:14px;width:40px;height:40px}}.mark svg,.big svg{{display:block;position:absolute;inset:0;width:100%;height:100%;overflow:visible}}
.mark .f{{left:24%;top:36.300%;width:18%;height:22.500%}}
h2{{font-size:26px;line-height:1.1;margin:22px 20px 2px}}.date{{margin:0 20px 16px;color:var(--soft);font-size:15px}}
.sum{{margin:0 16px 14px;background:var(--card);border:1px solid var(--line);border-radius:22px;padding:15px 18px 18px;min-height:92px}}
.sum b{{display:block;font-size:18px}}.sum span{{color:var(--soft);font-size:14px}}
.bar{{height:10px;border-radius:9px;background:#E3EEFB;margin-top:10px;overflow:hidden}}.bar i{{display:block;height:100%;width:0;border-radius:9px;background:linear-gradient(90deg,#8FDB5F,#2FA956);transition:width .35s cubic-bezier(.3,.8,.3,1)}}
</style>
<section id="app" aria-label="To-do list mockup">
<header><div class="mark" id="mark"><svg aria-hidden="true"><use href="#logo"/></svg><svg class="f" id="spot" viewBox="0 0 32 40" aria-hidden="true"><use href="#mk"/></svg></div></header>
<h2>Today</h2><p class="date">Wednesday, December 30 · 20 Tevet</p>
<div class="sum" id="sum"><b id="head" aria-live="polite"></b><span id="sub"></span><div class="bar"><i id="fill"></i></div></div>
<style>
ul{{list-style:none;margin:0 16px;padding:4px 0;background:var(--card);border:1px solid var(--line);border-radius:22px}}
li+li{{border-top:1px solid #E6F0FB}}
li button{{display:flex;width:100%;align-items:center;gap:14px;border:0;background:none;padding:12px 16px;min-height:60px;text-align:start;touch-action:manipulation}}
.o{{position:relative;flex:none;width:28px;height:28px}}
.o::before{{content:"";position:absolute;inset:1px;border:2px solid #9DB7DD;border-radius:50%;background:#fff;transition:transform .12s,opacity .12s}}
li button:active .o::before{{transform:scale(.8)}}
.o svg{{position:absolute;left:-1px;top:-10px;width:30px;height:37.5px;overflow:visible}}
.o .cr{{transform:scale(0);transform-origin:16px 14px}}.o .di{{transform:scale(0);transform-origin:16px 25px}}.o .ck{{stroke-dasharray:1;stroke-dashoffset:1.02;opacity:0}}
.on .o::before{{opacity:0}}.on .cr,.on .di{{transform:none}}.on .ck{{stroke-dashoffset:0;opacity:1}}
.pop .di{{animation:fill .16s ease-out}}.pop .ck{{animation:draw .2s .08s ease-out backwards}}.pop .cr{{animation:crown .3s .22s cubic-bezier(.3,.7,.3,1) backwards}}
@keyframes fill{{from{{transform:scale(.2)}}}}@keyframes draw{{0%{{stroke-dashoffset:1.02;opacity:0}}1%{{opacity:1}}}}@keyframes crown{{0%{{transform:scale(.6,0)}}55%{{transform:scale(1.12,1.4)}}78%{{transform:scale(.97,.88)}}100%{{transform:none}}}}
li strong{{display:block;font-weight:600;font-size:16.5px;line-height:1.25;transition:color .2s}}li small{{font-size:14px;color:var(--soft)}}
.on strong{{color:#7688AB}}
nav{{position:absolute;inset:auto 0 0;height:64px;background:#fff;border-top:1px solid var(--line);display:flex;justify-content:space-around;align-items:center;font-size:13px;font-weight:600;color:var(--soft)}}nav b{{color:var(--blue)}}
.note{{margin:12px 20px 0;font-size:13px;color:var(--soft)}}
#him{{position:absolute;left:0;top:0;width:290px;height:313px;overflow:visible;pointer-events:none;z-index:6;visibility:hidden;will-change:transform}}
/* The home screen, the only place the character appears. */
#home{{position:absolute;inset:0;z-index:7;background:linear-gradient(170deg,#8EC5F4,#C9B8F2 55%,#F7C3C9);transition:opacity .22s,visibility 0s .22s;opacity:0;visibility:hidden}}
#home.up{{opacity:1;visibility:visible;transition:none}}
#home div{{display:grid;grid-template-columns:repeat(4,1fr);gap:24px 0;padding:74px 14px 0}}
.a{{display:grid;justify-items:center;align-content:start;gap:6px;border:0;background:none;padding:0;font-size:13px;color:#1B2547}}
.a i{{display:grid;place-items:center;width:62px;height:62px;border-radius:15px;color:#fff}}.a i svg{{width:32px;height:32px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}}
.a>svg{{width:62px;height:62px;overflow:visible;transform-origin:center;transition:transform .12s;filter:drop-shadow(0 3px 5px #7a3b0055)}}.a:active>svg{{transform:scale(.93)}}#go{{font-weight:700;cursor:pointer}}
.big{{position:absolute;width:190px;height:190px;left:0;top:0}}.big svg{{position:static}}#open{{position:absolute;inset:0;background:var(--page);z-index:5;visibility:hidden}}
</style>
<ul id="list"></ul><p class="note">Sample list. Tap a circle, and finish them all.</p>
<nav aria-hidden="true"><span>Calendar</span><b>Goals</b><span>Shuls</span><span>Shabbos</span><span>More</span></nav>
<div id="home" class="up"><div id="apps"></div></div>
<div id="open" aria-hidden="true"><div class="big" id="big"><svg viewBox="0 0 200 200" width="190" height="190"><clipPath id="tc"><path d="{T}"/></clipPath><path d="{T}" fill="url(#tile)"/><g clip-path="url(#tc)"><g id="q-cam"><path id="q-side" d="{P['side']}" fill="#B4CFFC"/><g id="q-bot"><path d="{P['bottom']}" fill="#fff"/><path d="{P['bottomGaps']}" fill="#CBDDFB"/></g><g id="q-top"><path d="{P['top']}" fill="#fff"/><path d="{P['topGaps']}" fill="#CBDDFB"/></g></g>
<circle id="q-ring" cx="66" cy="101" r="13.500" fill="#1D4A9A" fill-opacity=".45" stroke="#fff" stroke-width="4.500"/><circle id="q-rip" cx="66" cy="101" r="16" fill="none" stroke="#9BE58A" stroke-width="4"/>
<g id="q-done"><g id="q-cr"><g transform="translate(66 88) scale(.18) translate(-100 -63)" fill="#3CC463"><path d="{C}"/></g></g><circle cx="66" cy="101" r="15.750" fill="#3CC463"/><path id="q-ck" pathLength="1" stroke-dasharray="1" d="M59 101.400L64 106.400L73.400 96" fill="none" stroke="#fff" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/></g></g></svg></div></div>
<svg id="him" viewBox="0 0 200 216" aria-hidden="true"><path d="{C}" fill="url(#crown)"/><path d="{F}" fill="url(#skin)"/><path d="M34 104C39 90 49 80 62 74" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="7" stroke-linecap="round"/>
<g id="h-eyes"><ellipse cx="70" cy="93" rx="25" ry="30" fill="#fff" stroke="{k}" stroke-width="2.500"/><g id="h-p1"><circle cx="75" cy="97" r="14" fill="{k}"/><circle cx="80" cy="91" r="4.600" fill="#fff"/></g><ellipse cx="129" cy="89" rx="28" ry="34" fill="#fff" stroke="{k}" stroke-width="2.500"/><g id="h-p2"><circle cx="134" cy="93" r="15.500" fill="{k}"/><circle cx="140" cy="86" r="5" fill="#fff"/></g></g>
<g id="h-shut" fill="none" stroke="{k}" stroke-width="9" stroke-linecap="round"><path d="M48 100C56 78 84 78 92 100M106 97C114 73 146 73 154 97"/></g>
<g id="h-o"><ellipse cx="102" cy="153" rx="12" ry="14" fill="#7C1430" stroke="{k}" stroke-width="6"/></g>
<g id="h-grin"><clipPath id="mc"><path d="M22 126C66 146 134 146 180 120C184 172 146 201 103 201C60 201 22 176 22 126Z"/></clipPath><g clip-path="url(#mc)"><rect y="110" width="200" height="100" fill="#A91C3E"/><path d="M56 214C62 170 144 166 152 214Z" fill="#FF7D8C"/><path d="M10 112H190V136C134 160 66 160 10 142Z" fill="#fff"/><path d="M58 136V160M80 140V162M103 141V163M126 140V161M148 134V157" stroke="#D5DEEA" stroke-width="2.500"/></g><path d="M22 126C66 146 134 146 180 120C184 172 146 201 103 201C60 201 22 176 22 126Z" fill="none" stroke="{k}" stroke-width="7" stroke-linejoin="round"/></g></svg>
</section>
<style>
aside{{padding:26px 20px 40px}}h1{{font-size:32px;line-height:1.05;margin:0 0 10px}}aside p{{margin:0 0 18px;color:var(--soft)}}
.acts{{display:grid;gap:10px}}.acts button{{min-height:48px;border-radius:15px;border:2px solid var(--line);background:#fff;font-weight:600;padding:0 14px}}
.acts button:first-child{{background:var(--blue);border-color:var(--blue);color:#fff}}
</style>
<aside><h1>Rimon, the dot in the ב</h1><p>Tap the icon to see the opening. Then finish the list and watch the logo.</p>
<div class="acts"><button id="b-open">Back to the home screen</button><button id="b-all">Finish the whole day</button><button id="b-reset">Start over</button></div>
</aside>
</main>
<script>{{
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,app=$('app'),home=$('home'),him=$('him');
const items=[['Shacharis','Before 9:20 AM'],['Daf Yomi','45 minutes'],['Call Savta','Any time today'],['Laundry','Day four'],['Order challahs for Shabbos','Before 5 PM'],['Go for a run','2 of 3 this week']];
const start=[1,1,0,0,0,0];let done=[...start],run=0;
$('list').innerHTML=items.map(([a,b],i)=>`<li><button data-i="${{i}}"><span class="o"><svg viewBox="0 0 32 40" aria-hidden="true"><g class="cr"><g transform="translate(16 13.6) scale(.158) translate(-100 -63)" fill="#2BAA54"><path d="{C}"/></g></g><circle class="di" cx="16" cy="25" r="14" fill="#2BAA54"/><path class="ck" pathLength="1" d="M9.800 25.400L14.200 29.800L22.600 20.600" fill="none" stroke="#fff" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span><strong>${{a}}</strong><small>${{b}}</small></span></button></li>`).join('');
const rows=[...document.querySelectorAll('#list button')];
const words=n=>n===0?['A fresh day','6 things to do']:n<4?[`${{n}} of 6 done`,'Nice start']:n<6?[`${{n}} of 6 done`,n===5?'One more':'Getting there']:['All done','Beseder.'];
function draw(){{const n=done.filter(Boolean).length,[a,b]=words(n);$('head').textContent=a;$('sub').textContent=b;$('fill').style.width=n/6*100+'%';
 rows.forEach((r,i)=>{{r.classList.toggle('on',!!done[i]);r.setAttribute('aria-pressed',!!done[i])}})}}
const box=e=>{{const a=app.getBoundingClientRect(),r=e.getBoundingClientRect();return{{x:r.left-a.left+r.width/2,y:r.top-a.top+r.height/2,w:r.width}}}},nap=t=>new Promise(r=>setTimeout(r,t));
const G={{Mail:['#3D8BEA','<rect x="4" y="7" width="24" height="18" rx="3"/><path d="M5 9l11 9 11-9"/>'],Photos:['#E8637F','<rect x="4" y="6" width="24" height="20" rx="4"/><path d="M5 23l7-8 5 5 4-4 6 7"/>'],Maps:['#34A877','<path d="M16 28s9-8 9-15a9 9 0 10-18 0c0 7 9 15 9 15z"/><circle cx="16" cy="13" r="3"/>'],Clock:['#2E3350','<circle cx="16" cy="16" r="12"/><path d="M16 9v7l5 3"/>'],Notes:['#F0A93A','<path d="M8 4h16v24H8zM12 11h8M12 16h8M12 21h5"/>'],Music:['#9A5BE0','<circle cx="10" cy="23" r="4"/><circle cx="23" cy="20" r="4"/><path d="M14 23V8l13-3v15"/>'],Weather:['#4DB0E8','<circle cx="16" cy="16" r="6"/><path d="M16 3v3M16 26v3M3 16h3M26 16h3M7 7l2 2M23 23l2 2M25 7l-2 2M9 23l-2 2"/>']}};
$('apps').innerHTML=['Mail','Photos','Maps','Clock','Notes','Beseder','Music','Weather'].map(n=>n==='Beseder'?'<button class="a" id="go" aria-label="Open Beseder"><svg aria-hidden="true"><use href="#icon"/></svg>Beseder</button>':`<span class="a" aria-hidden="true"><i style="background:${{G[n][0]}}"><svg viewBox="0 0 32 32">${{G[n][1]}}</svg></i>${{n}}</span>`).join('');
// Small math helpers for the two bigger movements.
const E={{o:t=>1-(1-t)**3,i:t=>t*t,q:t=>t**3,io:t=>t<.5?2*t*t:1-2*(1-t)**2,b:t=>1+3.2*(t-1)**3+2.2*(t-1)**2}},at=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a))),mix=(a,b,k)=>a+(b-a)*k;
// Follow a list of [time, ...values, ease into it].
const KF=(t,L)=>{{if(t<=L[0][0])return L[0].slice(1);for(let n=1;n<L.length;n++)if(t<=L[n][0]){{const a=L[n-1],b=L[n],w=typeof b.at(-1)==='string',k=E[w?b.at(-1):'io'](at(t,a[0],b[0]));return b.slice(1,w?-1:undefined).map((v,i)=>mix(a[i+1],v,k))}}return L.at(-1).filter((v,i)=>i&&typeof v!=='string')}};
const T=(e,x,y,sx,sy,cx,cy,r=0)=>e.setAttribute('transform',`translate(${{x+cx}} ${{y+cy}}) rotate(${{r}}) scale(${{sx}} ${{sy}}) translate(${{-cx}} ${{-cy}})`),O=(i,v)=>$(i).setAttribute('opacity',+v);
const play=(ms,f,live)=>new Promise(r=>{{const s=performance.now(),go=n=>{{if(!live())return r(false);const t=Math.max(0,n-s);f(Math.min(t,ms));t<ms?requestAnimationFrame(go):r(true)}};requestAnimationFrame(go)}});
// Everything is done. Rimon jumps out of the logo, is far too happy about it, and goes back to being the dot.
const JUMP=2300;function leap(t){{const d=box($('spot')),cx=app.clientWidth/2,top=-app.getBoundingClientRect().top,cy=Math.max(290,Math.min(top+innerHeight*.5,app.clientHeight-220)),big=Math.min(1.16,(app.clientWidth+26)/290),s0=d.w/290;
 const [x,y,s,r]=KF(t,[[0,d.x,d.y,s0,0],[130,d.x,d.y+3,s0*1.5,-14,'o'],[430,cx,cy-46,big*1.06,10,'o'],[560,cx,cy+8,big*.97,-4],[660,cx,cy,big,0],[1700,cx,cy,big,0],[1810,cx+6,cy+16,big*1.05,5,'o'],[2140,d.x,d.y,s0,-370,'i'],[JUMP,d.x,d.y,s0,-360]]);
 const laugh=at(t,900,1000)*(1-at(t,1600,1700)),h=Math.sin(t/38)*laugh,sq=KF(t,[[0,1,1],[100,1.25,.75],[260,.84,1.2],[430,.92,1.1],[560,1.16,.84],[680,.96,1.05],[780,1,1],[1700,1,1],[1810,1.14,.86],[1960,.86,1.16],[2140,1,1]]);
 him.style.transform=`translate(${{x-145}}px,${{y-156+h*9}}px) rotate(${{r+h*2.2}}deg) scale(${{s*(sq[0]+h*.018)}},${{s*(sq[1]-h*.03)}})`;
 const g=KF(t,[[470,0],[700,1,'b'],[1720,1],[1840,.75]])[0];O('h-o',t<490);O('h-grin',t>=490);T($('h-grin'),0,0,mix(.3,1,g),Math.max(.05,g),102,150);
 const eye=KF(t,[[430,1],[600,1.22,'o'],[760,1.1],[JUMP,1.1]])[0],shut=t>920&&t<1660;T($('h-eyes'),0,0,eye,eye,100,100);O('h-eyes',!shut);O('h-shut',shut);
 const p=KF(t,[[430,0,0],[560,-4,-8],[760,0,0],[1660,0,0],[1790,-12,-9],[JUMP,-12,-9]]);for(const i of['h-p1','h-p2'])$(i).setAttribute('transform',`translate(${{p[0]}} ${{p[1]}})`);
 him.style.visibility=t<2150?'visible':'hidden';$('spot').style.visibility=t<2140?'hidden':'visible';const m=at(t,2140,JUMP);$('mark').style.transform=t<2140?'':`scale(${{1+Math.sin(m*Math.PI)*.16}})`}}
const back=()=>{{him.style.visibility='hidden';$('spot').style.visibility='';$('mark').style.transform=''}};
async function party(){{const me=++run;if(calm)return;await play(JUMP,leap,()=>me===run);if(me===run)back()}}
function tap(i,quiet){{done[i]=done[i]?0:1;const r=rows[i];r.classList.remove('pop');if(done[i]&&!quiet){{void r.offsetWidth;r.classList.add('pop')}}
 const all=done.every(Boolean);run++;back();draw();if(all&&!quiet){{const me=run;setTimeout(()=>{{if(me===run)party()}},620)}}keep()}}
$('list').addEventListener('click',e=>{{const b=e.target.closest('button');if(b)tap(+b.dataset.i)}});
// The opening: 2.4 seconds. BESEDER in one line, BE jumps on top, a to-do bounces in, and it gets done. A tap skips it.
const OPEN=2420,J=960,HIT=1380;function story(t){{const j=t/J,c=KF(j,[[0,52.5,-6.9,.7],[.5,52.5,-6.9,.7],[.74,0,-25,1],[.8,0,-25,1],[.95,0,0,1]]),push=t>HIT?Math.exp(-(t-HIT)/90)*Math.cos((t-HIT)/45):0,boom=t>HIT?Math.exp(-(t-HIT)/85)*Math.sin((t-HIT)/15):0;
 $('q-cam').setAttribute('transform',`translate(${{c[0]+boom*4}} ${{c[1]+boom*2}}) scale(${{c[2]}})`);
 const B=KF(j,[[.12,-64.4,105.3,0,1,1],[.2,-64.4,105.3,0,1.1,.78,'o'],[.28,-64.4,89,-7,.97,1.05,'o'],[.35,-64.4,105.3,0,1,1,'i'],[.45,-64.4,105.3,5,1.16,.6,'o'],[.6,-19.3,12,-9,.95,1.1,'o'],[.72,0,50.6,0,1,1,'i'],[.78,0,58.6,0,1.17,.66,'o'],[.92,0,-5,0,.98,1.03,'o'],[1,0,0,0,1,1]]);T($('q-top'),B[0]-push*2,B[1]-push*7,B[3],B[4],51.7,73.7,B[2]-push*3);
 const q=KF(j,[[.72,1,1],[.78,1.05,.83,'o'],[.88,.98,1.05],[1,1,1]]);T($('q-bot'),0,push*4,q[0],q[1],100,179);
 $('q-side').setAttribute('transform',`translate(${{mix(125,0,E.o(at(t,800,1000)))+push*5}} 0)`);O('q-side',t>800);
 const D=KF(t,[[930,-98,-14,1,1],[1080,-52,9,1,1,'i'],[1120,-46,11,1.24,.74,'o'],[1230,-24,-4,.95,1.06,'o'],[1285,-27,-3,.84,1.14,'o'],[HIT,0,0,1.3,.8,'q']]);T($('q-ring'),D[0],D[1],D[2],D[3],66,101);O('q-ring',t>930&&t<HIT);
 const r=at(t,HIT,HIT+400);T($('q-rip'),0,0,1+E.o(r)*1.6,1+E.o(r)*1.6,66,101);O('q-rip',r&&r<1?1-r:0);
 const d=mix(1.35,1,E.b(at(t,HIT,HIT+220)));O('q-done',t>=HIT);T($('q-done'),0,0,d,d,66,101);const k=at(t,HIT+50,HIT+230);$('q-ck').setAttribute('stroke-dashoffset',1.02-k*1.02);O('q-ck',k>0);
 const w=KF(t,[[HIT+210,.6,0],[HIT+360,1.12,1.45,'o'],[HIT+440,.97,.88],[HIT+510,1,1]]);T($('q-cr'),0,0,w[0],w[1],66,88);
 const m=box($('mark')),x=app.clientWidth/2,y=Math.min(app.clientHeight,innerHeight)/2-20,f=E.io(at(t,2060,OPEN)),a=E.o(at(t,0,160));$('big').style.transform=`translate(${{mix(x,m.x,f)-95}}px,${{mix(y,m.y,f)-95}}px) scale(${{mix(1,m.w/190,f)*mix(.8,1,a)}})`;$('open').style.background=`rgba(217,235,255,${{1-at(t,2060,2360)}})`}}
let playing=0;const land=()=>{{$('open').style.visibility='hidden';$('mark').style.visibility=''}};
async function opening(){{const me=++playing;if(calm)return land();story(0);$('open').style.visibility='visible';$('mark').style.visibility='hidden';await nap(120);await play(OPEN,story,()=>me===playing);if(me===playing)land()}}
$('open').onclick=()=>{{playing++;land()}};
$('b-open').onclick=()=>{{app.scrollIntoView({{block:'start',behavior:calm?'auto':'smooth'}});home.classList.add('up')}};
$('go').onclick=()=>{{opening();home.classList.remove('up')}};
$('b-reset').onclick=()=>{{run++;back();done=[...start];rows.forEach(r=>r.classList.remove('pop'));draw();keep()}};
$('b-all').onclick=async()=>{{home.classList.remove('up');app.scrollIntoView({{block:'start',behavior:calm?'auto':'smooth'}});if(done.every(Boolean)){{run++;back();done=[...start];draw()}}await nap(calm?0:450);
 for(let i=0;i<6;i++)if(!done[i]){{tap(i);await nap(calm?0:260)}}}};
const hot=self.claude?.hot;function keep(){{hot?.snapshot(()=>({{done}}))}}
const boot=s=>{{if(Array.isArray(s?.done)&&s.done.length===6){{done=s.done}}draw();if(s?.done)home.classList.remove('up')}};
hot?.ready?hot.ready(boot):boot(hot?.data);
}}</script></body></html>'''
open('pomegranate-todos.html','w').write(html)
