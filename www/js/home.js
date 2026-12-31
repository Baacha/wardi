// Opening page: today's date and place, next prayer, dhikr of the day, and the way in to everything else.
import { $, S, esc, icon, load, today, addDay, loc } from './core.js';
import { remTimes, REM } from './prayer.js';
import { scoreDay, scoreOf, value } from './score.js';
import { cue, hijri, placeDialog, timesFor } from './prayer.js';
import { clock } from './core.js';
import { hij, next, gap, fastStart, MONTHS } from './hijri.js';
import { current } from './azkar.js';
const DAILY = ['z21', 'z33', 'z30', 'z26', 'z31', 'z32', 'z28', 'z29', 'z19', 'z20'];
const PIC = {
  khatmah: '<path d="M14 46 42 26M42 46 14 26" stroke="#8a5a2b" stroke-width="4"/><path d="M28 14C22 9 14 8 6 8v20c8 0 16 1 22 6 6-5 14-6 22-6V8c-8 0-16 1-22 6z" fill="#fffdf4" stroke="#1c7a48" stroke-width="2.500"/><path d="M28 14v20M12 15c4 0 7 .5 10 2M12 21c4 0 7 .5 10 2M44 15c-4 0-7 .5-10 2M44 21c-4 0-7 .5-10 2" stroke="#1c7a48" stroke-width="1.800"/><circle cx="58" cy="36" r="10" fill="#d8ab45"/><path d="m53.500 36 3.500 3.500 6-6.500" stroke="#fff" stroke-width="2.800"/>',
  prayer: '<circle cx="21" cy="26" r="18" fill="#fffdf4" stroke="#d8ab45" stroke-width="4"/><path d="M21 15v11l7 5" stroke="#1c3527" stroke-width="3"/><path d="M42 16h28v30H42z" fill="#1b1b1b" stroke="#d8ab45" stroke-width="1.500"/><path d="M42 22h28v5H42z" fill="#d8ab45"/><path d="M57 33h7v13h-7z" fill="#d8ab45"/>',
  tasbih: '<g fill="#1c7a48"><circle cx="36" cy="6" r="4.500"/><circle cx="47" cy="9" r="4.500"/><circle cx="54" cy="18" r="4.500"/><circle cx="54" cy="29" r="4.500"/><circle cx="18" cy="18" r="4.500"/><circle cx="25" cy="9" r="4.500"/><circle cx="18" cy="29" r="4.500"/></g><g fill="#d8ab45"><circle cx="47" cy="37" r="4.500"/><circle cx="25" cy="37" r="4.500"/><circle cx="36" cy="40" r="5"/></g><path d="M36 45v7M32 45l-3 7M40 45l3 7" stroke="#d8ab45" stroke-width="2.500"/>',
  azkar: '<circle cx="24" cy="24" r="10" fill="#d8ab45"/><path d="M24 6v4M24 38v4M6 24h4M38 24h2M11 11l3 3M11 37l3-3M37 11l-3 3" stroke="#d8ab45" stroke-width="3"/><path d="M62 38A17 17 0 0 1 48 11a17 17 0 1 0 19 23 17 17 0 0 1-5 4z" fill="#1c7a48"/>'
};
PIC.calendar = '<rect x="10" y="8" width="44" height="40" rx="5" fill="#fffdf4" stroke="#1c7a48" stroke-width="3"/><path d="M10 13a5 5 0 0 1 5-5h34a5 5 0 0 1 5 5v7H10z" fill="#1c7a48"/><path d="M22 4v8M42 4v8" stroke="#d8ab45" stroke-width="3.500"/><path d="M38 41a9 9 0 1 1 0-15 7.500 7.500 0 1 0 0 15z" fill="#d8ab45"/>';
PIC.score = '<rect x="12" y="7" width="38" height="44" rx="5" fill="#fffdf4" stroke="#1c7a48" stroke-width="3"/><rect x="22" y="2" width="18" height="9" rx="3" fill="#d8ab45"/><path d="m19 21 3 3 5-6M19 33l3 3 5-6M33 22h10M33 34h10M20 44h23" stroke="#1c7a48" stroke-width="2.800"/>';
PIC.qibla = '<circle cx="30" cy="27" r="22" fill="#fffdf4" stroke="#1c7a48" stroke-width="3"/><path d="m30 10 7 21-7-4-7 4z" fill="#d8ab45"/><path d="M30 5v3M30 46v3M8 27h3M49 27h3" stroke="#1c7a48" stroke-width="2.500"/>';
PIC.dhikr = '<path d="M8 14h34M8 27h34M8 40h22" stroke="#1c7a48" stroke-width="4"/><circle cx="56" cy="14" r="5" fill="#d8ab45"/><circle cx="56" cy="27" r="5" fill="#d8ab45"/><circle cx="56" cy="40" r="5" fill="#d8ab45"/>';
PIC.sleep = '<path d="M44 34A17 17 0 0 1 26 8a18 18 0 1 0 20 25z" fill="#1c7a48"/><path d="m52 8 2 5 5 2-5 2-2 5-2-5-5-2 5-2zM62 26l1.500 3.500L67 31l-3.500 1.500L62 36l-1.500-3.500L57 31l3.500-1.500z" fill="#d8ab45"/>';
// Greetings, countdown and fasting reminders, each only on the days it is due.
export function due(now) {
  const d = today(), t = timesFor(d), late = now >= t.maghrib, h = hij(d), n = late ? hij(addDay(d, 1)) : h, L = [], at = x => clock(x, S.place.tz); // the Islamic day begins at Maghrib
  const eid = n.m === 10 && n.d <= 3 ? 'Eid al-Fitr' : n.m === 12 && n.d >= 10 && n.d <= 13 ? 'Eid al-Adha' : '';
  if (eid) L.push(['fest', 'عيد مبارك', 'Eid Mubarak', `${eid}. Taqabbal Allahu minna wa minkum.`]);
  else if (n.m === 9) L.push(['fest', 'رمضان مبارك', 'Ramadan Mubarak', h.m !== 9 ? 'The first fast is tomorrow, in sha Allah.' : late ? `Day ${h.d} is complete. Suhoor ends at Fajr, ${at(timesFor(addDay(d, 1)).fajr)}.` : now < t.fajr ? `Day ${h.d}. Suhoor ends at Fajr, ${at(t.fajr)}.` : `Day ${h.d}. Iftar at Maghrib, ${at(t.maghrib)}.`]);
  const w = remTimes(d, t), sd = scoreDay(), R = S.rem, x = +now, act = k => value(sd, k) === 1;
  if (w.ramadan && x >= +t.fajr - 90 * 6e4 && x < +t.fajr) L.push(['fast', '', 'Time for suhoor', `Finish before Fajr at ${at(t.fajr)}.`, 'prayer', 'recent']);
  if (w.ramadan && x >= +t.maghrib - 36e5 && x < +t.maghrib) L.push(['fast', '', 'Iftar is near', `Maghrib is at ${at(t.maghrib)}.`, 'prayer', 'recent']);
  if (w.ramadan && x >= +t.maghrib && x < +t.maghrib + 30 * 6e4) L.push(['dua', 'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ', 'Time for iftar', 'The thirst is gone, the veins are moistened and the reward is confirmed, if Allah wills. Abu Dawud 2357.', 'prayer']);
  if (R.duha && x >= w.duhaA && x < w.duhaB && !act('duha')) L.push(['fast', '', 'Time for Salat al-Duha', `Until ${at(w.duhaB)}.`, 'score', 'sun']);
  const nightIsha = x < +t.fajr ? remTimes(addDay(d, -1)).witr : w.witr;
  if (R.witr && x >= nightIsha && (x < +t.fajr || x > +t.isha) && !act('witr')) L.push(['fast', '', 'Time for Shaf‘ and Witr', 'Pray them before you sleep, or before Fajr.', 'score', 'moon']);
  if (R.score && (x < +t.fajr || x >= w.score) && scoreOf(sd).pct < 100) L.push(['fast', '', 'Complete your scorecard before sleep', `${scoreOf(sd).done} of ${scoreOf(sd).total} complete`, 'score', 'score']);
  const f = fastStart(h), list = `${f === 14 ? '14 and 15' : '13, 14 and 15'} ${MONTHS[h.m - 1]}`;
  if (f && h.d === f - 1) L.push(['fast', '', 'Ayyam al-Bid begins tomorrow', `Recommended fasts on ${list}.`]);
  else if (f && h.d >= f && h.d <= 15 && !(late && h.d === 15)) L.push(['fast', '', late ? 'Ayyam al-Bid continues tomorrow' : 'Today is one of Ayyam al-Bid', late ? `The next fast is ${h.d + 1} ${MONTHS[h.m - 1]}.` : `A recommended fast. Iftar at Maghrib, ${at(t.maghrib)}.`]);
  if (h.m !== 9 && n.m !== 9 && !eid) { const r = next(9, 1, d); if (r) L.push(['count', gap(d, r), gap(d, r) === 1 ? 'day to Ramadan' : 'days to Ramadan', `Expected ${new Date(r + 'T12:00Z').toLocaleDateString(loc(), { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`]); }
  return L;
}
export const greeting = now => { const t = timesFor(today()); return now >= t.fajr && now < t.dhuhr ? 'Good morning' : now >= t.dhuhr && now < t.maghrib ? 'Good afternoon' : 'Good evening'; };
const pic = k => `<svg class="pic" viewBox="0 0 74 54" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PIC[k]}</svg>`;
export async function render() {
  const v = $('#v-home'), now = new Date(), tz = S.place.tz, c = cue(now), d = today(), k = S.khatmah, az = current(), sc = scoreOf(scoreDay());
  const from = { gps: 'Your location', zone: 'From your time zone', sample: 'Example location', city: 'Chosen city' }[S.place.src] || '';
  const part = o => now.toLocaleDateString(loc(), { timeZone: tz, ...o });
  v.innerHTML = `<div class="hh"><div class="wrap"><button class="icon" data-menu aria-label="Menu">${icon('menu')}</button>
      <p class="wd">${greeting(now)}</p><h1>${hijri(now)}</h1><p class="gd">${part({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      <button class="ghost loc" id="h-place" aria-label="Change location, now ${esc(S.place.name)}">${icon('pin')}<span>${esc(S.place.name)}${S.place.country && S.place.country !== S.place.name ? `, ${esc(S.place.country)}` : ''}</span></button></div></div>
  <div class="wrap home">
    <a class="nx" href="#prayer"><div><p id="h-l">${c.label}</p><b id="h-n">${c.en}</b><small class="num" id="h-c">${c.left}</small></div><div class="r"><time class="num" id="h-t">${clock(c.at, tz)}</time><small>${from}</small></div></a>
    ${due(now).map(([c, a, b, p, to = 'calendar', ic = 'moon']) => `<a class="due ${c}" href="#${to}">${c === 'fast' ? icon(ic) : `<span class="${c === 'count' ? 'num' : 'ar'}"${c === 'fest' || c === 'dua' ? ' lang="ar" dir="rtl"' : ''}>${a}</span>`}<div><b>${b}</b><small>${p}</small></div></a>`).join('')}
    <section class="dh" id="h-d"><h2>Dhikr of the day</h2><p class="ar">…</p></section>
    <a class="qc" href="#quran"><img src="icons/wardi-192.png" alt=""><span><b>Quran</b><small id="h-q">Read and listen, page ${S.page}</small></span>${icon('right')}</a>
    <a class="due scc" href="#score">${pic('score')}<div><b>The Mu’min Scorecard</b><small>${sc.done} of ${sc.total} complete</small><div class="pbar"><i style="width:${sc.pct}%"></i></div></div></a>
    <h2 class="ex">Explore</h2>
    <div class="ex4">
      <a href="#khatmah">${pic('khatmah')}<b>Khatmah</b>${k ? `<small>Page ${k.done} of 604</small><div class="pbar"><i style="width:${k.done / 6.04}%"></i></div>` : '<small>Complete the Quran at your own pace</small>'}</a>
      <a href="#prayer">${pic('prayer')}<b>Prayer times</b><small>Azan and iqama</small></a>
      <a href="#qibla">${pic('qibla')}<b>Qibla</b><small>Direction of the Kaaba</small></a>
      <a href="#tasbih">${pic('tasbih')}<b>Tasbih</b><small>${S.tasbih.days[d] ? `${S.tasbih.days[d]} counted today` : 'Count your dhikr'}</small></a>
      <a href="#azkar/${az}">${pic('azkar')}<b>${az === 'm' ? 'Morning azkar' : 'Evening azkar'}</b><small>${S.azdone[d]?.[az] ? 'Complete for today' : 'From Hisn al-Muslim'}</small></a>
      <a href="#azkar/ds">${pic('dhikr')}<b>Daily dhikr</b><small>Short and long lists</small></a>
      <a href="#azkar/s">${pic('sleep')}<b>Before sleep</b><small>${S.azdone[d]?.s ? 'Complete for today' : 'Azkar for bedtime'}</small></a>
      <a href="#calendar">${pic('calendar')}<b>Islamic calendar</b><small>Months, fasts and Eid</small></a>
    </div></div>`;
  $('#h-place').onclick = placeDialog;
  try {
    const [Z, SUR] = await Promise.all([load('azkar'), load('surahs')]), all = [...Z.m, ...Z.e, ...Z.x], n = Math.floor(Date.parse(d) / 864e5);
    const z = all.find(x => x[0] === DAILY[n % DAILY.length]); if (!$('#h-d')) return;
    $('#h-d').innerHTML = `<h2>Dhikr of the day</h2><p class="ar" lang="ar" dir="rtl">${esc(z[1])}</p><p class="en">${esc(z[3])}</p>`;
    let i = 113; while (SUR[i][4] > S.page) i--; $('#h-q').textContent = `Continue at ${SUR[i][0]}, page ${S.page}`;
  } catch { $('#h-d')?.remove(); }
}
let was = '', n = 14;
export function live() { // once a second while the page is open
  if (!$('#h-c')) return; const c = cue(new Date());
  $('#h-c').textContent = c.left; $('#h-n').textContent = c.en; $('#h-l').textContent = c.label;
  if (++n % 15) return; // a new prayer, greeting or reminder redraws the page
  const now = new Date(), key = c.k + +c.at + today() + greeting(now) + JSON.stringify(due(now)); if (was && key !== was) render(); was = key;
}
