from back import *
h=f'<meta charset=utf-8><style>{CSS}</style><body style="margin:0;background:#DDE5F3;font:600 20px DejaVu Sans,sans-serif;color:#1B2A5A;width:1400px;padding:30px;box-sizing:border-box"><div style="display:grid;grid-template-columns:repeat(4,1fr)">'
n=0
for t,f in(('Luchos',luchos),('Six, no circle',lambda k:six(k,'pure')),('Six, soft circle',lambda k:six(k)),('Six, ring',lambda k:six(k,'ring'))):
    n+=1;h+=f'<div style="text-align:center">{t}<div style="width:300px;margin:14px auto">{f(f"a{n}")}</div><div style="display:flex;gap:20px;justify-content:center;align-items:center"><div style="width:80px">{f(f"b{n}")}</div><div style="width:44px">{f(f"c{n}")}</div></div></div>'
open('back.html','w').write(h)
