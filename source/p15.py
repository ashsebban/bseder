s=open('cu14.py').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:70]);s=s.replace(a,b)
r("HIT=L[2]-95","HIT=L[2]-205");r("window.LEN=END;","window.LEN=END;P[2].parentNode.appendChild(P[2]);")
r("k4=at(t,L[2]-300,L[2]),u=k4,cx=101,cy=168,sx=34,sy=196;","k4=at(t,L[2]-360,L[2]),u=k4,cx=96,cy=153,sx=-4,sy=163;")
r("r=mix(-46,0,u)","r=mix(-14,0,u)-Math.sin(u*Math.PI)*8")
r("f=i===2?300:FLY","f=i===2?360:FLY")
r("[HIT+190,-.75,'o'],[HIT+560,0]","[HIT+90,.35],[HIT+260,-.7,'o'],[HIT+600,0]")
r("Math.sin(at(t,HIT,HIT+520)*Math.PI)*9);y=d.y+h[1]*q+40*(1-e)","Math.sin(at(t,HIT,HIT+520)*Math.PI)*8);y=d.y+h[1]*q+40*(1-e)+(t<HIT?0:Math.sin(at(t,HIT,HIT+460)*Math.PI)*13)")
r("5:1010,2:1640","5:1010,2:1660")
s=s.replace("'cu14.html'","'cu15.html'")
open('cu15.py','w').write(s)
