#!/bin/zsh
R=~/ciridae-hero/video/refs
W=~/ciridae-hero/video/refs_work
for n in "$@"; do
  f=$R/$n/$n.mp4; o=$W/$n; mkdir -p $o
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
  nice -n 15 ffmpeg -nostdin -v info -i "$f" -an -vf "select='gt(scene,0.25)',showinfo" -f null - 2>&1 | grep -o 'pts_time:[0-9.]*' | cut -d: -f2 > $o/cuts.txt
  python3 -I - "$d" $o/cuts.txt "$n" <<'PY'
import sys,statistics as s
d=float(sys.argv[1]); c=[float(x) for x in open(sys.argv[2]) if x.strip()]
t=[0]+c+[d]; L=[b-a for a,b in zip(t,t[1:]) if b-a>0.05]
print(f"{sys.argv[3]}: dur {d:.1f}s shots {len(L)} median {s.median(L):.2f} min {min(L):.2f} max {max(L):.2f} mean {d/len(L):.2f}")
print(" cuts:", " ".join(f"{x:.2f}" for x in c))
PY
  nice -n 15 ffmpeg -nostdin -v error -y -t 30 -i "$f" -an -vf "fps=2,scale=480:-2,tile=5x6" -q:v 4 $o/a_%02d.jpg
  nice -n 15 ffmpeg -nostdin -v error -y -ss 30 -i "$f" -an -vf "fps=1,scale=480:-2,tile=5x6" -q:v 4 $o/b_%02d.jpg
done
