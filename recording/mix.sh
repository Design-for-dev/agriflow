#!/bin/sh
# Puts a narration track under a film at a steady level. sh mix.sh <film.mp4> <voice.wav> <out.mp4>   The picture is copied, not re-encoded.
set -e
L=$(ffmpeg -hide_banner -i "$2" -af loudnorm=I=-19:TP=-3:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$L" | grep "\"$1\"" | cut -d'"' -f4; }
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$1")
ffmpeg -y -loglevel error -i "$1" -i "$2" -filter_complex "[1:a]highpass=f=70,loudnorm=I=-19:TP=-3:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset),aresample=48000,apad,pan=stereo|c0=c0|c1=c0[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 160k -t "$D" -movflags +faststart "$3"
