# Paint the approved drawing's face onto the baked atlas, even out skin stains, save atlas.png
import numpy as np
from PIL import Image, ImageFilter
col=np.load('color.npy')[...,:3]; pos=np.load('pos.npy')[...,:3]; nor=np.load('nor.npy')[...,:3]
col=np.where(col<=.0031308,col*12.92,1.055*np.clip(col,1e-6,None)**(1/2.4)-.055)   # baked values are linear
used=np.abs(nor).sum(-1)>.1
x,y,z=pos[...,0],pos[...,1],pos[...,2]
art=np.asarray(Image.open('../character/pose-hands3/out.png').convert('RGB'),'f4')/255
def blur(m,r): return np.asarray(Image.fromarray((np.clip(m,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)),'f4')/255
def step(v,a,b): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
Y=400-(z-.35)/.00045; X=250+x/.00045                       # pixel position in m1-face.png, where the landmarks were measured
v=np.interp(Y,[122,202,221,273,303,354,575],[236,325,361,450,489,560,848])
u=527+(X-250)*.00045/.0003225+np.interp(Y,[354,430],[0,5])
def sample(img,u,v):
    u=np.clip(u,0,img.shape[1]-1.001); v=np.clip(v,0,img.shape[0]-1.001); a,b=u.astype(int),v.astype(int); f,g=(u-a),(v-b)
    if img.ndim==3: f,g=f[...,None],g[...,None]
    return (img[b,a]*(1-f)+img[b,a+1]*f)*(1-g)+(img[b+1,a]*(1-f)+img[b+1,a+1]*f)*g
lum=col.mean(-1); warm=col[...,0]-col[...,2]
skin=used&(lum>.36)&(warm>.03)
front=step(-nor[...,1],.12,.45)
face=used&(((X-250)/92)**2+((Y-235)/125)**2<1)&(Y>118)&(Y<358)&(y<-.005)   # includes eyes and lips, which are not skin-coloured
chest=skin&(Y>=350)&(Y<580)&(np.abs(X-262)<75)&(y<.03)
hand=used&(z<.018)&(z>-.075)&(np.abs(x)>.1)
tone=np.array([.965,.775,.665],'f4'); shade=np.array([.90,.68,.56],'f4')
out=col.copy()
def oval(a,b,ca,cb,ra,rb): return ((a-ca)/ra)**2+((b-cb)/rb)**2<1
features=oval(X,Y,209,213,35,25)|oval(X,Y,291,213,35,25)|oval(X,Y,250,290,42,45)
areas=face&(skin|features)|chest
out[areas]=tone
out[used&(np.abs(X-262)<48)&(Y>362)&(Y<440)&(nor[...,1]<-.3)&(y<.03)]=tone   # dark specks on the neck
out[skin&(z>.25)]=tone                                     # ears, jaw and neck sides match the face
allskin=skin&~areas&(z<=.25)
out[allskin]=out[allskin]*.35+tone*.65*(.82+.18*np.clip(lum[allskin]/.75,0,1.1))[:,None]
h=hand&(lum<.5); out[h]=shade
# drawing shows skin (not hair/jacket) here; soft edge
artskin=((art.mean(-1)>.5)&(art[...,0]-art[...,2]>.12)).astype('f4')
artskin=np.asarray(Image.fromarray((artskin*255).astype('uint8')).filter(ImageFilter.MinFilter(17)),'f4')/255   # stay clear of drawn outlines and hair strands
yy,xx=np.mgrid[:art.shape[0],:art.shape[1]]
artfeat=oval(xx,yy,469,350,56,42)|oval(xx,yy,585,350,56,42)|oval(xx,yy,527,470,75,60)
inner=(((xx-527)/118)**2+((yy-390)/158)**2<1)&(yy>232)&((artskin>0)|artfeat)
artmask=blur(np.maximum(np.where((yy>600)&(yy<760),artskin,0),np.where(inner,1,0)),7)
w=(sample(artmask,u,v)*front*areas)[...,None]
out=out*(1-w)+sample(art,u,v)*w
# grow colours past the UV island edges so no seams show
rgb=Image.fromarray((np.clip(out,0,1)*255).astype('uint8')); a=np.asarray(rgb).copy(); m=used.copy()
for _ in range(10):
    for dy,dx in ((0,1),(0,-1),(1,0),(-1,0)):
        s=np.roll(a,(dy,dx),(0,1)); sm=np.roll(m,(dy,dx),(0,1)); f=sm&~m; a[f]=s[f]; m|=f
Image.fromarray(a[::-1]).save('atlas.png')
print('face px',int((w[...,0]>.5).sum()))
