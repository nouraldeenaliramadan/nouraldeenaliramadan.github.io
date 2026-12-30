#!/bin/bash
# mix.sh voice.wav score_music.wav score_fx.wav seconds out.wav : voice on top, music ducks under speech, final -14 LUFS / -1 dBTP
F="[0:a]aresample=48000,apad,atrim=0:$4,aformat=channel_layouts=stereo,asplit=3[v][k1][k2];[1:a]equalizer=f=2200:t=q:w=.8:g=-4,volume=${MUS:-1}dB[m];[2:a]volume=${FXG:-11}dB[f];[m][k1]sidechaincompress=threshold=0.02:ratio=5:attack=60:release=650:knee=5[md];[f][k2]sidechaincompress=threshold=0.05:ratio=2.2:attack=15:release=250[fd];[v][md][fd]amix=inputs=3:normalize=0:duration=first[x]"
I=$(ffmpeg -hide_banner -i $1 -i $2 -i $3 -filter_complex "$F;[x]loudnorm=print_format=summary[o]" -map '[o]' -f null - 2>&1 | awk '/Input Integrated/{print $3}')
G=$(python3 -c "print(round(-14-($I),2))"); echo "mix $I LUFS, gain $G"
ffmpeg -v error -y -i $1 -i $2 -i $3 -filter_complex "$F;[x]volume=${G}dB,alimiter=limit=0.87:level=0:attack=3:release=60[o]" -map '[o]' -ar 48000 -c:a pcm_s24le $5
