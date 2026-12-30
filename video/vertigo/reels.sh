#!/bin/bash
# reels.sh <film.mp4> <outDir> : cut the four plain-language clips (lay1-lay4; in/out points checked on the voice) as stand-alone 9:16 files, starting on the first script word
cd "$(dirname "$0")"; mkdir -p $2
python3 -c "
import json
S=[s for s in json.load(open('timing.json'))['scenes']]
for s in S:
    if s['id'] in('lay1','lay2','lay3','lay4'):
        a={'lay3':837.93,'lay4':858.80}.get(s['id'],s['beats'][0]['start']-.12);e={'lay4':885.72}.get(s['id'],s['beats'][-1]['end']+.45);print(s['id'][-1],round(a*30)/30,round(e-a,3))" | { while read n a d; do ffmpeg -nostdin -v error -y -ss $a -i $1 -t $d -af "afade=t=in:d=0.05,afade=t=out:st=$(python3 -c "print($d-.35)"):d=0.35,loudnorm=I=-14:TP=-1.2:LRA=9,aresample=48000" -c:v libx264 -preset fast -crf 18 -threads 2 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart $2/NOURology_reel_$n.mp4 & done; wait; }
