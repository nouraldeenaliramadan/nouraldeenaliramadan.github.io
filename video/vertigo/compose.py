#!/usr/bin/env python3
"""compose.py part parts : put the graded presenter clip into the moving circle of the rendered film (segments, video only)."""
import sys,json,subprocess as sp,numpy as np,cv2,os
cv2.setNumThreads(1);R='./';I,NP=int(sys.argv[1]),int(sys.argv[2]);W,H,S=1080,1920,640
P=json.load(open(R+'presenter_path.json'));film,rec,out=sys.argv[3:6];TOT=len(P) if len(sys.argv)<7 else int(sys.argv[6]);a,b=TOT*I//NP,TOT*(I+1)//NP
rd=lambda f,s,n:sp.Popen(['ffmpeg','-v','error','-threads','1','-ss',f'{max(0,a/30-.005):.4f}','-i',f,'-frames:v',str(b-a),'-f','rawvideo','-pix_fmt','bgr24','-'],stdout=sp.PIPE,bufsize=n)
F=rd(film,a,W*H*6);G=rd(rec,a,S*S*6)
O=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','fast','-crf','18','-threads','1','-g','60','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-video_track_timescale','30000',f'{out}/fin_{I:03d}.mp4'],stdin=sp.PIPE)
yy,xx=np.mgrid[0:H,0:W].astype('f4');last=None;n=0
for i in range(a,b):
    q=F.stdout.read(W*H*3)
    if len(q)<W*H*3:break
    f=np.frombuffer(q,'u1').reshape(H,W,3).copy();g=G.stdout.read(S*S*3)
    if len(g)==S*S*3:last=np.frombuffer(g,'u1').reshape(S,S,3)[12:512,70:570]
    x,y,d,al=P[i]
    if last is not None and al>.01:
        r=d/2;m=60;X0,X1=max(0,int(x-r-m)),min(W,int(x+r+m));Y0,Y1=max(0,int(y-r-m)),min(H,int(y+r+m));ro=f[Y0:Y1,X0:X1].astype('f4')
        Q=last.shape[0];k=Q/d;src=cv2.GaussianBlur(last,(0,0),.36*k) if k>1.25 else last                         # clean down-scaling, no shimmer
        im=cv2.warpAffine(src,np.array([[d/Q,0,x-r-X0],[0,d/Q,y-r-Y0]],'f4'),(X1-X0,Y1-Y0),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype('f4')
        D=np.hypot(xx[Y0:Y1,X0:X1]-x,yy[Y0:Y1,X0:X1]-y);sh=np.hypot(xx[Y0:Y1,X0:X1]-x,yy[Y0:Y1,X0:X1]-y-14)
        ro*=(1-.5*al*np.clip(1-(sh-r)/46,0,1)**2)[...,None];b0=max(4.,d*.014);inn=np.clip(r-b0+.5-D,0,1)[...,None]*al;ou=np.clip(r+.5-D,0,1)[...,None]*al
        ro=ro*(1-ou)+np.array([100,196,232],'f4')*ou;ro=ro*(1-inn)+im*inn;f[Y0:Y1,X0:X1]=np.clip(ro,0,255).astype('u1')
    O.stdin.write(f.tobytes());n+=1
O.stdin.close();O.wait();F.kill();G.kill();assert n==b-a,(I,n,b-a);open(f'{out}/fok_{I:03d}','w').close();print(I,n,'frames')
