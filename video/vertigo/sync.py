#!/usr/bin/env python3
"""Fit the film to the real voice: transcribe the recording, find where every script beat is spoken, write a new timing.json.
 sync.py me.mp4 [--model small]   then: ./run_render.sh, build.sh"""
import sys,json,re,difflib,subprocess as sp,os
HERE=os.path.dirname(os.path.abspath(__file__))
NUM={'عشره':'10','عشرين':'20','خمسه':'5'}
def norm(w):
    w=re.sub(r'[\u064b-\u0652\u0640«»"“”.,،؛:?؟!()\-–…]','',w.lower());w=re.sub('[أإآٱ]','ا',w).replace('ة','ه').replace('ى','ي').replace('ؤ','و').replace('ئ','ي');return NUM.get(w,w)
def align(words,beats):
    """words: [(text,start,end)] heard; beats: [text] in order. Returns the start and end time of every beat."""
    S=[];own=[]
    for i,b in enumerate(beats):
        for w in b.split():
            if norm(w):S.append(norm(w));own.append(i)
    H=[norm(w[0]) for w in words];n,m=len(S),len(H)
    # global alignment (Needleman-Wunsch) with fuzzy word similarity, so mis-heard medical terms do not break it
    import numpy as np
    memo={}
    def sim(a,b):
        k=(a,b)
        if k not in memo:memo[k]=1.0 if a==b else (difflib.SequenceMatcher(None,a,b).ratio() if a and b and a[0]==b[0] or abs(len(a)-len(b))<3 else 0)
        return memo[k]
    G=-.32;D=np.zeros((n+1,m+1));D[:,0]=np.arange(n+1)*G;D[0]=np.arange(m+1)*G;T=np.zeros((n+1,m+1),'i1')
    for i in range(1,n+1):
        c=int(i*m/n);lo,hi=max(1,c-max(90,m//6)),min(m,c+max(90,m//6))
        if lo>1:D[i,:lo]=-1e6
        D[i,hi+1:]=-1e6
        for j in range(lo,hi+1):
            s=sim(S[i-1],H[j-1]);o=(D[i-1,j-1]+(s*2-.9),D[i-1,j]+G,D[i,j-1]+G);k=o.index(max(o));D[i,j]=o[k];T[i,j]=k
    i,j=n,m;hit={}
    while i and j:
        k=T[i,j]
        if k==0:
            if sim(S[i-1],H[j-1])>.55:hit[i-1]=j-1
            i-=1;j-=1
        elif k==1:i-=1
        else:j-=1
    align.words=[]
    first={};last={};cnt={}
    pos={};used=set(hit.values())
    for si,b in enumerate(own):pos.setdefault(b,[]).append(si)
    for b,ix in pos.items():
        h=[(q,hit[q]) for q in ix if q in hit];cnt[b]=len(h)/len(ix)
        if h:
            q,w=h[0];lead=min(q-ix[0],3)
            while lead and w>0 and (w-1) not in used and words[w][1]-words[w-1][2]<.28:w-=1;lead-=1   # step back over mis-heard opening words, never across a pause
            first[b]=words[w][1];q,w=h[-1];last[b]=words[min(len(words)-1,w+min(ix[-1]-q,3))][2]
    # onset of every script word (heard ones; the rest interpolated) so that labels inside a sentence land on their word
    for b,ix in sorted(pos.items()):
        k=[(q-ix[0],words[hit[q]][1]) for q in ix if q in hit]
        align.words.append([round(float(v),2) for v in np.interp(range(len(ix)+1),[a for a,_ in k]+[len(ix)],[t for _,t in k]+[last[b]])] if k else [])
    return first,last,cnt
def retime(tm,first,last,cnt,total):
    B=[(s,b) for s in tm['scenes'] for b in s['beats']];st=[first.get(i) for i in range(len(B))]
    for i in range(1,len(st)):                                    # keep order, drop outliers
        if st[i] is not None and any(x is not None and x>=st[i] for x in st[:i]):st[i]=None
    old=[b['start'] for _,b in B];known=[i for i,x in enumerate(st) if x is not None]
    for i in range(len(st)):                                      # interpolate anything not heard, from planned timing
        if st[i] is None:
            a=max((k for k in known if k<i),default=None);z=min((k for k in known if k>i),default=None)
            if a is None:st[i]=max(0,st[z]-(old[z]-old[i]))
            elif z is None:st[i]=st[a]+old[i]-old[a]
            else:st[i]=st[a]+(st[z]-st[a])*(old[i]-old[a])/(old[z]-old[a])
    for i,(s,b) in enumerate(B):b['start']=round(st[i],2);b['end']=round(min(last.get(i) or st[i]+3,st[i+1]-.05 if i+1<len(st) else 1e9),2);b['heard']=round(cnt.get(i,0),2);w=align.words[i] if len(align.words)>i else [];b['w']=[round(max(0,x-b['start']),2) for x in w]
    k=0
    for n,s in enumerate(tm['scenes']):
        s['start']=0 if n==0 else round((s['beats'][0]['start']-.6)*30)/30
        if n:tm['scenes'][n-1]['end']=s['start']
    tm['scenes'][-1]['end']=round((min(total,B[-1][1]['end']+2.5))*30)/30;tm['duration']=tm['scenes'][-1]['end'];return tm
if __name__=='__main__':
    from faster_whisper import WhisperModel;import numpy as np
    raw=sp.check_output(['ffmpeg','-v','error','-i',sys.argv[1],'-ac','1','-ar','16000','-f','f32le','-']);x=np.frombuffer(raw,'f4')
    m=WhisperModel(sys.argv[sys.argv.index('--model')+1] if '--model' in sys.argv else 'small',compute_type='int8',cpu_threads=os.cpu_count())
    sg,_=m.transcribe(x,language='ar',word_timestamps=True,vad_filter=True,initial_prompt='vertigo presyncope BPPV Dix-Hallpike Epley HINTS nystagmus vestibular neuritis cerebellum')
    W=[(w.word.strip(),w.start,w.end) for s in sg for w in (s.words or [])]
    tm=json.load(open(HERE+'/timing.json'));f,l,c=align(W,[b['text'] for s in tm['scenes'] for b in s['beats']]);json.dump(retime(tm,f,l,c,len(x)/16000),open(HERE+'/timing.json','w'),ensure_ascii=False,indent=1)
    low=[i for i,v in c.items() if v<.35];print('duration',tm['duration'],'| beats weakly heard (check by ear):',low)
