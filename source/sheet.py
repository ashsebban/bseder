import sys
from PIL import Image
n=sys.argv[1];fs=[int(x) for x in sys.argv[2].split(',')];c=int(sys.argv[3]);w=1960//c;R=-(-len(fs)//c)
s=Image.new('RGB',(w*c,w*R))
for i,f in enumerate(fs):s.paste(Image.open(f'{n}/{f:03d}.png').convert('RGB').resize((w-3,w-3)),(i%c*w,i//c*w))
s.save('ds.png')
