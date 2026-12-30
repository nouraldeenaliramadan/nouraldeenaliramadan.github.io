#!/usr/bin/env python3
"""Original interactive score + sound design, synthesised here from timing.json (no samples, no licences).
 score.py out.wav  -> stereo 48 k: music that changes with every section, and effects placed on the picture events."""
import sys,json,os,numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,fftconvolve
H=os.path.dirname(os.path.abspath(__file__));tm=json.load(open(H+'/timing.json'));sr=48000;DUR=tm['duration'];n=int(DUR*sr)+sr;rng=np.random.default_rng(7)
SC={s['id']:s for s in tm['scenes']};mus=np.zeros((n,2),'f4');fx=np.zeros((n,2),'f4');sendM=np.zeros((n,2),'f4');sendF=np.zeros((n,2),'f4')
mid=lambda m:440*2**((m-69)/12)
def put(b,t,x,g=1.,pan=0.,send=None,sg=0.):
    i=int(t*sr)
    if i<0 or i>=n:return
    x=x[:n-i]*g;s=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1).astype('f4');b[i:i+len(x)]+=s
    if send is not None:send[i:i+len(x)]+=s*sg
T=lambda d:np.arange(int(d*sr))/sr
def lp(x,f,o=2):return sosfilt(butter(o,f,'low',fs=sr,output='sos'),x)
def hp(x,f,o=2):return sosfilt(butter(o,f,'high',fs=sr,output='sos'),x)
def bp(x,a,b,o=2):return sosfilt(butter(o,[a,b],'band',fs=sr,output='sos'),x)
# ---- instruments
C={}
def memo(f):
    def g(*a):
        k=(f.__name__,)+a
        if k not in C:C[k]=f(*a)
        return C[k]
    return g
@memo
def pluck(m):                                      # kalimba-like
    t=T(1.6);f=mid(m);return (np.sin(6.283*f*t)*np.exp(-t*4)+.35*np.sin(6.283*2.0*f*t)*np.exp(-t*7)+.18*np.sin(6.283*5.4*f*t)*np.exp(-t*22))*np.clip(t/.003,0,1)
@memo
def bass(m,d):
    t=T(d);f=mid(m);return np.tanh(1.6*(np.sin(6.283*f*t)+.25*np.sin(6.283*2*f*t)))*np.clip(t/.012,0,1)*np.clip((d-t)/.12,0,1)*np.exp(-t*.9)
@memo
def kick():t=T(.32);return np.sin(6.283*(48*t+3.2*(1-np.exp(-t*34))))*np.exp(-t*12)
@memo
def hat():t=T(.07);return hp(rng.standard_normal(len(t)),7500)*np.exp(-t*75)
@memo
def rim():t=T(.12);return (bp(rng.standard_normal(len(t)),1500,4200)*.8+np.sin(6.283*420*t)*.4)*np.exp(-t*42)
def pad(ms,d,br):
    t=T(d);o=np.zeros(len(t))
    for j,m in enumerate(ms):
        for q in(-.0018,.0016):f=mid(m)*(1+q);o+=sum(np.sin(6.283*f*k*t+j+k)*br**(k-1)/k for k in(1,2,3,4))
    return o/len(ms)*np.clip(t/1.4,0,1)*np.clip((d-t)/1.4,0,1)*(1+.12*np.sin(6.283*.17*t))
# ---- moods: chords, tempo, layers
Am=[57,60,64,71];F=[53,57,60,64];Cc=[48,55,64,67];G=[55,59,62,69];Dm=[50,57,60,65];E=[52,56,59,64];Em=[52,59,62,67];Bb=[46,53,62,65]
MOOD=dict(calm=([Am,F,Cc,G],84,'pad pluck',.45),curious=([Am,Em,F,G],96,'pad pluck bass hat',.5),drive=([Am,F,Cc,G],104,'pad pluck bass kick hat rim',.55),wonder=([F,G,Am,Cc],88,'pad arp bass hat',.6),
 tense=([Dm,Bb,Dm,E],92,'pad bass pulse',.35),alarm=([Dm,Dm,Bb,E],108,'pad bass pulse kick',.3),warm=([Cc,G,Am,F],92,'pad pluck bass kick rim hat',.5),end=([F,G,Cc,Cc],84,'pad arp bass',.6))
