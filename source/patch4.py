import re
ns={};exec(compile(open('d7.py').read(),'d7','exec'),ns);sv=ns['svg'];B=lambda x:x.replace('{','{{').replace('}','}}')
def cutel(x,a,b):
    i=x.index(a);j=x.index(b,i);return x[:i]+x[j:]
hero=sv[sv.index('<g id="shake">'):sv.index('</g><g id="hits">')];hero='<g id="hero">'+hero
hero=cutel(hero,'<circle id="disc"','<g id="pom"');hero=cutel(hero,'<g id="al">','<g id="crown">')
hero=re.sub(r'<path id="(chk|sleep|eh)"[^>]*/>','',hero);hero=re.sub(r'<g id="browl">.*?</g>','',hero)
assert hero.count('<g')==hero.count('</g>'),(hero.count('<g'),hero.count('</g>'))
hits=re.search(r'<g id="hits">.*?</g>',sv,re.S)[0]+re.search(r'<g id="glass".*?</g>',sv,re.S)[0]
art='<path id="smear" fill="#fff" opacity="0" filter="url(#bl)"/>'+hero+hits
art=art.replace('url(#pc)','url(#crown)').replace('url(#ps)','url(#skin)');art=re.sub(r'id="(\w+)"',r'id="r-\1"',art).replace('url(#le)','url(#r-le)').replace('url(#bl)','url(#r-bl)').replace('class="pu"','class="r-pu"').replace('class="hit"','class="r-hit"').replace('class="st"','class="r-st"')
art='<filter id="r-bl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>'+art
s=open('todo4.py').read()
def cut(a,b,new,incl=False):
    global s
    assert s.count(a)>=1,a
    i=s.index(a);j=s.index(b,i)+(len(b) if incl else 0);s=s[:i]+new+s[j:]
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]);s=s.replace(a,b)
cut('#him{{position','/* The home screen','')
rep('.big{{position:absolute;width:190px;height:190px;left:0;top:0}}','.big{{position:absolute;width:190px;height:190px;left:0;top:0;z-index:6;pointer-events:none;visibility:hidden}}')
rep('<div id="open" aria-hidden="true"><div class="big" id="big">','<div id="open" aria-hidden="true"></div><div class="big" id="big" aria-hidden="true">')
rep('</g></g></svg></div></div>\n','</g>'+B(art)+'</g></svg></div>\n')
cut('<svg id="him"','</svg>\n','',True)
rep("home=$('home'),him=$('him');","home=$('home');")
cut("// Everything is done. Rimon","function tap(",B(open('gag.js').read()))
rep("const land=()=>{{$('open').style.visibility='hidden';","const land=()=>{{$('open').style.visibility=$('big').style.visibility='hidden';")
rep("return land();story(0);$('open').style.visibility='visible';","return land();rest();story(0);$('open').style.visibility=$('big').style.visibility='visible';")
rep("finishing everything makes the pomegranate jump out of the logo with a huge grin.","finishing everything makes the pomegranate grow inside the logo, bump into the glass and slide down.")
open('todo4.py','w').write(s)
