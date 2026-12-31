# body.glb + gallery-nathan.glb skeleton and walk -> visitor.glb. Same bone names and tracks; bone lengths follow the new body.
from glb import *
import sys
P='C:/tsAiWorkspace/portfolio/public/project-media/gallery-nathan.glb'; H=168.; CHIN,LIFT,WIDE,BACK=145.9,1.2,float(sys.argv[1]) if len(sys.argv)>1 else 0,.4
j,b=load(P); sk=j['skins'][0]; J=sk['joints']; nodes=j['nodes']
key=lambda i:nodes[i].get('name','').replace('rp_nathan_animated_003_walking_','').rsplit('_',1)[0]
K={key(i):i for i in J}; par={c:i for i,n in enumerate(nodes) for c in n.get('children',[])}
ibm=acc(j,b,sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1).astype(float)
W0={n:np.linalg.inv(ibm[k]) for k,n in enumerate(J)}
# joints measured on the new body, cm, y up, facing +z (left side; right is mirrored)
T={'hip':(0,90,0),'spine_01':(0,106.6,0),'spine_02':(0,123.2-0,0),'spine_03':(0,128,0),'neck':(0,140.5,0),'head':(0,149,1.2)}
T['spine_02']=(0,117.5,0)
S={'shoulder':(5,134.5,-1.5),'upperarm':(13.2,134,-1),'lowerarm':(16.8,113.4,-2.3),'hand':(23,89,1.2),
   'upperleg':(7.6,90,0),'lowerleg':(8.2,46.2,-1),'foot':(9,9.2,-4),'ball':(9.6,1.8,8)}
for k,(x,y,z) in S.items(): T[k+'_l']=(x,y,z); T[k+'_r']=(-x,y,z)
T={k:np.array(v,float) for k,v in T.items()}
def turn(a,c):
    a=a/np.linalg.norm(a); c=c/np.linalg.norm(c); v=np.cross(a,c); s=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+s+s@s/(1+a@c)
aim={f'{a}_{s}':f'{c}_{s}' for s in 'lr' for a,c in (('upperarm','lowerarm'),('lowerarm','hand'),('upperleg','lowerleg'),('lowerleg','foot'))}
B={}; ratio={}; delta={}; newt={}
def walk(n):                                              # parents first
    k=key(n); p=par.get(n); R0=W0[n][:3,:3]
    if p not in W0: B[n]=W0[n].copy(); delta[n]=np.eye(3)
    else:
        local=np.linalg.inv(W0[p])@W0[n]; t=local[:3,3]
        if k in T:
            pos=T[k]; t2=B[p][:3,:3].T@(pos-B[p][:3,3])
            if k.split('_')[0] in ('upperarm','lowerarm','hand','lowerleg','foot') and np.linalg.norm(t)>0: t2=t/np.linalg.norm(t)*np.linalg.norm(t2)
        else: t2=t*(.85 if 'twist' not in k else np.linalg.norm(T[aim[k.replace('_twist','')]]-T[k.replace('_twist','')])/np.linalg.norm(W0[K[aim[k.replace('_twist','')]]][:3,3]-W0[K[k.replace('_twist','')]][:3,3]))
        newt[n]=t2; d=delta[p]
        if k in aim: d=turn(W0[K[aim[k]]][:3,3]-W0[n][:3,3],T[aim[k]]-T[k])
        elif k.startswith('foot') and 'end' not in k: d=np.eye(3)
        delta[n]=d; m=np.eye(4); m[:3,:3]=d@R0; m[:3,3]=T[k] if k in T else (B[p]@np.append(t2,1))[:3]; B[n]=m
    for c in nodes[n].get('children',[]):
        if c in W0: walk(c)
