// Opening page: today's date and place, next prayer, dhikr of the day, and the way in to everything else.
import { $, S, esc, icon, load, today, addDay, loc } from './core.js';
import { flag, langDialog } from './setup.js';
import { remTimes, REM } from './prayer.js';
import { scoreDay, scoreOf, value } from './score.js';
import { cue, hijri, placeDialog, timesFor } from './prayer.js';
import { clock } from './core.js';
import { hij, next, gap, fastStart, MONTHS } from './hijri.js';
import { current } from './azkar.js';
const DAILY = ['z21', 'z33', 'z30', 'z26', 'z31', 'z32', 'z28', 'z29', 'z19', 'z20'];
const PIC = {
  khatmah: '<path d="M14 46 42 26M42 46 14 26" stroke="#8a5a2b" stroke-width="4"/><path d="M28 14C22 9 14 8 6 8v20c8 0 16 1 22 6 6-5 14-6 22-6V8c-8 0-16 1-22 6z" fill="#fff" stroke="currentColor" stroke-width="2.500"/><path d="M28 14v20M12 15c4 0 7 .5 10 2M12 21c4 0 7 .5 10 2M44 15c-4 0-7 .5-10 2M44 21c-4 0-7 .5-10 2" stroke="currentColor" stroke-width="1.800"/><circle cx="58" cy="36" r="10" fill="#d6a128"/><path d="m53.500 36 3.500 3.500 6-6.500" stroke="#fff" stroke-width="2.800"/>',
  prayer: '<circle cx="21" cy="26" r="18" fill="#fff" stroke="#d6a128" stroke-width="4"/><path d="M21 15v11l7 5" stroke="#1c3527" stroke-width="3"/><path d="M42 16h28v30H42z" fill="#1b1b1b" stroke="#d6a128" stroke-width="1.500"/><path d="M42 22h28v5H42z" fill="#d6a128"/><path d="M57 33h7v13h-7z" fill="#d6a128"/>',
  tasbih: '<g fill="currentColor"><circle cx="38" cy="5.500" r="4.600"/><circle cx="48" cy="8" r="4.600"/><circle cx="55" cy="15.500" r="4.600"/><circle cx="56" cy="25.500" r="4.600"/><circle cx="50.500" cy="34" r="4.600"/><circle cx="41" cy="38" r="4.600"/><circle cx="28" cy="8.500" r="4.600"/><circle cx="21" cy="16" r="4.600"/><circle cx="20.500" cy="26" r="4.600"/></g><g fill="#d6a128"><circle cx="29" cy="36" r="5.500"/><path d="m26 40-9 9c3 3 8 4 12 3l3-11z"/></g>',
  azkar: '<circle cx="24" cy="24" r="10" fill="#d6a128"/><path d="M24 6v4M24 38v4M6 24h4M38 24h2M11 11l3 3M11 37l3-3M37 11l-3 3" stroke="#d6a128" stroke-width="3"/><path d="M62 38A17 17 0 0 1 48 11a17 17 0 1 0 19 23 17 17 0 0 1-5 4z" fill="currentColor"/>'
};
PIC.calendar = '<rect x="10" y="8" width="44" height="40" rx="5" fill="#fff" stroke="currentColor" stroke-width="3"/><path d="M10 13a5 5 0 0 1 5-5h34a5 5 0 0 1 5 5v7H10z" fill="currentColor"/><path d="M22 4v8M42 4v8" stroke="#d6a128" stroke-width="3.500"/><path d="M38 41a9 9 0 1 1 0-15 7.500 7.500 0 1 0 0 15z" fill="#d6a128"/>';
PIC.book = '<path d="M15 9a5 5 0 0 1 5-5h37v46H21a6 6 0 0 1-6-6z" fill="currentColor"/><path d="M53 39H21a3.500 3.500 0 0 0 0 7h32z" fill="#fff"/><path d="M40 4h10v18l-5-4-5 4z" fill="#d6a128"/>';
PIC.kids = '<path d="M37 14C30 9 20 8 8 8v34c12 0 22 1 29 6 7-5 17-6 29-6V8c-12 0-22 1-29 6z" fill="#fff" stroke="currentColor" stroke-width="3"/><path d="M37 14v34" stroke="currentColor" stroke-width="2.500"/><path d="M31 20c1 6-2 8-9 8s-9-3-7-9" stroke="currentColor" stroke-width="3.500"/><circle cx="22.500" cy="35" r="2.600" fill="currentColor"/><path d="m45 36 1.500-6L62 13l5 4.500L51 34.500z" fill="#d6a128"/>';
PIC.stats = '<path d="M12 48h46" stroke="currentColor" stroke-width="3"/><path d="M16 30h9v16h-9zM45 8h9v38h-9z" fill="currentColor"/><path d="M30 19h10v27H30z" fill="#d6a128"/>';
PIC.score = '<rect x="17" y="7" width="40" height="44" rx="5" fill="#fff" stroke="currentColor" stroke-width="3.500"/><path d="M27 4h20v9H27z" fill="currentColor"/><path d="m24 24 3 3 6-6M24 38l3 3 6-6" stroke="#d6a128" stroke-width="3"/><path d="M39 25h11M39 39h11" stroke="currentColor" stroke-width="3"/>';
PIC.qibla = '<circle cx="30" cy="27" r="22" fill="#fff" stroke="currentColor" stroke-width="3"/><path d="m30 10 7 21-7-4-7 4z" fill="#d6a128"/><path d="M30 5v3M30 46v3M8 27h3M49 27h3" stroke="currentColor" stroke-width="2.500"/>';
PIC.dhikr = '<path d="M27 11h34M27 27h34M27 43h34" stroke="currentColor" stroke-width="6"/><circle cx="14" cy="11" r="5" fill="currentColor"/><circle cx="14" cy="27" r="5" fill="#d6a128"/><circle cx="14" cy="43" r="5" fill="#d6a128"/>';
PIC.sleep = '<path d="M44 38A19 19 0 0 1 27 7a21 21 0 1 0 25 27 19 19 0 0 1-8 4z" fill="currentColor"/><path d="M44 22h6l-6 7h6M53 12h7l-7 8h7M63 2h8l-8 9h8" stroke="#d6a128" stroke-width="2.600"/>';
PIC.evening = '<path d="M44 40A20 20 0 0 1 27 6a22 22 0 1 0 27 28 20 20 0 0 1-10 6z" fill="currentColor"/><path d="m52 7 2.200 5 5.300.6-4 3.600 1.200 5.300-4.700-2.800-4.700 2.800 1.200-5.300-4-3.600 5.300-.6zM65 23l1.400 3 3.300.4-2.500 2.300.7 3.300-2.900-1.700-2.900 1.700.7-3.300-2.500-2.300 3.300-.4z" fill="#d6a128"/>';
PIC.mosque = '<path fill="currentColor" d="M37 2a5 5 0 1 0 4 8 4 4 0 1 1-4-8zM36 13h2v4c9 4 15 10 15 18H21c0-8 6-14 15-18zM8 32c0-3 2-5 4-7 2 2 4 4 4 7v3h42v-3c0-3 2-5 4-7 2 2 4 4 4 7v20H44V44a7 7 0 0 0-14 0v8H8z"/>';
PIC.moon = '<path d="M46 40A19 19 0 0 1 28 8a21 21 0 1 0 24 27 19 19 0 0 1-6 5z" fill="currentColor"/>';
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
  if (h.m !== 9 && n.m !== 9 && !eid) { const r = next(9, 1, d); if (r) L.push(['count', gap(d, r), gap(d, r) === 1 ? 'day to Ramadan' : 'days to Ramadan', `Expected ${new Date(r + 'T12:00Z').toLocaleDateString(loc(), { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}`]); }
  return L;
}
export const greeting = now => { const t = timesFor(today()); return now >= t.fajr && now < t.dhuhr ? 'Good morning' : now >= t.dhuhr && now < t.maghrib ? 'Good afternoon' : 'Good evening'; };
const pic = k => `<svg class="pic" viewBox="0 0 74 54" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PIC[k]}</svg>`;
export async function render() {
  const v = $('#v-home'), now = new Date(), tz = S.place.tz, c = cue(now), d = today(), k = S.khatmah, az = current(), sc = scoreOf(scoreDay());
  const part = o => now.toLocaleDateString(loc(), { timeZone: tz, ...o });
  const tile = (h, p, l, x = '') => `<a href="#${h}">${pic(p)}<b>${l}</b>${x}</a>`;
  const D = due(now), cd = D.find(x => x[0] === 'count');
  v.innerHTML = `<div class="top1"><div class="art" role="img" aria-label="Wardi"></div><button class="icon" data-menu aria-label="Menu">${icon('menu')}</button><button class="icon lg" id="h-lang" aria-label="Language">${flag(S.lang)}</button></div>
  <div class="wrap home">
    <div class="wh1"><span>${greeting(now)}</span><b>${hijri(now)}</b><span>${part({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
    <div class="nx"><div class="nh">${pic('mosque')}<div><a href="#prayer"><p><span id="h-l"${c.label === 'Next prayer' ? ' hidden' : ''}>${c.label}</span> <span id="h-n">${c.en}</span> <small class="num" id="h-c">${c.left}</small></p><b><time class="num" id="h-t">${clock(c.at, tz)}</time></b></a><button class="loc" id="h-place" aria-label="Change location, now ${esc(S.place.name)}">${icon('pin')}<span>${esc(S.place.name)}</span></button></div></div><i></i>
      <a class="nh cd" href="#calendar">${pic('moon')}<div>${cd ? `<div class="cdl"><b class="num big">${cd[1]}</b><b>${cd[2]}</b></div><small>${cd[3]}</small>` : `<b>${hijri(now)}</b><small>Islamic calendar</small>`}</div></a></div>
    <div class="dues">${D.filter(x => x !== cd).map(([c, a, b, p, to = 'calendar', ic = 'moon']) => `<a class="due ${c}" href="#${to}">${c === 'fast' ? icon(ic) : `<span class="${c === 'count' ? 'num' : 'ar'}"${c === 'fest' || c === 'dua' ? ' lang="ar" dir="rtl"' : ''}>${a}</span>`}<div><b>${b}</b><small>${p}</small></div></a>`).join('')}</div>
    <button class="dh" id="h-d" aria-expanded="false"><span class="dt">Dhikr of the day</span><span class="ar">…</span></button>
    <div class="ex4">${tile('quran', 'khatmah', 'Quran')}${tile('score', 'score', 'Scorecard', `<i class="num">${sc.pct}%</i>`)}${tile('azkar/' + az, az === 'm' ? 'azkar' : 'evening', az === 'm' ? 'Morning azkar' : 'Evening azkar')}${tile('azkar/ds', 'dhikr', 'Daily dhikr')}
      ${tile('tasbih', 'tasbih', 'Tasbih')}${tile('qibla', 'qibla', 'Qibla')}${tile('prayer', 'prayer', 'Prayer times')}${tile('azkar/s', 'sleep', 'Sleep azkar')}
      ${tile('calendar', 'calendar', 'Calendar')}${tile('khatmah', 'book', 'Khatmah', k ? `<i class="num">${Math.floor(k.done / 6.04)}%</i>` : '')}${tile('kids', 'kids', 'Kids Arabic')}${tile('stats', 'stats', 'Statistics')}</div></div>`;
  $('#h-place').onclick = placeDialog; $('#h-lang').onclick = langDialog;
  try {
    const Z = await load('azkar'), all = [...Z.m, ...Z.e, ...Z.x], i = Math.floor(Date.parse(d) / 864e5), z = all.find(x => x[0] === DAILY[i % DAILY.length]), b = $('#h-d'); if (!b) return;
    b.innerHTML = `<span class="dt">Dhikr of the day</span><span class="ar" lang="ar" dir="rtl">${esc(z[1])}</span><span class="en">${esc(z[3])}</span>`;
    b.onclick = () => b.setAttribute('aria-expanded', b.classList.toggle('open'));
  } catch { $('#h-d')?.remove(); }
}
let was = '', n = 14;
export function live() { // once a second while the page is open
  if (!$('#h-c')) return; const c = cue(new Date());
  $('#h-c').textContent = c.left; $('#h-n').textContent = c.en; $('#h-l').textContent = c.label; $('#h-l').hidden = c.label === 'Next prayer';
  if (++n % 15) return; // a new prayer, greeting or reminder redraws the page
  const now = new Date(), key = c.k + +c.at + today() + greeting(now) + JSON.stringify(due(now)); if (was && key !== was) render(); was = key;
}
