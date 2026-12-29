#!/bin/zsh
# strip.sh out names... : 6 frames per clip, one row each
o=$1; shift; mkdir -p strips; fs=()
for n in "$@"; do d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 out/$n.mp4); h=$(ffprobe -v error -show_entries stream=height,width -of csv=p=0 out/$n.mp4); if [[ ${h%%,*} -lt 1000 ]]; then w=200; else w=430; fi; ffmpeg -y -loglevel error -i out/$n.mp4 -vf "fps=6/$d,scale=$w:-2,tile=6x1:padding=6" -frames:v 1 strips/$n.png; fs+=strips/$n.png; done
magick $fs -gravity west -background '#777' -append -quality 78 $o
