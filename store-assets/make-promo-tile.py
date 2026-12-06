from PIL import Image, ImageDraw, ImageFont, ImageFilter
import random
S=4; W,H=440*S,280*S
bg=Image.new('RGB',(W,H))
px=bg.load()
top=(4,9,22); bot=(10,28,70)
for y in range(H):
    t=y/(H-1)
    c=tuple(int(top[i]+(bot[i]-top[i])*t) for i in range(3))
    for x in range(W): px[x,y]=c
# resplandor central
glow=Image.new('RGB',(W,H),(0,0,0)); gd=ImageDraw.Draw(glow)
gd.ellipse((W*0.25,H*0.02,W*0.75,H*0.62),fill=(30,70,190))
glow=glow.filter(ImageFilter.GaussianBlur(70*S/2))
from PIL import ImageChops
bg=ImageChops.add(bg,glow.point(lambda v:int(v*0.55)))
# estrellas
random.seed(7); d=ImageDraw.Draw(bg)
for _ in range(110):
    x=random.randint(0,W-1); y=random.randint(0,H-1); r=random.choice([1,1,1,2,2,3])*S/2
    a=random.randint(90,230)
    d.ellipse((x-r,y-r,x+r,y+r),fill=(a,a,min(255,a+25)))
# arco orbital inferior
arc=Image.new('RGBA',(W,H),(0,0,0,0)); ad=ImageDraw.Draw(arc)
ad.ellipse((-W*0.25,H*0.945,W*1.25,H*2.2),outline=(45,212,191,150),width=int(2.2*S))
ad.ellipse((-W*0.25,H*0.975,W*1.25,H*2.3),outline=(59,108,255,110),width=int(1.5*S))
bg=Image.alpha_composite(bg.convert('RGBA'),arc)
# logo
logo=Image.open('ORBITALUX/assets/logo-512.png').convert('RGBA'); L=int(92*S)
logo=logo.resize((L,L),Image.LANCZOS)
bg.alpha_composite(logo,((W-L)//2,int(34*S)))
d=ImageDraw.Draw(bg)
f=ImageFont.truetype('/tmp/SpaceGrotesk.ttf',int(46*S)); f.set_variation_by_axes([700])
name='ORBITALUX'
sp=int(2.5*S)
widths=[d.textlength(ch,font=f) for ch in name]; tw=sum(widths)+sp*(len(name)-1)
x=(W-tw)/2; y=int(136*S)
for ch,w in zip(name,widths):
    col=(255,255,255) if name.index(ch)<6 else (45,212,191)
    d.text((x,y),ch,font=f,fill=col); x+=w+sp
f2=ImageFont.truetype('/tmp/Plex400.ttf',int(15*S))
t='Explore the planet. Understand the universe.'
d.text(((W-d.textlength(t,font=f2))/2,int(200*S)),t,font=f2,fill=(200,214,240))
f3=ImageFont.truetype('/tmp/Plex400.ttf',int(11.5*S))
t3='RESEARCH  ·  MISSIONS  ·  REPORTS'
tw3=d.textlength(t3,font=f3)+len(t3)*S*0.8
x=(W-tw3)/2; y=int(232*S)
for ch in t3:
    d.text((x,y),ch,font=f3,fill=(110,160,255)); x+=d.textlength(ch,font=f3)+S*0.8
out=bg.convert('RGB').resize((440,280),Image.LANCZOS)
out.save('/mnt/user-data/outputs/promo-tile-pequena-440x280.png','PNG'); print(out.size)