walk(J[0])
# --- weights ---
bj,bb=load('body.glb'); pr=bj['meshes'][0]['primitives'][0]
v=acc(bj,bb,pr['attributes']['POSITION']).astype(float)*H+[0,H/2,0]; nr=acc(bj,bb,pr['attributes']['NORMAL']); uv=acc(bj,bb,pr['attributes']['TEXCOORD_0']); idx=acc(bj,bb,pr['indices'])
v[:,1]-=v[:,1].min()
# rounder, shorter chin like the drawing (the generated one was long and pointed): lift the chin tip, widen the jaw beside it
def bump(q,lo,mid,hi): return np.where(q<mid,np.clip((q-lo)/(mid-lo),0,1),np.clip((hi-q)/(hi-mid),0,1))**2*(3-2*np.where(q<mid,np.clip((q-lo)/(mid-lo),0,1),np.clip((hi-q)/(hi-mid),0,1)))
front=np.clip((v[:,2]-1)/3,0,1)*(np.abs(v[:,0])<7.5)
sink=np.interp(v[:,1],[139,CHIN,150.2],[0,1,0])*front; wide=bump(v[:,1],141,CHIN+.6,152)*front*np.clip((7-np.abs(v[:,0]))/3,0,1)
v[:,1]+=LIFT*sink; v[:,0]*=1+WIDE*wide; v[:,2]-=BACK*sink*np.clip((v[:,2]-6)/3,0,1)
x,y,z=v.T; ax=np.abs(x)
def st(q,a,c): t=np.clip((q-a)/(c-a),0,1); return t*t*(3-2*t)
wt={k:np.zeros(len(v)) for k in T}
s1,s2,s3,ne,he=st(y,96,106),st(y,108,116),st(y,119,128),st(y,138,144),st(y,143,151)
hair=st(-z,3,6); ne=ne*(1-hair)+hair*st(y,139,152); he=he*(1-hair)+hair*st(y,139,152)
chain=[('hip',1-s1),('spine_01',s1*(1-s2)),('spine_02',s1*s2*(1-s3)),('spine_03',s1*s2*s3*(1-ne)),('neck',s1*s2*s3*ne*(1-he)),('head',s1*s2*s3*ne*he)]
px=400-(y/H-.5)/.00135
edge=np.interp(px,[150,165,215,255,300,340,370,440],[.080,.078,.068,.069,.082,.096,.107,.108])*H
soft=np.interp(px,[165,215,250],[3.,2.2,.6]); arm=st(ax,edge-soft,edge+soft)*(1-st(y,137.5,141))*st(y,70,72)*(1-hair*st(y,112,116)*(ax<12.6))
leg=(1-st(y,80,97))*(1-arm); half=np.interp(y,[74,84],[.4,3.]); left=st(x,-half,half)
for k,w in chain: wt[k]+=w*(1-arm)*(1-leg)
def along(k,c,s): a,e=T[f'{k}_{s}'],T[f'{c}_{s}']; d=(e-a)/np.linalg.norm(e-a); return (v-e)@d
for s,side,ls in (('l',x>0,left),('r',x<0,1-left)):
    A=arm*side; e=st(along('upperarm','lowerarm',s),-4,4); h=st(along('lowerarm','hand',s),-2,2)
    wt['upperarm_'+s]+=A*(1-e); wt['lowerarm_'+s]+=A*e*(1-h); wt['hand_'+s]+=A*e*h
    kn=1-st(y,40,52); an=1-st(y,7,11); ba=st(z,6,10)
    G=leg*ls; wt['upperleg_'+s]+=G*(1-kn); wt['lowerleg_'+s]+=G*kn*(1-an); wt['foot_'+s]+=G*kn*an*(1-ba); wt['ball_'+s]+=G*kn*an*ba
names=list(wt); M=np.stack([wt[k] for k in names],1); order=np.argsort(-M,1)[:,:4]; ww=np.take_along_axis(M,order,1); assert ww.sum(1).min()>.9,ww.sum(1).min()
ww/=ww.sum(1,keepdims=True); jj=np.array([J.index(K[k]) for k in names])[order]
IB=np.stack([np.linalg.inv(B[n]) for n in J])
# --- nodes and tracks ---
out={k:j[k] for k in ('asset','scene','scenes','nodes','extensionsUsed') if k in j}; blob=bytearray(); views=[]; accs=[]
def add(a,ctype,typ,mm=False,target=None):
    while len(blob)%4: blob.append(0)
    raw=a.tobytes(); views.append({'buffer':0,'byteOffset':len(blob),'byteLength':len(raw),**({'target':target} if target else {})}); blob.extend(raw)
    d={'bufferView':len(views)-1,'componentType':ctype,'count':len(a),'type':typ}
    if mm: d['min']=a.min(0).reshape(-1).tolist(); d['max']=a.max(0).reshape(-1).tolist()
    accs.append(d); return len(accs)-1
def track(n,t):                                           # old local translation(s) -> new
    k=key(n)
    if k=='hip': return t*[.9,HY,.9]
    if k in('root',''): return t*.9
    return np.repeat(newt[n][None],len(t),0) if n in newt else t
def fk(ti,times_vals,ntr,verts=None):
    pass
def sample(an,data,ti):
    o={}
    for c in an['channels']:
        s=an['samplers'][c['sampler']]; tt=acc(j,data,s['input'])[:,0]; vv=acc(j,data,s['output']).astype(float); o.setdefault(c['target']['node'],{})[c['target']['path']]=np.array([np.interp(ti,tt,vv[:,q]) for q in range(vv.shape[1])])
    return o
def pose(ti,new):
    o=sample(j['animations'][0],b,ti); ov={}
    for n in J:
        nd=dict(nodes[n]); m=trs(nd); r=m[:3,:3]; t=m[:3,3]
        if n in o:
            if 'rotation' in o[n]: q=o[n]['rotation']; r=quat(q/np.linalg.norm(q))
            t=o[n].get('translation',t)
        if new: t=track(n,t[None])[0]
        m=np.eye(4); m[:3,:3]=r; m[:3,3]=t; ov[n]=m
    return worlds(j,ov)
