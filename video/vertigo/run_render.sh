#!/bin/bash
# 4 parallel workers over 24 independent chunks; finished chunks are kept, so an interrupted run resumes
cd "$(dirname "$0")"; export NODE_PATH=$(npm root -g); O=${1:-out/parts}; mkdir -p $O; N=48
seq 0 $((N-1)) | xargs -P 4 -I{} bash -c 'i={}; f=$(printf %03d $i); [ -f '$O'/ok_$f ] || (node render.js '$O' $i '$N' && touch '$O'/ok_$f)'