PLAN=[('hook','curious'),('what','curious'),('vertigo','drive'),('presyncope','tense'),('disequilibrium','curious'),('nonspecific','calm'),('ear','wonder'),('canals','wonder'),('otoliths','wonder'),('pathway','drive'),('vor','drive'),('integration','curious'),('tone','calm'),('perivscen','tense'),('bppv','curious'),('epley','warm'),('neuritis','curious'),('meniere','calm'),('migraine','wonder'),('ortho','calm'),('cardiac','tense'),('stroke','alarm'),('others','calm'),('timing','drive'),('nystagmus','curious'),('hints1','tense'),('hints2','tense'),('limits','calm'),('gait','tense'),('approach','drive'),('lay0','warm'),('lay1','warm'),('lay2','warm'),('lay3','curious'),('lay4','alarm'),('outro','end')]
def music():
    k=0
    while k<len(PLAN):
        j=k
        while j+1<len(PLAN) and PLAN[j+1][1]==PLAN[k][1] and not PLAN[j+1][0].startswith('lay'):j+=1
        a=SC[PLAN[k][0]]['start'];b=SC[PLAN[j][0]]['end'];ch,bpm,lay,br=MOOD[PLAN[k][1]];lay=lay.split();be=60/bpm;bar=4*be;q=0;t=a
        while t<b-.4:
            c=ch[q%4];d=min(bar,b-t);rt=c[0]-12 if c[0]>=48 else c[0];put(mus,max(0,t-.5),pad(c,d+1.6,br),.085,0,sendM,.5)
            thin=(q%8)>=6                                                   # breathing: the last two bars of each phrase are thinner
            for s in range(16):
                u=t+s*be/4+(.012 if s%2 else 0)
                if u>=b-.15:break
                v=.8+.2*rng.random()
                if 'pluck' in lay and s in((0,6,10) if q%2 else (0,3,6,12)):put(mus,u,pluck(c[(s*7+q)%4]+12),.085*v,(-.5,.5)[s%4>1],sendM,.55)
                if 'arp' in lay and s%2==0:put(mus,u,pluck(c[(s//2)%4]+(24 if (s//2)%8>3 else 12)),.062*v,np.sin(s*.8)*.6,sendM,.7)
                if 'bass' in lay and s in((0,10) if not thin else (0,)):put(mus,u,bass(rt,be*(1.6 if s==0 else .9)),.12)
                if 'pulse' in lay and s%2==0:put(mus,u,bass(rt+12,be*.42),.055*(1 if s%4==0 else .6),(-.3,.3)[s%4>0])
                if thin:continue
                if 'kick' in lay and s in(0,8):put(mus,u,kick(),.17)
                if 'rim' in lay and s in(4,12):put(mus,u,rim(),.045,.2,sendM,.3)
                if 'hat' in lay and s%2==0 and s%4:put(mus,u,hat(),.030*v,.35)
            t+=bar;q+=1
        k=j+1
# ---- effects
def whoosh(d=.7,up=True):
    t=T(d);x=rng.standard_normal(len(t));e=np.sin(np.pi*np.clip(t/d,0,1))**2;a=bp(x,300,900)*(1-t/d)+bp(x,1100,3600)*(t/d);return (a if up else a[::-1])*e
@memo
def pop(m):t=T(.16);return np.sin(6.283*mid(m)*(t+.012*(1-np.exp(-t*50))))*np.exp(-t*30)*np.clip(t/.002,0,1)
@memo
def bell(m):t=T(2.4);f=mid(m);return sum(np.sin(6.283*f*r*t)*g*np.exp(-t*z) for r,g,z in((1,1,2),(2.01,.45,3.2),(3.02,.22,5),(5.4,.12,9)))*np.clip(t/.003,0,1)
def tinkle(d,c):
    o=np.zeros(int((d+1)*sr))
    for u in np.sort(rng.random(c)**1.2)*d:
        m=rng.choice([88,91,93,95,98,100,103]);t=T(.35);x=np.sin(6.283*mid(m)*t)*np.exp(-t*18)*(.3+.7*rng.random());i=int(u*sr);o[i:i+len(x)]+=x
    return o
@memo
def boom():t=T(2.2);return np.tanh(1.5*np.sin(6.283*(38*t+5*(1-np.exp(-t*9))))*np.exp(-t*2.1))+lp(rng.standard_normal(len(t)),240)*.7*np.exp(-t*6)
@memo
def lub():
    t=T(.5);a=np.sin(6.283*(52*t+1.0*(1-np.exp(-t*40))))*np.exp(-t*17);b=np.zeros_like(a);i=int(.21*sr);b[i:]=a[:len(a)-i]*.7;return a+b
def rise(d=1.6):t=T(d);x=rng.standard_normal(len(t));return (bp(x,500,2500)*.6+np.sin(6.283*(180*t+90*t*t/d))*.35)*(t/d)**2.2*np.clip((d-t)/.03,0,1)
@memo
def tick():t=T(.05);return (np.sin(6.283*2100*t)*.7+hp(rng.standard_normal(len(t)),4000)*.5)*np.exp(-t*110)
def wob(d):t=T(d);return np.sin(6.283*(150*t+22*np.sin(6.283*.9*t)/6.283))*np.sin(np.pi*t/d)**2*.6+bp(rng.standard_normal(len(t)),200,700)*(.5+.5*np.sin(6.283*.9*t))*np.sin(np.pi*t/d)
@memo
def alert():
    t=T(.9);o=np.zeros(len(t))
    for u,m in((0,69),(.2,65)):i=int(u*sr);x=np.sin(6.283*mid(m)*t)+.3*np.sin(6.283*2*mid(m)*t);x*=np.exp(-t*7)*np.clip(t/.004,0,1);o[i:]+=x[:len(o)-i]
    return o
def E_(t,x,g,pan=0.,s=.35):put(fx,t,x,g,pan,sendF,s)
at=lambda sc,b=0,o=0.:SC[sc]['beats'][b]['start']+o
def word(sc,b,frac):                                                         # time of the spoken word at this fraction of the sentence
    B=SC[sc]['beats'][b];w=B.get('w') or [];return B['start']+(w[min(len(w)-1,int(len(w)*frac))] if w else frac*(B['end']-B['start']))
def effects():
    for i,s in enumerate(tm['scenes'][1:]):E_(s['start']-.42,whoosh(.85,i%2==0),.055,(-.4,.4)[i%2],.4)         # section changes / presenter flights
    for s in tm['scenes']:                                                  # soft pop on every later beat (labels and panels arrive)
        for k,b in enumerate(s['beats']):
            if k:E_(b['start']+.05,pop(76+(k*5)%12),.030,(-.3,.3)[k%2],.4)
    E_(.0,tinkle(3.2,26),.045);E_(at('hook',1,.8),tinkle(2.4,30),.05);E_(word('hook',1,.55),wob(3.2),.05);E_(at('hook',2)-1.5,rise(1.5),.045);E_(at('hook',2),boom(),.13)
    E_(at('vertigo',1,.6),wob(4.2),.05);E_(at('vertigo'),bell(76),.035)
    for q in range(12):E_(at('presyncope',0,.8)+q*.86,lub(),.10*(1-q*.05),0,.15)                                  # heartbeat fading
    E_(at('disequilibrium'),bell(74),.03);E_(at('nonspecific'),bell(72),.03)
    for q in range(8):E_(at('nonspecific',3,.4)+q*.5,tick(),.035,(-.3,.3)[q%2],.2)
    E_(SC['ear']['start']-1.2,rise(1.6),.05);E_(at('ear'),boom(),.09);E_(at('canals'),bell(77),.05);E_(at('canals'),bell(84),.03,.4)
    for k,(b,m) in enumerate(((1,72),(2,76),(2,79))):E_(at('canals',b,.2+2.0*(k==2)),bell(m),.045,(-.4,0,.4)[k])      # one note per canal...
    for m in(72,76,79):E_(at('canals',3,.2),bell(m),.035)                                                         # ...and the chord when they work together
    E_(at('canals',4,.4),lp(whoosh(2.4),900),.10);E_(at('canals',5,.8),lp(whoosh(2.8,False),800),.10)
    for q in range(26):E_(at('canals',6,1.2)+q*.17*(1-q*.012),tick(),.020,.3,.1)
    E_(at('otoliths',1,.5),tinkle(3,24),.04);E_(at('otoliths',2,.8),tinkle(2.4,30),.045)
    for b in range(3):E_(at('pathway',b,.7),lp(whoosh(1.1),2400),.07,(-.5,0,.5)[b])
    for b in range(1,4):E_(at('vor',b,.6),whoosh(.4),.05,(-.5,.5,0)[b-1])
    E_(at('integration',2,.4),wob(3.0),.05);E_(at('integration',2),alert(),.025);E_(at('tone',1,.3),lp(whoosh(1.2,False),900),.08)
    E_(at('perivscen')-.9,rise(1.2),.045);E_(at('perivscen'),boom(),.10);E_(at('perivscen',1),bell(76),.04,-.4);E_(at('perivscen',2),bell(65),.05,.4)
    E_(at('bppv',0,.5),tinkle(2.2,18),.045);E_(at('bppv',1,1.0),tinkle(3.4,46),.055)
    for b in range(3):E_(at('epley',b,.6),whoosh(.9,b%2==0),.06,(-.4,.4,0)[b])
    E_(word('epley',2,.9),bell(79),.045);E_(word('epley',2,.92),bell(84),.035)
    t=T(4.);E_(at('meniere',1,.8),np.sin(6.283*3950*t)*np.sin(np.pi*t/4)**2,.007,.5,.2)                                 # quiet tinnitus tone
    E_(at('migraine',1,.4),tinkle(3,20),.03,.3);E_(at('migraine',2,.3),wob(3),.035)
    for q in range(9):E_(at('ortho',1,.2)+q*.62,lub(),.075,0,.12)
    for q in range(17):E_(at('cardiac',0,.2)+(q*.8 if q<7 else 5.6+(q-7)*.46),lub(),.10,0,.12)
    for q in range(3):E_(at('cardiac',2,.2)+q*1.1,alert(),.022)
    E_(at('stroke')-1.5,rise(1.6),.06);E_(at('stroke'),boom(),.17);E_(at('stroke',3),boom(),.09)
    for q in range(14):E_(at('timing',0,.4)+q*.5,tick(),.032,(-.3,.3)[q%2],.2)
    for b,m in((1,72),(2,76),(3,67)):E_(at('timing',b),bell(m),.04,(-.3,0,.3)[b-1])
    for o in(1.4,4.2,6.6):E_(at('hints1',1,o),whoosh(.28),.06)
    E_(at('hints1',2),alert(),.03);E_(at('hints2',2),boom(),.10);E_(at('hints2',2),alert(),.035)
    for b in range(3):E_(at('gait',b,.1),alert(),.028)
    for b in range(5):E_(at('approach',b,.1),bell(67+[0,5,9,4,2][b]),.036,(-.3,-.4,0,.4,0)[b])
    E_(at('lay0')-.2,bell(79),.05);E_(at('lay0'),bell(72),.05)
    for k in(1,2,3,4):E_(SC[f'lay{k}']['start'],pop(72),.10);E_(SC[f'lay{k}']['start'],pop(79),.07,.2)
    E_(at('lay1',0,1.0),wob(3),.055);E_(at('lay1',1,.3),tinkle(2.6,36),.055);E_(at('lay1',2,.4),bell(79),.045);E_(at('lay1',3),alert(),.03)
    for q in range(8):E_(at('lay2',0,.2)+q*.7,lub(),.085,0,.12)
    for q in range(10):E_(at('lay2',2,.6)+q*.5,tick(),.035,(-.3,.3)[q%2],.2)
    E_(at('lay2',4),alert(),.035);E_(at('lay4')-.02,boom(),.15);E_(at('lay4'),alert(),.04)
    for f in(.05,.35,.6):E_(word('lay4',1,f),pop(64),.07)
    for f in(.05,.6):E_(word('lay4',2,f),pop(64),.07)
    E_(at('lay4',3),boom(),.12);e=DUR-4.7
    E_(e-1.1,rise(1.4),.05);E_(e+.35,boom(),.12)
    for k,m in enumerate((65,72,77,81,84)):E_(e+.3+k*.13,bell(m),.055,(-.4,.4)[k%2],.8)                                # logo sting
music();effects()
t=T(2.2);
def rev(x,g):
    o=np.empty_like(x)
    for c in(0,1):ir=lp(hp(np.random.default_rng(20+c).standard_normal(len(t)),250),5200)*np.exp(-t*3.2);ir/=np.sqrt((ir**2).sum());o[:,c]=fftconvolve(x[:,c],ir)[:len(x)]
    return o*g
mus+=rev(sendM,.55);fx+=rev(sendF,.5)
u=np.arange(n)/sr;env=np.clip(u/1.2,0,1)*np.clip((DUR-u)/1.4,0,1);env=env[:,None]
mus*=env;fx*=env;N=int(DUR*sr)
for nm,x in(('music',mus),('fx',fx)):
    r=np.sqrt((x[:N]**2).mean());print(nm,'rms dB',round(20*np.log10(r),1),'peak',round(20*np.log10(np.abs(x).max()),1));wavfile.write(sys.argv[1].replace('.wav',f'_{nm}.wav'),sr,np.clip(x[:N],-1,1).astype('f4'))
