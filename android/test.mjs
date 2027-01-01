// Runs the built app on an Android emulator: node android/test.mjs <apk>. Needs root adb, because it moves the clock.
import { _android } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const P = 'app.wardi.daily', adb = (...a) => { try { return execFileSync('adb', a, { encoding: 'utf8', timeout: 90e3, maxBuffer: 1e8 }); } catch (e) { return (e.stdout || '') + (e.stderr || ''); } }, sh = c => adb('shell', c), wait = s => new Promise(r => setTimeout(r, s * 1000));
let bad = 0; const ok = (n, v, x = '') => { console.log(v ? 'pass' : 'FAIL', n, v ? '' : String(x).replace(/\s*\n\s*/g, ' // ').slice(0, 1500)); if (!v) bad++; };
mkdirSync('shots', { recursive: true }); const shot = n => sh(`screencap -p /sdcard/s.png`) + adb('pull', '/sdcard/s.png', `shots/${n}.png`);
const alarms = () => new Set([...sh('dumpsys alarm').matchAll(/tag=\*walarm\*:app\.wardi\.daily\/[^\n]*TimedNotificationPublisher[\s\S]{0,300}?origWhen=([^\n]+?) window/g)].map(m => m[1])).size || (sh('dumpsys alarm').match(/walarm\*:app\.wardi\.daily/g) || []).length;
const sounding = () => sh('dumpsys audio').split('\n').filter(l => /AudioPlaybackConfiguration/.test(l) && /state:started/.test(l));
const ringing = () => sounding().some(l => /USAGE_ALARM/.test(l));
const shown = () => (sh('dumpsys notification --noredact').match(/NotificationRecord\([^\n]*pkg=app\.wardi\.daily[^\n]*/g) || []).filter(l => !/playing/.test(l));
// If the page is lost, say whether Wardi crashed, was stopped by Android, or is still running.
for (const e of ['uncaughtException', 'unhandledRejection']) process.on(e, x => {
  console.log('FAIL the test lost Wardi:', x.message); try { console.log('running:', sh('pidof app.wardi.daily').trim() || 'no', '\ncrashes:', adb('logcat', '-b', 'crash', '-d').slice(-4000), '\nwhy:', adb('logcat', '-d').split('\n').filter(l => /app\.wardi\.daily|lowmemorykiller|chromium|Zygote.*(exit|signal)|ActivityManager.*(Kill|died|ANR)/i.test(l)).slice(-40).join('\n')); } catch (y) { console.log(y.message); }
  process.exit(1);
});
const clock = async ms => { for (let i = 0; i < 5; i++) { sh(`date -u @${Math.floor(ms / 1000)}`); await wait(1); const off = +sh('date +%s') - ms / 1000; if (Math.abs(off) < 4) return; console.log('clock is off by', Math.round(off), 's, set again'); } };
let dev;
const page = async () => { [dev] = await _android.devices(); const v = await dev.webView({ pkg: P }, { timeout: 60e3 }), p = await v.page(); await p.waitForSelector('#tabs a', { timeout: 60e3 }); return p; };
const open = async () => { sh(`am start -W -n ${P}/.MainActivity`); return page(); };
adb('root'); await wait(3); adb('wait-for-device'); sh('cmd time_detector set_auto_detection_enabled false; settings put global auto_time 0; settings put global window_animation_scale 0; svc power stayon true; input keyevent 82');
console.log(adb('install', '-r', '-g', process.argv[2]).trim());
let p = await open(); const errs = []; const watch = () => p.on('pageerror', e => errs.push(e.message)); watch();
console.log('web view', await p.evaluate(() => navigator.userAgent.match(/Chrome\/\d+/)[0]));
await p.evaluate(() => { localStorage['wird.v1'] = JSON.stringify({ setup: 1, v: 3, on: true, auto: false, place: { name: 'Mogadishu', country: 'Somalia', iso: 'SO', lat: 2.046, lng: 45.318, tz: 'Africa/Mogadishu', src: 'city' } }); sessionStorage.nosplash = 1; location.reload(); });
await wait(8); shot('home');
const list = () => p.evaluate(async () => (await WardiNative.LocalNotifications.getPending()).notifications.map(n => ({ id: n.id, at: +new Date(n.schedule.at), ch: n.channelId, t: n.title, b: n.body, x: n.extra })).sort((a, b) => a.at - b.at));
// The first start planned for the default city. Wait until the phone holds the plan of the city set above.
const ready = async () => { const want = await p.evaluate(async () => +(await import('./js/prayer.js')).planAlerts().find(n => n.extra.kind === 'azan').schedule.at); return pend.length > 100 && pend.find(n => n.x.kind === 'azan')?.at === want; };
let pend = await list(); for (let i = 0; i < 30 && !await ready(); i++) { await wait(3); pend = await list(); } ok('the phone holds the plan of the chosen city', await ready() && await p.evaluate(() => JSON.parse(localStorage['wird.v1']).place.name === 'Mogadishu'));
const until = async f => { for (let i = 0; i < 12; i++) { if (await p.evaluate(f)) return true; await wait(.5); } return false; };
ok('Islamic date reads right', /\d+ \S+.* 14\d\d AH/.test(await p.evaluate(() => document.querySelector('.wh1 b').textContent)), await p.evaluate(() => document.querySelector('.wh1').textContent));
ok('two weeks of alerts are set', pend.length > 100 && new Set(pend.map(n => n.id)).size === pend.length, pend.length); console.log(pend.length, 'alerts, first', JSON.stringify(pend[0]));
ok('Android holds the alarms', alarms() > 100, alarms());
ok('exact alarms are allowed', (await p.evaluate(() => WardiNative.LocalNotifications.checkExactNotificationSetting())).exact_alarm === 'granted');
for (const h of ['prayer', 'quran', 'qibla', 'settings/azan']) { await p.evaluate(h => location.hash = h, h); await wait(3); shot(h.replace(/\//g, '-')); }
// Back button
await p.evaluate(() => location.hash = 'home'); await p.evaluate(() => location.hash = 'prayer'); await p.click('[data-menu]'); sh('input keyevent 4');
ok('Back closes the menu', await until(() => !document.querySelector('#menu').open && location.hash === '#prayer')); sh('input keyevent 4'); ok('Back goes to the page before', await until(() => location.hash === '#home'));
// 1. open on the screen: Wardi plays it, the alert stays quiet
const azans = pend.filter(n => n.x.kind === 'azan');
await clock(azans[0].at - 12000); await wait(20); console.log('phone time', sh('date -u').trim(), 'azan', new Date(azans[0].at).toISOString()); shot('open-azan');
ok('open: azan screen shows', await p.evaluate(() => !document.querySelector('#alarm').hidden)); ok('open: no second azan from the alert', !shown().length && !ringing(), shown()); ok('open: sound plays', sounding().length === 1, sounding().join('\n'));
sh('input keyevent 4'); await wait(1); ok('Back stops the azan', await p.evaluate(() => document.querySelector('#alarm').hidden) && !sounding().length, sounding());
// 2. closed: the whole azan
sh('input keyevent 3'); await wait(5); ok('background: the page knows', await p.evaluate(() => document.hidden)); ok('background: Wardi is silent', !sounding().length, sounding().join('\n')); sh(`am kill ${P}`); await wait(2); if (sh(`pidof ${P}`).trim()) { console.log('stopped by force'); sh(`kill -9 $(pidof ${P})`); await wait(2); } const dead = !sh(`pidof ${P}`).trim(); ok('closed: Wardi is not running', dead);
await clock(azans[1].at - 12000); await wait(20); console.log('phone time', sh('date -u').trim(), 'azan', new Date(azans[1].at).toISOString()); ok('closed: alert is shown', shown().some(l => /wardi-azan/.test(l)), shown().join('\n') || 'none'); const rang = ringing(); { const m = azans[1].x?.sound; ok('the default azan is the new one', m === 'adhan_wardi', m); }
ok('closed: azan sounds', rang, sounding().join('\n') || 'silence'); if (!rang) console.log('WHY', sh('dumpsys notification | grep -i -E "wardi|mSound|vibrat|Polite|ringer|zen_mode|mInterruptionFilter" | head -40; dumpsys audio | grep -i -A6 -E "STREAM_NOTIFICATION|Ringer mode|Audio Focus stack" | head -60'), adb('logcat', '-d').split('\n').filter(l => /NotificationAttention|NotificationPlayer|MediaPlayer|RingtonePlayer|Notification.*sound/i.test(l)).slice(-25).join('\n')); shot('closed-azan');
await wait(45); ok('closed: still sounding after a minute', ringing(), sounding().join('\n') || 'silence');
sh('cmd statusbar expand-notifications'); await wait(2); sh('uiautomator dump /sdcard/u.xml'); const m = /text="[^"]*azan"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(sh('cat /sdcard/u.xml')); shot('list'); ok('list pulled down: azan goes on', ringing(), 'silence'); ok('alert can be tapped', !!m);
if (m) { adb('logcat', '-c'); sh(`input tap ${(+m[1] + +m[3]) / 2} ${(+m[2] + +m[4]) / 2}`); await wait(7); p = await page(); watch(); await wait(3); shot('tapped'); console.log('after the tap', await p.evaluate(() => [document.querySelector('#alarm').hidden, document.querySelector('#al-play')?.hidden, location.hash].join())); ok('tap: azan stops', !ringing(), sounding().join('\n')); ok('tap: the words open', await p.evaluate(() => !document.querySelector('#alarm').hidden && !document.querySelector('#al-play').hidden)); await p.evaluate(() => document.querySelector('#al-stop')?.click()); }
// the Stop button, at the next azan, with older alerts waiting in the list
sh('input keyevent 3'); await wait(4); await clock(azans[2].at - 12000); await wait(20); ok('next azan sounds with other alerts waiting', ringing(), sounding().join('\n') || 'silence');
sh('cmd statusbar expand-notifications'); await wait(2); sh('uiautomator dump /sdcard/u.xml'); const st = /text="stop"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/i.exec(sh('cat /sdcard/u.xml')); shot('stop'); ok('Stop button is there', !!st);
if (st) { sh(`input tap ${(+st[1] + +st[3]) / 2} ${(+st[2] + +st[4]) / 2}`); await wait(3); ok('Stop button stops the azan', !ringing() && !/ServiceRecord[^\n]*AzanService/.test(sh(`dumpsys activity services ${P}`))); } sh('cmd statusbar collapse');
// opened from its icon while the azan sounds
sh('input keyevent 3'); await wait(4); await clock(azans[3].at - 12000); await wait(40); ok('fourth azan sounds', ringing(), 'silence'); p = await open(); watch(); await wait(6); shot('icon');
ok('icon: azan goes on, with its screen', ringing() && await p.evaluate(() => !document.querySelector('#alarm').hidden), sounding().join('\n') || 'silence'); await p.evaluate(() => document.querySelector('#al-stop').click()); await wait(2); ok('icon: Stop azan stops it', !ringing() && await p.evaluate(() => document.querySelector('#alarm').hidden));
sh('input keyevent 3'); await wait(4);
// a phone on silent stays quiet
sh('cmd audio set-ringer-mode SILENT'); await clock(azans[4].at - 12000); await wait(20); console.log('ringer', sh('dumpsys audio').match(/mode \(external\) = (\w+)/)?.[1]); ok('on silent: alert without sound', !ringing() && shown().length > 0, shown().join('\n')); sh('cmd audio set-ringer-mode NORMAL');
// 3. Quran with the screen off
p = await open(); await p.evaluate(() => location.hash = 'quran'); await wait(3); await p.evaluate(() => document.querySelector('#a-play').click()); await wait(12);
const net = sounding().length > 0; ok('Quran plays', net, sounding()); ok('Quran service is on', /PlayService/.test(sh(`dumpsys activity services ${P}`)));
sh('svc power stayon false; input keyevent 223'); await wait(75); ok('Quran goes on with the screen off', sounding().length > 0, sounding()); sh('input keyevent 224; input keyevent 82; svc power stayon true'); await wait(1); sh('cmd statusbar expand-notifications'); await wait(2); shot('quran-alert'); sh('cmd statusbar collapse');
await p.evaluate(() => document.querySelector('#a-play').click()); await wait(12); ok('Quran service ends', !/ServiceRecord[^\n]*PlayService/.test(sh(`dumpsys activity services ${P}`)));
// 4. restart, with an azan missed while the phone was off
await wait(2); const n0 = alarms(); sh('input keyevent 3'); adb('reboot'); await wait(15); adb('wait-for-device'); for (let i = 0; i < 90 && sh('getprop sys.boot_completed').trim() !== '1'; i++) await wait(2);
let t = 0; while (t < 150 && alarms() < 90) { await wait(5); t += 5; } console.log('alarms back after', t, 's'); if (alarms() < 90) console.log('WHY', sh(`dumpsys package ${P} | grep -i -E "stopped|BootReceiver|BOOT" | head`), adb('logcat', '-d').split('\n').filter(l => /wardi|LocalNotif/i.test(l)).slice(-40).join('\n')); await wait(20); ok('restart: alarms are set again', alarms() > 90, `${alarms()} of ${n0}`); ok('restart: nothing sounds late', !ringing() && !shown().length, shown()); console.log('alarms before and after restart', n0, alarms());
ok('no page errors', !errs.length, errs); const log = adb('logcat', '-d', '-b', 'crash'); ok('no crashes', !log.includes(P), log);
await dev?.close().catch(() => {}); console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