times=np.linspace(0,2.2,23); HY=90/94.45
op=j['meshes'][0]['primitives'][0]['attributes']; ov=acc(j,b,op['POSITION']).astype(float); oj=acc(j,b,op['JOINTS_0']); ow=acc(j,b,op['WEIGHTS_0'])
def low(W,vv,jx,w,I): MM=np.stack([W[n] for n in J])@I; return np.einsum('va,vaij,vj->vi',w,MM[jx],np.c_[vv,np.ones(len(vv))])[:,1].min()
lo_old=[low(pose(t,False),ov,oj,ow,ibm) for t in times]; lo_new=[low(pose(t,True),v,jj,ww,IB) for t in times]
print('lowest point old',np.round([min(lo_old),max(lo_old)],1),'new',np.round([min(lo_new),max(lo_new)],1))
HY+=(np.median(lo_old)-np.median(lo_new))/93.; lo_new=[low(pose(t,True),v,jj,ww,IB) for t in times]; print('after lift',np.round([min(lo_new),max(lo_new)],1),'HY',round(HY,4))
an=j['animations'][0]; seen={}; ns=[]
for s in an['samplers']: ns.append(dict(s))
for c in an['channels']:
    s=ns[c['sampler']]; i=s['input']
    if i not in seen: seen[i]=add(acc(j,b,i),5126,'SCALAR',True)
    a=acc(j,b,s['output']); pth=c['target']['path']
    if pth=='translation': a=track(c['target']['node'],a.astype(float))
    s['output']=add(a.astype('<f4'),5126,{'translation':'VEC3','scale':'VEC3','rotation':'VEC4'}[pth]); s['input']=seen[i]
for n in J:
    m=trs(nodes[n]); m[:3,3]=track(n,m[:3,3][None])[0]; nd=nodes[n]
    if 'matrix' in nd: nd['matrix']=m.T.reshape(-1).tolist()
    else: nd['translation']=m[:3,3].tolist()
out['animations']=[{'name':an['name'],'channels':an['channels'],'samplers':ns}]
# one shared normal per point, so texture seams do not show as creases on the face
_,weld=np.unique(np.round(v,3),axis=0,return_inverse=True); weld=weld.reshape(-1); tri=idx.reshape(-1,3).astype(int)
fn=np.cross(v[tri[:,1]]-v[tri[:,0]],v[tri[:,2]]-v[tri[:,0]]); acc_n=np.zeros((weld.max()+1,3))
for q in range(3): np.add.at(acc_n,weld[tri[:,q]],fn)
nr=acc_n[weld]; nr=nr/np.maximum(np.linalg.norm(nr,axis=1,keepdims=True),1e-9)
out['meshes']=[{'name':'visitor','primitives':[{'attributes':{'POSITION':add(v.astype('<f4'),5126,'VEC3',True,34962),'NORMAL':add(nr.astype('<f4'),5126,'VEC3',False,34962),'TEXCOORD_0':add(uv.astype('<f4'),5126,'VEC2',False,34962),
  'JOINTS_0':add(jj.astype('<u2'),5123,'VEC4',False,34962),'WEIGHTS_0':add(ww.astype('<f4'),5126,'VEC4',False,34962)},'indices':add(idx.astype('<u2') if len(v)<65535 else idx,5123,'SCALAR',False,34963),'material':0,'mode':4}]}]
out['skins']=[{**sk,'inverseBindMatrices':add(IB.transpose(0,2,1).reshape(-1,16).astype('<f4'),5126,'MAT4')}]
im=bj['images'][0]; bv=bj['bufferViews'][im['bufferView']]; raw=bb[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]
while len(blob)%4: blob.append(0)
views.append({'buffer':0,'byteOffset':len(blob),'byteLength':len(raw)}); blob.extend(raw)
out['images']=[{'mimeType':im['mimeType'],'bufferView':len(views)-1}]; out['samplers']=[{'magFilter':9729,'minFilter':9987}]; out['textures']=[{'source':0,'sampler':0}]
out['materials']=[{'name':'visitor','doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.95}}]
out['asset']={'version':'2.0','generator':'rig.py','extras':{'note':'Body made from our own character drawing with TRELLIS (MIT). Skeleton and walk adapted from the asset below.',**j['asset'].get('extras',{})}}
while len(blob)%4: blob.append(0)
out['accessors']=accs; out['bufferViews']=views; out['buffers']=[{'byteLength':len(blob)}]
js=json.dumps(out,separators=(',',':')).encode(); js+=b' '*(-len(js)%4)
open('visitor.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(blob))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(blob),0x004E4942)+blob)
print('size',28+len(js)+len(blob))
