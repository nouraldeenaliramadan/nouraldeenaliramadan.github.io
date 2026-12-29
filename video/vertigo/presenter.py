#!/usr/bin/env python3
"""Put the real presenter recording into the moving circular window.
 presenter.py --film master.mp4 --rec me.mp4 --bed ambient.wav --out final.mp4 [--cx .5 --cy .38 --zoom 1.0] [--offset 0]
 cx,cy = centre of the face in the recording (fraction of width/height); zoom>1 = tighter. offset = seconds to skip at the head of the recording.
 The picture is only cropped and scaled uniformly: no warping, no retouching, no synthetic face."""
import argparse,json,subprocess as sp,numpy as np,cv2,os
a=argparse.ArgumentParser()
for k,d in dict(film=None,rec=None,bed='',out='final.mp4',path='presenter_path.json').items():a.add_argument('--'+k,default=d)
for k,d in dict(cx=.5,cy=.38,zoom=1.,offset=0.,start=0.,dur=0.).items():a.add_argument('--'+k,type=float,default=d)
a=a.parse_args();P=json.load(open(a.path))
def probe(f):
    j=json.loads(sp.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height:stream_side_data=rotation:format=duration','-of','json',f]))
    s=j['streams'][0];w,h=s['width'],s['height'];r=next((abs(int(x['rotation'])) for x in s.get('side_data_list',[]) if 'rotation' in x),0)
    return (h,w) if r%180==90 else (w,h)
W,H=1080,1920;w,h=probe(a.rec);side=int(min(w,h)/a.zoom)//2*2;x0=int(min(max(a.cx*w-side/2,0),w-side));y0=int(min(max(a.cy*h-side/2,0),h-side));S=min(720,side)
tr=(['-t',str(a.dur)] if a.dur else [])
F=sp.Popen(['ffmpeg','-v','error','-ss',str(a.start),*tr,'-i',a.film,'-f','rawvideo','-pix_fmt','bgr24','-'],stdout=sp.PIPE,bufsize=W*H*3*4)
R=sp.Popen(['ffmpeg','-v','error','-ss',str(a.start+a.offset),*tr,'-i',a.rec,'-vf',f'crop={side}:{side}:{x0}:{y0},scale={S}:{S}:flags=lanczos,fps=30','-f','rawvideo','-pix_fmt','bgr24','-'],stdout=sp.PIPE,bufsize=S*S*3*4)
cmd=['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-ss',str(a.start+a.offset),*tr,'-i',a.rec]
voice="[1:a]highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=8:release=160,loudnorm=I=-16:TP=-1.5:LRA=9,aresample=48000"
if a.bed:cmd+=['-ss',str(a.start),*tr,'-i',a.bed,'-filter_complex',voice+",asplit[v][k];[2:a]volume=-9dB[b];[b][k]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=700[d];[v][d]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.89[a]"]
else:cmd+=['-filter_complex',voice+'[a]']
cmd+=['-map','0:v','-map','[a]','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','medium','-crf','18','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',a.out]
O=sp.Popen(cmd,stdin=sp.PIPE);i=int(round(a.start*30));last=None;n=0
yy,xx=np.mgrid[0:H,0:W].astype('f4')
while True:
    b=F.stdout.read(W*H*3)
    if len(b)<W*H*3:break
    f=np.frombuffer(b,'u1').reshape(H,W,3).copy();q=R.stdout.read(S*S*3)
    if len(q)==S*S*3:last=np.frombuffer(q,'u1').reshape(S,S,3)
    x,y,d,al=P[min(i,len(P)-1)]
    if last is not None and al>.01:
        r=d/2;m=60;X0,X1=max(0,int(x-r-m)),min(W,int(x+r+m));Y0,Y1=max(0,int(y-r-m)),min(H,int(y+r+m));ro=f[Y0:Y1,X0:X1].astype('f4')
        M=np.array([[d/S,0,x-r-X0],[0,d/S,y-r-Y0]],'f4');im=cv2.warpAffine(last,M,(X1-X0,Y1-Y0),flags=cv2.INTER_AREA if d<S*.6 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).astype('f4')
        D=np.hypot(xx[Y0:Y1,X0:X1]-x,yy[Y0:Y1,X0:X1]-y);sh=np.hypot(xx[Y0:Y1,X0:X1]-x,yy[Y0:Y1,X0:X1]-y-14)
        ro*=(1-.5*al*np.clip(1-(sh-r)/46,0,1)**2)[...,None]                      # soft shadow
        b0=max(4.,d*.014);inn=np.clip(r-b0+.5-D,0,1)[...,None]*al;out=np.clip(r+.5-D,0,1)[...,None]*al
        ro=ro*(1-out)+np.array([100,196,232],'f4')*out;ro=ro*(1-inn)+im*inn;f[Y0:Y1,X0:X1]=np.clip(ro,0,255).astype('u1')
    O.stdin.write(f.tobytes());i+=1;n+=1
O.stdin.close();O.wait();print('frames',n,'->',a.out)
