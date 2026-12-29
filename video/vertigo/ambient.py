# Original ambient bed, synthesised here (no samples, no licences). usage: ambient.py out.wav seconds
import sys,numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
sr=48000;D=float(sys.argv[2]);n=int(sr*D);rng=np.random.default_rng(4);t=np.arange(n)/sr
ch=[[110,164.81,220,261.63],[87.31,174.61,220,261.63],[130.81,196,246.94,329.63],[98,146.83,196,246.94]];seg=14.
L=np.zeros(n);R=np.zeros(n)
for k in range(int(D/seg)+2):
    a=int(max(0,(k*seg-4)*sr));b=int(min(n,(k*seg+seg+4)*sr))
    if a>=n:break
    x=t[a:b];u=x-(k*seg-4);env=np.clip(u/6,0,1)*np.clip((seg+8-u)/6,0,1);env=env*env*(3-2*env)
    for j,f in enumerate(ch[k%4]):
        for d,(p,q) in ((-.13,(.8,.4)),(.17,(.4,.8))):
            w=(np.sin(6.28318*(f+d)*x+j)+.22*np.sin(6.28318*2*(f-d)*x+j*2))*env*(1+.25*np.sin(6.28318*.07*x+j))/(1+j*.35);L[a:b]+=w*p;R[a:b]+=w*q
no=sosfilt(butter(2,[180,900],'band',fs=sr,output='sos'),rng.standard_normal(n))*.25*(1+.5*np.sin(6.28318*.03*t))
s=np.stack([L+no,R+np.roll(no,911)],1);s/=np.abs(s).max();f=np.clip(np.minimum(t/3,(D-t)/4),0,1)[:,None]
wavfile.write(sys.argv[1],sr,(s*f*.16*32767).astype('i2'))
