import re
s=open('cu10.py').read()
s,n=re.subn(r"GL\['daven'\]='[^']*?'","GL['daven']='M7.500 3H19V21H7.500C4.300 21 4.300 16.800 7.500 16.800H19M7.500 3C6 3 5 4 5 5.500V18.800M12.200 5.600L15.200 10.900H9.200ZM12.200 12.700L9.200 7.400H15.200Z'",s);assert n==1
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a);s=s.replace(a,b)
r("'cup','book','clock'","'cup','cal','clock'")
r('<g id="star">{back}{mag}</g>','<g id="star">{mag}{back}</g>')
r("T0=i===4?OUT-90:L[i]-20,k=at(t,T0,T0+330)","T0=i===4?OUT-10:L[i]+50,k=at(t,T0,T0+380)")
r("-(i===4?16:13)+E.o(k)*7","-(i===4?21:20)+E.o(k)*9")
open('cu10.py','w').write(s)
