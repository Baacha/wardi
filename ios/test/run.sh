#!/bin/bash
# The azan alert on a virtual iPhone: Wardi closed, phone locked, then the alert is tapped.
mkdir -p shots; U=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=json.load(sys.stdin)['devices'];print([x['udid'] for k in sorted(d) if 'iOS' in k for x in d[k] if x['name'].startswith('iPhone')][-1])")
read -r AT T <<< "$(node ios/test/where.cjs 11)";  Z=$(python3 -c "print('Etc/GMT%+d' % -round(float('$AT'.split(',')[1])/15))"); sudo ln -sf "/var/db/timezone/zoneinfo/$Z" /etc/localtime; echo "clock $Z: $(date)"
echo "location $AT, Dhuhr at $(date -u -r "$T")"
xcrun simctl list devices | grep "$U"; xcrun simctl boot "$U"; xcrun simctl bootstatus "$U" > /dev/null; xcrun simctl install "$U" "$1"; xcrun simctl location "$U" set "$AT"
fail=0; ok() { if [ "$2" = 0 ]; then echo "pass $1"; else echo "FAIL $1"; fail=$((fail+1)); fi; }
maestro --device "$U" test ios/test/start.yaml; ok "Wardi opens and the permissions are given" $?
xcrun simctl io "$U" screenshot shots/3-now.png 2> /dev/null; maestro --device "$U" hierarchy > shots/3-hierarchy.txt 2>&1
xcrun simctl spawn "$U" log show --last 4m --style compact --predicate 'process == "usernotificationsd" OR process == "App" OR (process == "SpringBoard" AND eventMessage CONTAINS "app.wardi.daily")' | grep -i "wardi\|authoriz\|error" | grep -v "WebKit\|Network" | cut -c1-260 > shots/3-log.txt; wc -l shots/3-log.txt; grep -i "authoriz\|notification" shots/3-log.txt | head -20
find "$HOME/Library/Developer/CoreSimulator/Devices/$U/data/Library/UserNotifications" | sed "s#.*/UserNotifications##" | head -20
sleep 8; P=$(grep -rl "adhan-wardi" "$HOME/Library/Developer/CoreSimulator/Devices/$U/data/Library/UserNotifications" 2>/dev/null | head -1); echo "plan file: $P"
plutil -convert xml1 -o plan.xml "$P" 2>/dev/null; for w in adhan-wardi.wav adhan-fajr.wav chime.wav "Dhuhr azan" "Morning azkar" "Evening azkar" "Salat al-Duha" "iqama"; do grep -q "$w" plan.xml; ok "iOS holds alerts with: $w" $?; done
xcrun simctl terminate "$U" app.wardi.daily; sleep 2; ! xcrun simctl spawn "$U" launchctl list | grep -q app.wardi.daily; ok "Wardi is closed" $?
echo "seconds left: $((T-$(date +%s)))"
if [ "$2" = lock ]; then
  printf 'appId: app.wardi.daily\n---\n- pressKey: Lock\n' > lock.yaml; maestro --device "$U" test lock.yaml; ok "phone is locked" $?
  xcrun simctl io "$U" screenshot shots/4-locked.png; while [ "$(date +%s)" -lt $((T+85)) ]; do sleep 1; done # some countries' method puts Dhuhr a minute later
  xcrun simctl io "$U" screenshot shots/5-azan.png; FLOW=tap
else printf 'appId: app.wardi.daily\n---\n- pressKey: Home\n' > home.yaml; maestro --device "$U" test home.yaml; FLOW=banner; fi
(for n in $(seq -w 1 24); do sleep 9; xcrun simctl io "$U" screenshot shots/7-tap-$n.png > /dev/null 2>&1; done) &
maestro --device "$U" test ios/test/$FLOW.yaml; ok "the alert opens the full azan ($2)" $?
xcrun simctl spawn "$U" log show --last 6m --style compact --predicate 'eventMessage CONTAINS "Play sound for notification"' > sound.txt; cut -c1-120 sound.txt | tail -3; grep -q "adhan-wardi" sound.txt; ok "iOS played adhan-wardi.wav for the alert" $?
xcrun simctl spawn "$U" log show --last 2m --style compact --predicate 'process CONTAINS "WebKit" OR process == "App" OR process == "audiomxd" OR process == "mediaserverd"' | grep -i "isPlaying\|playing\|play()" | grep -v "NotPlaying" | tail -12 | cut -c1-260; maestro --device "$U" hierarchy > shots/7-hierarchy.txt 2>&1; xcrun simctl spawn "$U" log show --last 3m --style compact --predicate 'process == "App" OR (process == "SpringBoard" AND eventMessage CONTAINS "app.wardi.daily")' | grep -i "response\|capacitor\|console\|launch\|⚡" | cut -c1-240 > shots/7-log.txt; grep -i "notification response\|didReceive\|⚡" shots/7-log.txt | head -20
sleep 5; xcrun simctl io "$U" screenshot shots/8-end.png
xcrun simctl spawn "$U" log show --last 1m --style compact --predicate 'eventMessage CONTAINS[c] "wardi" AND (eventMessage CONTAINS[c] "playing" OR eventMessage CONTAINS[c] "playback")' | tail -8 | cut -c1-300
find "$HOME/.maestro/tests" . -path ./node_modules -prune -o -path ./www -prune -o -name "*.png" -path "*shots*" -print -o -name "*.png" -path "*.maestro/tests*" -print | while read -r f; do cp -n "$f" shots/ 2>/dev/null; done
echo "$fail failed"; exit $fail
