#!/bin/bash
# sync copies, then run every test. usage: gate.sh <cache number>
S=/tmp/claude-0/s/719146163574/scratchpad; cd /home/user/wardi-app-src
sed -i -E "s/'wird-[0-9]+'/'wird-$1'/" sw.js; grep -c "wird-$1" sw.js
cp -r index.html style.css sw.js manifest.webmanifest README.md js data icons /home/user/wird/
cd /home/user/wird-ios; node build.mjs; cp -r www/. /home/user/wardi/www/; diff -rq www /home/user/wardi/www
curl -s -o /dev/null http://localhost:8140/ || { python3 -m http.server 8140 -d /home/user/wardi-app-src >/dev/null 2>&1 & V=$!; }
python3 -m http.server 8141 -d /home/user/wardi/www >/dev/null 2>&1 & W=$!
sleep 1; cd $S/tools
(SH=dirir timeout 90 node r1.js > o4.txt; SH=faruq timeout 90 node r1.js > o5.txt)& A=$!
(timeout 90 node p1.js > o1.txt; timeout 60 node f1.js > o2.txt)& B=$!
wait $A $B; kill $W $V 2>/dev/null
for f in o1:20 o2:17 o4:51 o5:51; do echo ${f%:*} $(grep -c "^pass" ${f%:*}.txt) of ${f#*:}; grep "FAIL\|ERR" ${f%:*}.txt | cut -c1-300; done
