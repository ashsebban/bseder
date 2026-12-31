s=open('cu15.py').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:70]);s=s.replace(a,b)
r("const A=700,k2=at(t,A,A+620)","const A=520,BK=1270,k2=at(t,A,A+560)")
r("[A+620,-.1,'o'],[HIT-20,.8],[HIT+260,-.22,'o'],[HIT+620,0]","[A+500,-.1,'o'],[BK-60,.8],[BK,.8],[BK+270,-.24,'o'],[BK+620,0]")
r("2:1660","2:1730");r("4:2030","4:2090")
s=s.replace("'cu15.html'","'cu16.html'");open('cu16.py','w').write(s)
