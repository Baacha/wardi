#!/bin/bash
# The azan alert on a virtual iPhone: Wardi closed, phone locked, then the alert is tapped.
mkdir -p shots; U=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=json.load(sys.stdin)['devices'];print([x['udid'] for k in sorted(d) if 'iOS' in k for x in d[k] if x['name'].startswith('iPhone')][-1])")
xcrun simctl list devices | grep "$U"; xcrun simctl boot "$U"; xcrun simctl bootstatus "$U" > /dev/null; xcrun simctl install "$U" "$1"
fail=0; ok() { if [ "$2" = 0 ]; then echo "pass $1"; else echo "FAIL $1"; fail=$((fail+1)); fi; }
read -r AT T <<< "$(node ios/test/where.cjs 9)"; xcrun simctl location "$U" set "$AT"; xcrun simctl privacy "$U" grant location app.wardi.daily; echo "location $AT, Dhuhr at $(date -u -r "$T")"
maestro --device "$U" test ios/test/start.yaml; ok "Wardi opens and the permissions are given" $?
sleep 8; P=$(grep -rl "adhan-wardi" "$HOME/Library/Developer/CoreSimulator/Devices/$U/data/Library/UserNotifications" 2>/dev/null | head -1); echo "plan file: $P"
plutil -convert xml1 -o plan.xml "$P" 2>/dev/null; for w in adhan-wardi.wav adhan-fajr.wav chime.wav "Dhuhr azan" "Morning azkar" "Evening azkar" "Salat al-Duha" "iqama"; do grep -q "$w" plan.xml; ok "iOS holds alerts with: $w" $?; done
xcrun simctl terminate "$U" app.wardi.daily; sleep 2; ! xcrun simctl spawn "$U" launchctl list | grep -q app.wardi.daily; ok "Wardi is closed" $?
printf 'appId: app.wardi.daily\n---\n- pressKey: Lock\n' > lock.yaml; maestro --device "$U" test lock.yaml; ok "phone is locked" $?
echo "seconds left: $((T-$(date +%s)))"; xcrun simctl io "$U" screenshot shots/4-locked.png
while [ "$(date +%s)" -lt $((T+4)) ]; do sleep 1; done; xcrun simctl io "$U" screenshot shots/5-azan.png
sleep 12; xcrun simctl spawn "$U" log show --last 1m --style compact --predicate 'eventMessage CONTAINS "adhan" OR (process == "SpringBoard" AND eventMessage CONTAINS[c] "app.wardi.daily" AND eventMessage CONTAINS[c] "sound")' > sound.txt; wc -l sound.txt; head -25 sound.txt | cut -c1-420
maestro --device "$U" test ios/test/tap.yaml; ok "the alert opens the full azan" $?
sleep 5; xcrun simctl io "$U" screenshot shots/8-end.png
xcrun simctl spawn "$U" log show --last 1m --style compact --predicate 'eventMessage CONTAINS[c] "wardi" AND (eventMessage CONTAINS[c] "playing" OR eventMessage CONTAINS[c] "playback")' | tail -8 | cut -c1-300
echo "$fail failed"; exit $fail
