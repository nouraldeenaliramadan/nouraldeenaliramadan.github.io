#!/bin/bash
# reels.sh <film.mp4> <outDir> : cut the four plain-language clips (scenes lay1-lay4) as stand-alone 9:16 files
cd "$(dirname "$0")"; mkdir -p $2
python3 -c "
import json
for s in json.load(open('timing.json'))['scenes']:
    if s['id'] in('lay1','lay2','lay3','lay4'): print(s['id'][-1],s['start'],round(s['end']-s['start']-1/30,3))" | while read n a d; do ffmpeg -nostdin -v error -y -ss $a -i $1 -t $d -af "afade=t=in:d=0.15,afade=t=out:st=$(python3 -c "print($d-.4)"):d=0.4" -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart $2/NOURology_reel_$n.mp4; done
