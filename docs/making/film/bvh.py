# reads a Kimodo motion (BVH) and prints the right arm as seen from the front: shoulder, elbow, wrist and their angles
import sys,re,numpy as np
def load(p):
    J=[];st=[];L=open(p).read().split('\n');i=0
    while not L[i].startswith('MOTION'):
        t=L[i].split()
        if t and t[0] in('ROOT','JOINT','End'): J.append(dict(n=t[1] if t[0]!='End' else J[st[-1]]['n']+'_end',p=st[-1] if st else -1,ch=[]));st.append(len(J)-1)
        elif t and t[0]=='OFFSET': J[st[-1]]['o']=np.array(t[1:4],float)
        elif t and t[0]=='CHANNELS': J[st[-1]]['ch']=t[2:]
        elif t and t[0]=='}': st.pop()
        i+=1
    dt=float(L[i+2].split()[-1]); M=np.array([l.split() for l in L[i+3:] if l.strip()],float); return J,M,dt
def R(a,d):
    c,s=np.cos(np.radians(d)),np.sin(np.radians(d)); return np.array({'X':[[1,0,0],[0,c,-s],[0,s,c]],'Y':[[c,0,s],[0,1,0],[-s,0,c]],'Z':[[c,-s,0],[s,c,0],[0,0,1]]}[a])
def fk(J,m):
    P={};W=[];k=0
    for j in J:
        r=np.eye(3);o=j['o'].copy();c=j['ch']
        if any('position' in x for x in c): o=np.zeros(3)
        for x in c:
            v=m[k];k+=1
            if 'position' in x: o['XYZ'.index(x[0])]+=v
            else: r=r@R(x[0],v)
        a,b=W[j['p']] if j['p']>=0 else (np.eye(3),np.zeros(3)); W.append((a@r,a@o+b)); P[j['n']]=W[-1][1]
    return P
if __name__=='__main__':
    for f in sys.argv[1:]:
        J,M,dt=load(f)
        if f==sys.argv[1]: print([j['n'] for j in J if re.search('Arm|Hand$|Shoulder|Head$|Hips',j['n'])])
        print(f,len(M),'frames',dt)
        for i in range(0,len(M),9):
            P=fk(J,M[i]); side=P['RightArm']-P['LeftArm']; side[1]=0; side/=np.linalg.norm(side); v=lambda a,b:(lambda d:(d@side,d[1]))(P[b]-P[a]); u,w=v('RightArm','RightForeArm'),v('RightForeArm','RightHand'); print(f'{i*dt:.1f}s upper {np.degrees(np.arctan2(u[1],u[0])):.0f} fore {np.degrees(np.arctan2(w[1],w[0])):.0f} hand out {v("RightArm","RightHand")[0]:.0f} up {v("RightArm","RightHand")[1]:.0f}',end=' | ')
        print()
