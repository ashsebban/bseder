s=open('cu13.py').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]);s=s.replace(a,b)
r("const FLY=250,IN=L[4],OUT=IN+400,WAVE=OUT+520","const FLY=250,IN=L[4],OUT=IN+400,WAVE=OUT+500,HIT=L[5]-95")
a=s.index("  if(i===1){ //");b=s.index("  else if(i===4){",a)
s=s[:a]+'''  // LOVE, no time to even try: the only slow one in a rush. Leans toward its spot, never gets there, waits.
  if(i===1){const A=700,k2=at(t,A,A+620),e=1-(1-k2)**3,m=kf(t,[[A,-.5],[A+620,-.1,'o'],[HIT-20,.62],[HIT+260,-.22,'o'],[HIT+620,0]]),q=NEAR+(1-NEAR)*m;
   x=d.x+h[0]*q+42*(1-e);y=d.y+h[1]*q-16*(1-e);r=h[2]*q+22*(1-e)+Math.sin(t/210)*2.4*(1-at(t,WAVE-200,WAVE+200));s=1;sq=0;p.style.visibility=t>A?'visible':'hidden'}
  // REST, something else comes first: a hair away when the cart cuts in and sends it spinning
  else if(i===3){const m=t<HIT?1:kf(t,[[HIT,.8],[HIT+190,-.75,'o'],[HIT+560,0]]),k3=at(t,HIT-430,HIT),e=1-(1-k3)**2,q=NEAR+(1-NEAR)*(t<HIT?.8*e:m);
   x=d.x+h[0]*q+26*(1-e)+(t<HIT?0:Math.sin(at(t,HIT,HIT+520)*Math.PI)*9);y=d.y+h[1]*q+40*(1-e);r=h[2]*q+18*(1-e)+(t<HIT?0:360*E.o(at(t,HIT,HIT+720)))+wob(t-HIT-600,70,120)*6;s=1;sq=wob(t-HIT,24,65)*.13;p.style.visibility=t>HIT-430?'visible':'hidden'}
  // the cart: in a hurry, straight through
  else if(i===5){const k4=at(t,L[5]-300,L[5]),u=k4,cx=101,cy=168,sx=34,sy=196;x=(1-u)**2*sx+2*u*(1-u)*cx+u*u*hx;y=(1-u)**2*sy+2*u*(1-u)*cy+u*u*hy;r=mix(-46,0,u)+(l>0?wob(l,40,90)*5:0);s=1}
'''+s[b:]
r("p.style.visibility=l>-FLY?'visible':'hidden';p.setAttribute('opacity',at(l,-FLY,-FLY+60))","if(i===1||i===3)p.setAttribute('opacity',1);else{const f=i===5?300:FLY;p.style.visibility=l>-f?'visible':'hidden';p.setAttribute('opacity',at(l,-f,-f+60))}")
i=s.index("land={6:");j=s.index("}",i)+1
s=s[:i]+"land={6:290,7:370,8:520,9:595,10:670,11:810,0:930,2:1010,5:1640,1:1545,3:1545,4:2030}"+s[j:]
# only tiles that really land bump their neighbours
r("if(+j===i||u<=0||u>260)","if(+j===i||+j===1||+j===3||u<=0||u>260)")
r("open('cu13.html','w')","open('cu14.html','w')")
open('cu14.py','w').write(s)
