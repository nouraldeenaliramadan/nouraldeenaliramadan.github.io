#!/usr/bin/env python3
"""Studio pass for the voice: voice.py raw.wav out.wav --cut 825.33 830.95
 1 removes the stumble (30 ms equal-power joint)  2 noise + late-room-reverb reduction (floor -13 dB, speech kept intact)
 3 EQ, de-esser, two-stage compression  4 two-pass loudness to -14 LUFS, -1 dBTP"""
import sys,json,subprocess as sp,numpy as np,re
from scipy.signal import stft,istft
from scipy.ndimage import uniform_filter
a=sys.argv;cuts=[(float(a[i+1]),float(a[i+2])) for i in range(len(a)) if a[i]=='--cut'];sr=48000
x=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',a[1],'-ac','1','-ar',str(sr),'-af','highpass=f=70:poles=2','-f','f32le','-']),'f4').copy()
f=int(.03*sr);w=np.sin(np.linspace(0,np.pi/2,f))
for s,e in sorted(cuts,reverse=True):
    i,j=int(s*sr),int(e*sr);x=np.r_[x[:i-f],x[i-f:i]*w[::-1]+x[j-f:j]*w,x[j:]]
N=1024;H=256;out=np.zeros(len(x),'f4');B=60*sr;P=sr     # one-minute blocks with overlap, small memory
fr=None
for st in range(0,len(x),B):
    u=max(0,st-P);v=min(len(x),st+B+P);_,_,Z=stft(x[u:v],sr,nperseg=N,noverlap=N-H);p=np.abs(Z)**2
    noise=np.percentile(uniform_filter(p,(1,9)),6,axis=1,keepdims=True)*2.2
    late=np.zeros_like(p);D=9;k=10**(-6*(D*H/sr)/.38);sm=np.zeros(p.shape[0]);al=.55      # RT60 about .38 s, late part from 48 ms
    S=np.zeros_like(p)
    for t in range(p.shape[1]):sm=al*sm+(1-al)*p[:,t];S[:,t]=sm
    late[:,D:]=S[:,:-D]*k*1.0
    G=np.sqrt(np.clip(1-(noise+late)/(p+1e-14),10**(-13/10),1));G=uniform_filter(G,(3,3))
    _,y=istft(Z*G,sr,nperseg=N,noverlap=N-H);y=y[:v-u];e=min(len(x),st+B);out[st:e]=y[st-u:e-u]
ch=("equalizer=f=240:t=q:w=1.0:g=-2.5,equalizer=f=480:t=q:w=1.2:g=-1.8,equalizer=f=120:t=q:w=.9:g=1.5,equalizer=f=3600:t=q:w=.9:g=2.2,highshelf=f=9500:g=2.5,"
    "deesser=i=0.35:m=0.5:f=0.5,volume=12dB,acompressor=threshold=-24dB:ratio=2.2:attack=18:release=180:knee=6,acompressor=threshold=-14dB:ratio=3:attack=4:release=90:knee=4")
raw=out.astype('f4').tobytes();inp=['-f','f32le','-ar',str(sr),'-ac','1','-i','-']
r=sp.run(['ffmpeg','-hide_banner',*inp,'-af',ch+',loudnorm=I=-14:TP=-1.2:LRA=9:print_format=json','-f','null','-'],input=raw,capture_output=True).stderr.decode()
m=json.loads(r[r.rindex('{'):r.rindex('}')+1]);print(m)
sp.run(['ffmpeg','-v','error','-y',*inp,'-af',ch+f",loudnorm=I=-14:TP=-1.2:LRA=9:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']},alimiter=limit=0.87:level=0,aresample={sr}",'-c:a','pcm_s24le',a[2]],input=raw,check=True)
