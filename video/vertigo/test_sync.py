# sync.py against a simulated take: different pace, dropped words, inserted fillers, garbled English terms. Truth is known exactly.
import json,random,copy,sync
tm=json.load(open('timing.json'));random.seed(3);t=2.0;W=[];truth=[]
for s in tm['scenes']:
    for b in s['beats']:
        ws=b['text'].split();truth.append(t);v=random.uniform(.30,.62)
        for w in ws:
            r=random.random()
            if r<.06:t+=v;continue
            if r<.10:W.append(('يعني',t,t+.25));t+=.3
            x=w if not w.isascii() or random.random()<.5 else random.choice(['فيرتيجو','نيستاجمس','كانال'])
            W.append((x,t,t+v*.9));t+=v
        t+=random.uniform(.3,1.6)
f,l,c=sync.align(W,[b['text'] for s in tm['scenes'] for b in s['beats']]);r=sync.retime(copy.deepcopy(tm),f,l,c,t+3)
e=sorted(abs(b['start']-q) for b,q in zip([b for s in r['scenes'] for b in s['beats']],truth));print('beats',len(e),'median err',round(e[len(e)//2],2),'p95',round(e[int(len(e)*.95)],2),'max',round(e[-1],2));st=[b['start'] for s in r['scenes'] for b in s['beats']];assert st==sorted(st);assert e[int(len(e)*.95)]<1.2
