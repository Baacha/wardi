#!/bin/bash
S=/tmp/claude-0/s/719146163574/scratchpad; cd $S/asr
cp --update=none $S/parts/out/*.json.gz ../job/out/
for s in dirir faruq; do v/bin/python build.py $s ../job/out seg1 | grep found; done
v/bin/python mk.py seg1
echo finished
