import json,sys,numpy as np;sys.path.insert(0,'.');import sync
D='work/';S,E=825.33,830.95
W=sum((json.load(open(D+f'w_{i}.json')) for i in range(4)),[]);w=[]
for t,a,b,p in W:
    if a>=S-.4 and a<830.3:continue
    d=E-S if a>=830.3 else 0;w.append((t,a-d,b-d))
# word starts from the recogniser include the pause before them: move each start to the first voiced 10 ms
e=np.load(D+'env.npy');cut=np.r_[e[:int(S*100)],e[int(E*100):]]
w2=[]
for t,a,b in w:
    i,j=int(a*100),int(b*100);v=np.flatnonzero(cut[i:j]>-50);
    if len(v):
        # last silence (>120 ms) inside the first 70% of the word: start after it
        k=i+v[0];run=0
        for q in range(i,i+int((j-i)*.75)):
            run=run+1 if cut[q]<-48 else 0
            if run>=12:k=q+1
        while k<j and cut[k]<-48:k+=1
        a=min(k/100,b-.05)
    w2.append((t,a,b))
tm=json.load(open(D+'timing_plan.json'));B=[b['text'] for s in tm['scenes'] for b in s['beats']]
f,l,c=sync.align(w2,B);old=[b['start'] for s in tm['scenes'] for b in s['beats']]
T=907.10-5.62;f.update({25:146.65,31:191.7,58:393.6,62:431.0,65:461.0,76:545.2,88:646.9});tm=sync.retime(tm,f,l,c,T+99)
tm['scenes'][-1]['end']=round((T+4.6)*30)/30;tm['duration']=tm['scenes'][-1]['end']
json.dump(tm,open('timing.json','w'),ensure_ascii=False,indent=1)
json.dump(w2,open(D+'words.json','w'),ensure_ascii=False)
i=0
for s in tm['scenes']:
    for b in s['beats']:
        n=[x for x in w2 if x[1]>=b['start']-.02][:4];print(i,s['id'],b['start'],round(b['end']-b['start'],1),b['heard'],'|',' '.join(b['text'].split()[:4]),'|',' '.join(x[0] for x in n));i+=1
print(tm['duration'])
