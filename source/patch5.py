exec(open('patch4.py').read())
s=open('todo4.py').read()
rep('<path d="{T}" fill="url(#tile)"/><g clip-path="url(#tc)">','<path id="q-tile" d="{T}" fill="url(#tile)"/><g clip-path="url(#tc)">')
rep("await play(GAG,gag","await play(GAG(),gag") if "await play(GAG,gag" in s else None
# header and home screen show the chosen logo
rep('<svg class="f" id="spot"','<svg class="pm" viewBox="0 0 200 200" aria-hidden="true"><use href="#icon"/></svg><svg class="f" id="spot"')
rep('.mark .f{{','.pm,.rimon .mark>svg{{visibility:hidden}}.rimon .mark .pm{{visibility:inherit}}\n.mark .f{{')
rep('<svg aria-hidden="true"><use href="#icon"/></svg>Beseder</button>','<svg class="hb" viewBox="0 0 200 200" aria-hidden="true"><use href="#logo"/><svg x="48" y="72.600" width="36" height="45" viewBox="0 0 32 40"><use href="#mk"/></svg></svg><svg class="hr" viewBox="0 0 200 200" aria-hidden="true"><use href="#icon"/></svg>Beseder</button>')
rep('#go{{font-weight:700;cursor:pointer}}','#go{{font-weight:700;cursor:pointer}}.hr,.rimon .hb{{display:none}}.rimon .hr{{display:block}}')
# opening for Rimon alone
rep("let playing=0;","""// Rimon alone: he peeks over the edge, looks both ways, sees you, and pops up. 2.4 seconds too.
function storyR(t){{const o={{t,...FULL,y:KF(t,[[120,250],[380,128,'o'],[1050,128],[1130,140],[1380,46,'o'],[1500,63],[1620,60.5]])[0],lid:at(t,1600,1760),f:t<1150?'smile':'grin',lx:KF(t,[[420,0],[490,-13],[660,-13],[740,10],[900,10],[970,0]])[0],bw:KF(t,[[960,0],[1010,-8,'o'],[1650,-8],[1750,0]])[0],shut:blinkAt(t,1000)}},q=KF(t,[[1050,1,1],[1130,1.08,.9],[1280,.93,1.09],[1480,1.07,.92],[1640,1,1]]);o.sx=q[0];o.sy=q[1];pose(o);place(t)}}
function place(t){{const m=box($('mark')),x=app.clientWidth/2,y=Math.min(app.clientHeight,innerHeight)/2-20,f=E.io(at(t,2060,OPEN)),a=E.o(at(t,0,160));$('big').style.transform=`translate(${{mix(x,m.x,f)-95}}px,${{mix(y,m.y,f)-95}}px) scale(${{mix(1,m.w/190,f)*mix(.8,1,a)}})`;$('open').style.background=`rgba(217,235,255,${{1-at(t,2060,2360)}})`}}
let playing=0;""")
i=s.index(" const m=box($('mark')),x=app.clientWidth/2,y=");j=s.index("}}\n",i);s=s[:i]+" place(t)"+s[j:]
rep("rest();story(0);","rest();const go=kind==='be'?story:storyR;go(0);");rep("play(OPEN,story,","play(OPEN,go,")
rep("\n</aside>",'\n<fieldset><legend>Which logo?</legend><div class="seg"><button id="s-be" aria-pressed="true">The ב, with him as the dot</button><button id="s-rimon" aria-pressed="false">Rimon on his own</button></div></fieldset></aside>')
rep(".acts button{{min-height:48px",".acts button,.seg button{{min-height:52px")
rep(".acts button:first-child","fieldset{{border:0;padding:0;margin:0 0 20px}}legend{{font-weight:600;padding:0 0 8px}}.seg{{display:grid;grid-template-columns:1fr 1fr;gap:10px}}.seg button{{line-height:1.2}}.seg [aria-pressed=true]{{border-color:var(--blue);background:#D3E4FF}}aside{{display:flex;flex-direction:column}}aside fieldset{{order:1}}.acts{{order:2}}\n.acts button:first-child")
rep("const hot=self","""const pick=k=>{{kind=k;app.classList.toggle('rimon',k==='rimon');for(const n of['be','rimon'])$('s-'+n).setAttribute('aria-pressed',n===k)}};
for(const k of['be','rimon'])$('s-'+k).onclick=()=>{{run++;back();playing++;land();pick(k);home.classList.add('up');keep();app.scrollIntoView({{block:'start',behavior:calm?'auto':'smooth'}})}};
const hot=self""")
rep("({{done}})","({{done,kind}})");rep("draw();if(s?.done)","if(s?.kind==='rimon')pick('rimon');draw();if(s?.done)")
rep("<h1>Rimon, the dot in the ב</h1><p>Tap the icon to see the opening. Then finish the list and watch the logo.</p>","<h1>One logo, everywhere</h1><p>Pick a logo. Tap it on the home screen, then finish the list and watch the corner.</p>")
rep("It starts on a phone home screen with a grinning green pomegranate as the app icon.","It compares two logos, a Hebrew letter bet with a crowned check inside, and a grinning green pomegranate. Each one is shown as the app icon on a home screen and as the logo in the app.")
rep("finishing everything makes the pomegranate grow inside the logo, bump into the glass and slide down.","finishing everything makes the pomegranate bump into the glass of the logo, slide down and peek back up.")
open('todo4.py','w').write(s)
