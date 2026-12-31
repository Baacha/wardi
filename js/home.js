// Opening page: today's date and place, next prayer, dhikr of the day, and the way in to everything else.
import { $, S, esc, icon, load, today } from './core.js';
import { cue, hijri, placeDialog } from './prayer.js';
import { clock } from './core.js';
import { current } from './azkar.js';
const DAILY = ['z21', 'z33', 'z30', 'z26', 'z31', 'z32', 'z28', 'z29', 'z19', 'z20'];
const PIC = {
  khatmah: '<path d="M14 46 42 26M42 46 14 26" stroke="#8a5a2b" stroke-width="4"/><path d="M28 14C22 9 14 8 6 8v20c8 0 16 1 22 6 6-5 14-6 22-6V8c-8 0-16 1-22 6z" fill="#fffdf4" stroke="#1c7a48" stroke-width="2.500"/><path d="M28 14v20M12 15c4 0 7 .5 10 2M12 21c4 0 7 .5 10 2M44 15c-4 0-7 .5-10 2M44 21c-4 0-7 .5-10 2" stroke="#1c7a48" stroke-width="1.800"/><circle cx="58" cy="36" r="10" fill="#d8ab45"/><path d="m53.500 36 3.500 3.500 6-6.500" stroke="#fff" stroke-width="2.800"/>',
  prayer: '<circle cx="21" cy="26" r="18" fill="#fffdf4" stroke="#d8ab45" stroke-width="4"/><path d="M21 15v11l7 5" stroke="#1c3527" stroke-width="3"/><path d="M42 16h28v30H42z" fill="#1b1b1b" stroke="#d8ab45" stroke-width="1.500"/><path d="M42 22h28v5H42z" fill="#d8ab45"/><path d="M57 33h7v13h-7z" fill="#d8ab45"/>',
  tasbih: '<g fill="#1c7a48"><circle cx="36" cy="6" r="4.500"/><circle cx="47" cy="9" r="4.500"/><circle cx="54" cy="18" r="4.500"/><circle cx="54" cy="29" r="4.500"/><circle cx="18" cy="18" r="4.500"/><circle cx="25" cy="9" r="4.500"/><circle cx="18" cy="29" r="4.500"/></g><g fill="#d8ab45"><circle cx="47" cy="37" r="4.500"/><circle cx="25" cy="37" r="4.500"/><circle cx="36" cy="40" r="5"/></g><path d="M36 45v7M32 45l-3 7M40 45l3 7" stroke="#d8ab45" stroke-width="2.500"/>',
  azkar: '<circle cx="24" cy="24" r="10" fill="#d8ab45"/><path d="M24 6v4M24 38v4M6 24h4M38 24h2M11 11l3 3M11 37l3-3M37 11l-3 3" stroke="#d8ab45" stroke-width="3"/><path d="M62 38A17 17 0 0 1 48 11a17 17 0 1 0 19 23 17 17 0 0 1-5 4z" fill="#1c7a48"/>'
};
const pic = k => `<svg class="pic" viewBox="0 0 74 54" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PIC[k]}</svg>`;
export async function render() {
  const v = $('#v-home'), now = new Date(), tz = S.place.tz, c = cue(now), d = today(), k = S.khatmah, az = current();
  const from = { gps: 'Your location', zone: 'From your time zone', sample: 'Example location', city: 'Chosen city' }[S.place.src] || '';
  const part = o => now.toLocaleDateString('en-GB', { timeZone: tz, ...o });
  v.innerHTML = `<div class="hh"><div class="wrap"><button class="icon" data-menu aria-label="Menu">${icon('menu')}</button>
      <p class="wd">${part({ weekday: 'long' })}</p><h1>${hijri(now)}</h1><p class="gd">${part({ day: 'numeric', month: 'long', year: 'numeric' })}</p>
      <button class="ghost loc" id="h-place" aria-label="Change location, now ${esc(S.place.name)}">${icon('pin')}<span>${esc(S.place.name)}${S.place.country && S.place.country !== S.place.name ? `, ${esc(S.place.country)}` : ''}</span></button></div></div>
  <div class="wrap home">
    <a class="nx" href="#prayer"><div><p id="h-l">${c.label}</p><b id="h-n">${c.en}</b><small class="num" id="h-c">${c.left}</small></div><div class="r"><time class="num" id="h-t">${clock(c.at, tz)}</time><small>${from}</small></div></a>
    <section class="dh" id="h-d"><h2>Dhikr of the day</h2><p class="ar">…</p></section>
    <a class="qc" href="#quran"><img src="icons/wardi-192.png" alt=""><span><b>Quran</b><small id="h-q">Read and listen, page ${S.page}</small></span>${icon('right')}</a>
    <h2 class="ex">Explore</h2>
    <div class="ex4">
      <a href="#khatmah">${pic('khatmah')}<b>Khatmah</b>${k ? `<small>Page ${k.done} of 604</small><div class="pbar"><i style="width:${k.done / 6.04}%"></i></div>` : '<small>Complete the Quran at your own pace</small>'}</a>
      <a href="#prayer">${pic('prayer')}<b>Prayer times and qibla</b><small>Azan, iqama and direction</small></a>
      <a href="#tasbih">${pic('tasbih')}<b>Tasbih</b><small>${S.tasbih.days[d] ? `${S.tasbih.days[d]} counted today` : 'Count your dhikr'}</small></a>
      <a href="#azkar">${pic('azkar')}<b>${az === 'm' ? 'Morning azkar' : 'Evening azkar'}</b><small>${S.azdone[d]?.[az] ? 'Complete for today' : 'From Hisn al-Muslim'}</small></a>
    </div></div>`;
  $('#h-place').onclick = placeDialog;
  try {
    const [Z, SUR] = await Promise.all([load('azkar'), load('surahs')]), all = [...Z.m, ...Z.e], n = Math.floor(Date.parse(d) / 864e5);
    const z = all.find(x => x[0] === DAILY[n % DAILY.length]); if (!$('#h-d')) return;
    $('#h-d').innerHTML = `<h2>Dhikr of the day</h2><p class="ar" lang="ar" dir="rtl">${esc(z[1])}</p><p class="en">${esc(z[3])}</p>`;
    let i = 113; while (SUR[i][4] > S.page) i--; $('#h-q').textContent = `Continue at ${SUR[i][0]}, page ${S.page}`;
  } catch { $('#h-d')?.remove(); }
}
let was = '';
export function live() { // once a second while the page is open
  if (!$('#h-c')) return; const c = cue(new Date());
  $('#h-c').textContent = c.left; $('#h-n').textContent = c.en; $('#h-l').textContent = c.label;
  const key = c.k + +c.at; if (key !== was) { was = key; $('#h-t').textContent = clock(c.at, S.place.tz); }
}
