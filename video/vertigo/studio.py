#!/usr/bin/env python3
"""Presenter clip: framing, light and colour only. The real clinic background stays exactly as filmed.
 studio.py part parts | --test t1,t2,..   (no matte, no background change, no reshaping). Light skin retouch: even tone, less shine, softer blemishes and under-eye shadow; skin texture and every feature stay."""
import sys,numpy as np,cv2,subprocess as sp
from scipy.ndimage import gaussian_filter1d,median_filter
cv2.setNumThreads(1);D='work/';O=640;SIDE=900;S,E=825.33,830.95;N=1200;X0,Y0=200,120
P=np.load(D+'trk.npy');bad=P[:,2]<.5;i=np.arange(len(P))
T=[gaussian_filter1d(median_filter(np.interp(i,i[~bad],P[~bad,k]),7),6)*4 for k in(0,1)]        # slow, camera-operator-like reframing
oy,ox=np.mgrid[0:O,0:O].astype('f4')/O
light=(1.05-.34*np.clip((ox-.5)**2/.30+(oy-.42)**2/.36,0,1))[...,None]                          # soft key on the face, gentle falloff
crv=np.interp(np.arange(0,256,.25),[0,14,55,115,175,222,256],[1,14,58,124,186,226,246]).astype('f4');wb=np.array([.955,1.0,1.03],'f4')
def retouch(F,fx,fy,u):
    # F: float BGR frame, face centre fx,fy, u = output px per full-res px
    x0,x1,y0,y1=int(fx-215*u),int(fx+215*u),int(max(0,fy-310*u)),int(min(O,fy+330*u));R=F[y0:y1,x0:x1];h,w=R.shape[:2]
    yy,xx=np.mgrid[0:h,0:w].astype('f4');dx=(xx+x0-fx)/u;dy=(yy+y0-fy)/u
    Y=cv2.cvtColor(np.clip(R,0,255).astype('u1'),cv2.COLOR_BGR2YCrCb).astype('f4');cr,cb,lum=Y[...,1],Y[...,2],Y[...,0]
    lb=cv2.blur(lum,(25,25))
    inn=1-ss(.55,.80,np.hypot(dx/165,(dy+20)/280));m=ss(136-9*inn,143-9*inn,cr)*(1-ss(122+5*inn,130+5*inn,cb))*ss(70,100,lum)*ss(-34,-16,lum-lb)*(1-ss(.93,1.08,np.hypot(dx/185,(dy+20)/290)))
    m*=1-ss(158,166,cr)*(np.abs(dy-125)<55)*(np.abs(dx)<85)                                    # lips
    m*=1-(1-ss(.85,1.15,np.hypot((np.abs(dx)-78)/62,(dy+62)/26)))                             # eyes stay sharp
    m=cv2.GaussianBlur(cv2.erode(m,np.ones((3,3))),(0,0),2.2)[...,None]
    b=cv2.bilateralFilter(R,0,30,5.5*u/.71);low=cv2.GaussianBlur(R,(0,0),1.0)
    A=b+(R-low)*.7                                                                             # smooth mid-size unevenness, put the pores back
    Lb=(b@np.array([.114,.587,.299],'f4'))[...,None];wide=cv2.blur(Lb*m,(61,61))[...,None]/np.maximum(cv2.blur(m,(61,61))[...,None],.05)
    ch=A-Lb;cw=cv2.blur(ch*m,(41,41))/np.maximum(cv2.blur(m,(41,41))[...,None],.05);A=Lb+(ch*.72+cw*.28)  # even tone
    A-=np.clip(Lb-wide-5,0,70)*.62                                                              # shine
    eye=np.exp(-(((np.abs(dx)-74)/46)**2+((dy+18)/20)**2))[...,None];A+=np.clip(wide-Lb,0,28)*.6*eye+4*eye   # under-eye shadow
    R=R+(A-R)*m*.95
    side=np.exp(-((np.abs(dx)-140)/34)**2)*np.exp(-((dy-35)/105)**2)*(1-ss(.92,1.04,np.hypot(dx/172,(dy+15)/245)))   # side light falls off: shading only, no reshaping
    F[y0:y1,x0:x1]=R*(1-.17*side[...,None]);return F,m
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
FX=[gaussian_filter1d(median_filter(np.interp(i,i[~bad],P[~bad,k]),3),.8)*4 for k in(0,1)]
def proc(raw,t,rt=True):
    x=np.clip(np.interp(t*2,i,T[0])-X0,SIDE/2,N-SIDE/2);y=np.interp(t*2,i,T[1])-Y0+30;s=SIDE/O
    M=np.array([[s,0,x-SIDE/2],[0,s,np.clip(y-SIDE*.46,0,N-SIDE)]],'f4')
    F=cv2.warpAffine(cv2.GaussianBlur(raw,(0,0),.5),M,(O,O),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE).astype('f4')
    F=crv[np.clip(F*wb*4,0,1023).astype('i4')];Y=(F@np.array([.114,.587,.299],'f4'))[...,None];F=Y+(F-Y)*1.08
    if rt:F,_=retouch(F,(np.interp(t*2,i,FX[0])-X0-M[0,2])/s,(np.interp(t*2,i,FX[1])-Y0-M[1,2])/s,1/s)
    F+=(F-cv2.GaussianBlur(F,(0,0),1.5))*.30;return np.clip(F*light,0,255).astype('u1')
def grab(t,n):
    p=sp.Popen(['ffmpeg','-v','error','-threads','2','-ss',f'{t:.4f}','-i',D+'rec.mp4','-vf',f'fps=30,crop={N}:{N}:{X0}:{Y0}','-frames:v',str(n),'-f','rawvideo','-pix_fmt','bgr24','-'],stdout=sp.PIPE,bufsize=N*N*3*2)
    while True:
        b=p.stdout.read(N*N*3)
        if len(b)<N*N*3:break
        yield np.frombuffer(b,'u1').reshape(N,N,3)
    p.stdout.close();p.wait()
if __name__=='__main__':
    if sys.argv[1]=='--test':
        L=[z for t in map(float,sys.argv[2].split(',')) for r in grab(t,1) for z in(proc(r,t,False),proc(r,t))];cv2.imwrite(D+'st.png',np.vstack([np.hstack(L[j:j+4]) for j in range(0,len(L),4)]));sys.exit()
    I,NP=int(sys.argv[1]),int(sys.argv[2]);TOT=int((907.05-(E-S))*30);a,b=TOT*I//NP,TOT*(I+1)//NP;js=round(S*30);sh=round((E-S)*30)
    w=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{O}x{O}','-r','30','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','14','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',D+f'cl_{I:02d}.mp4'],stdin=sp.PIPE)
    last=im=None
    for u,v,off in [(a,min(b,js),0),(max(a,js),b,sh)]:
        if v<=u:continue
        k=0
        for r in grab((u+off)/30,v-u):
            im=proc(r,(u+off+k)/30)
            if off and u==js and k<7 and last is not None:c=(k+1)/8;im=cv2.addWeighted(last,1-c,im,c,0)     # soft joint over the removed stumble
            elif not off:last=im
            w.stdin.write(im.tobytes());k+=1
        while k<v-u:w.stdin.write(im.tobytes());k+=1
    w.stdin.close();w.wait();open(D+f'clok_{I:02d}','w').close()
