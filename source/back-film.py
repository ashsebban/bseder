from back import *
EX='''
[data-play] .spot-ring{animation:sr .42s .72s cubic-bezier(.4,0,.2,1) backwards}@keyframes sr{from{opacity:0;stroke-dashoffset:1.05}8%{opacity:1}}
[data-play] .spot{animation:sp 1.9s forwards}@keyframes sp{0%,63%{transform:none}73%{transform:scale(.88);animation-timing-function:cubic-bezier(.3,0,.5,1)}84%{transform:scale(1.13);opacity:1;animation-timing-function:ease-out}100%{transform:scale(1.5);opacity:0}}
[data-play] .spot-fill{animation:sf .17s 1.5s cubic-bezier(.2,.7,.3,1) backwards}@keyframes sf{from{transform:scale(0)}}
[data-play][data-logo="six-checks"] .logo-stamp{animation-delay:1.24s}[data-play][data-logo="six-checks"] .logo-thump{animation-delay:1.5s}[data-play][data-logo="six-checks"] .logo-ring{animation:none}
[data-play] .nod{animation:nod .5s 3.02s}@keyframes nod{30%{transform:scale(1.035,.955)}62%{transform:scale(.988,1.018)}}
'''
for n,s,L in(('b-lu',luchos('q',True),3650),('b-six',six('z','soft',True),2150)):
    open(n+'.html','w').write(f'<meta charset=utf-8><style>{CSS}{EX}body{{margin:0;background:#DDE5F3;display:grid;place-items:center;height:100vh}}svg{{width:640px;height:640px}}</style>{s}<script>window.LEN={L};const A=document.getAnimations();A.forEach(a=>a.pause());window.T={{n:A.length}};window.frame=t=>A.forEach(a=>a.currentTime=t)</script>')
