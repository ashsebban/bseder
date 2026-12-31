s=open('cu11.py').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a);s=s.replace(a,b)
r("'shul','daven','cart'","'shul','heart','cart'")
r("WAVE=OUT+640,END=WAVE+900","WAVE=OUT+560,END=WAVE+1130")
# the clock whirls every time there is no room: that is why it will not stick
r("window.frame=t=>{","const CLK=P[9].querySelector('.gl path'),HRT=P[1].querySelector('.gl path'),hand=(a,l)=>`M12 12.5L${12+Math.sin(a)*l} ${12.5-Math.cos(a)*l}`;\nwindow.frame=t=>{\n const w=[L[1],L[3],OUT].reduce((n,q)=>{const k=at(t,q-170,q+560);return n+k*k*(3-2*k)},0);CLK.setAttribute('d','M12 4A8.5 8.5 0 1 1 11.99 4Z'+hand(w*Math.PI*4,5.2)+hand(2.1+w*Math.PI*2,3.6));\n")
# love is the last picture to go: two heartbeats, then it leaves
r("const v=t-WAVE-ANG[i]*430,","const v=t-WAVE-(i===1?760:ANG[i]*430),beat=i===1?Math.sin(at(t,WAVE+330,WAVE+480)*Math.PI)*.8+Math.sin(at(t,WAVE+500,WAVE+690)*Math.PI):0,")
r("s*=1+up*.12;","s*=1+up*.12+beat*.09;")
r("scale(${Math.max(c,.001)}) translate(-12 -12.5)`","scale(${Math.max(c,.001)*(1+beat*.22)}) translate(-12 -12.5)`")
r("open('cu10.html','w')","open('cu11.html','w')")
open('cu11.py','w').write(s)
