#!/bin/bash
# build.sh <partsDir> <outDir> : join the rendered parts and add the ambient bed (24 dB under full scale, no narration)
set -e; P=$(realpath $1); O=$2; mkdir -p $O; n=$(ls $P/ok_* | wc -l); [ $n -eq 48 ] || { echo "only $n/48 parts"; exit 1; }
one(){ ls $P/$1_*.mp4 | sed "s/.*/file '&'/" > $O/$1.txt; ffmpeg -v error -y -f concat -safe 0 -i $O/$1.txt -i out/ambient.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -shortest -movflags +faststart $O/$2; rm $O/$1.txt; }
one label NOURology_vertigo_labelled.mp4 & one clean NOURology_vertigo_textfree.mp4 & wait
