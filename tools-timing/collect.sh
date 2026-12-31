#!/bin/bash
cd /tmp/claude-0/s/719146163574/scratchpad/parts; date -u > ask.txt; git add ask.txt
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -q -m "Collect finished lessons" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01SX2oeM1st1fVD5wvmHK3ii"
git push -q origin tafsir-parts 2>&1 | grep -v remote
H=$(git rev-parse HEAD)
for i in $(seq 1 10); do sleep 7; s=$(gh run list -R Baacha/wardi -b tafsir-parts -c $H -L 1 | cut -c1-40); case "$s" in completed*) break;; esac; done; echo "$s"
git pull -q --rebase origin tafsir-parts; ls out | wc -l
