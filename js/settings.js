// Every adjustment in one place. Groups open in place and show their current value when closed.
import { $, $$, S, save, esc, icon, toast, EMBED, NATIVE, DROID, putAudio, getAudio, delAudio, applyTheme, today, addDay, CAN_BUZZ, SWITCH } from './core.js';
import { hij, MONTHS } from './hijri.js';
import { LANGS } from './i18n.js';
import { setup, setLang } from './setup.js';
import { PRAYERS, METHODS, methodName, toggleAzan, preview, exportIcs, placeDialog, locate, render as drawPrayer } from './prayer.js';
import { RIWAYAT, QARI, TAFSIR, setRate, setRiwaya, setQari, setSheikh, saveMushaf } from './quran.js';
import { SETS, add, bell } from './tasbih.js';
const open = new Set();
const sel = (id, v, o) => `<select id="${id}">${o.map(([a, b]) => `<option value="${a}"${String(a) === String(v) ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
const num = (id, v, l, max = 180, u = 'min') => `<label class="line" for="${id}">${l}<span><input id="${id}" type="number" inputmode="numeric" min="0" max="${max}" value="${v}"> ${u}</span></label>`;
const hm = (id, v, l) => `<label class="line" for="${id}">${l}<input id="${id}" class="hm" inputmode="numeric" autocomplete="off" maxlength="5" value="${v}"></label>`; // always 24-hour, whatever the phone uses
const toHm = s => { const d = s.replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632).replace(/[^\d:.]/g, ''), m = /^(\d{1,2})[:.]?(\d{2})$/.exec(d); return m && +m[1] < 24 && +m[2] < 60 ? `${m[1].padStart(2, '0')}:${m[2]}` : ''; };
const chk = (id, on, l, sub) => `<label class="line"><span>${l}${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" id="${id}"${on ? ' checked' : ''}></label>`;
const grp = (k, ic, t, now, html) => `<details class="grp" data-g="${k}"${open.has(k) ? ' open' : ''}><summary>${icon(ic)}<span>${t}<small>${now}</small></span>${icon('right')}</summary><div class="gb">${html}</div></details>`;
const THEMES = { light: 'Light', dark: 'Dark', auto: 'Match phone' }, VOICE = { 'adhan-wardi': 'Wardi azan', 'adhan-makkah': 'Makkah', 'adhan-madinah': 'Madinah', own: 'My recording' };
const HIJ = () => [-2, -1, 0, 1, 2].map(n => { const h = hij(addDay(today(), n - S.hijri)); return [n, `Today is ${h.d} ${MONTHS[h.m - 1]}${n ? '' : ' (Umm al-Qura)'}`]; });
export async function render(arg) {
  if (arg) { open.clear(); open.add(arg); }
  const own = { azan: !!await getAudio('azan'), 'azan-fajr': !!await getAudio('azan-fajr'), iqama: !!await getAudio('iqama') };
  const v = $('#v-settings'), t = S.tasbih, off = PRAYERS.filter(([k]) => !S.bell[k]).length;
  const rec = (k, l, none) => `<div class="line"><span>${l}<small>${own[k] ? 'Your recording' : none}</small></span><span class="row"><label class="btn">Choose file<input type="file" accept="audio/*" data-rec="${k}"></label>${own[k] ? `<button data-del="${k}">Remove</button>` : ''}</span></div>`;
  v.innerHTML = `<div class="wrap pg">
  ${grp('look', 'sun', 'Appearance', THEMES[S.theme], `<div class="seg3" role="group" aria-label="Light or dark">${Object.entries(THEMES).map(([k, l]) => `<button data-th="${k}" aria-pressed="${S.theme === k}">${l}</button>`).join('')}</div>`)}
  ${grp('lang', 'lang', 'Language', LANGS[S.lang], `<div class="seg3" role="group" aria-label="Language">${Object.entries(LANGS).map(([k, l]) => `<button data-lg="${k}" data-raw lang="${k}" aria-pressed="${S.lang === k}">${l}</button>`).join('')}</div>`)}
  ${EMBED ? '' : grp('perm', 'check', 'Permissions', 'Set up location, compass and alerts', '<button class="wide" id="s-perm">Set up location, compass and alerts</button>')}
  ${grp('place', 'pin', 'Location', `${esc(S.place.name)}, ${S.auto && S.place.src === 'gps' ? 'found automatically' : S.place.src === 'zone' ? 'from your time zone' : S.place.src === 'city' ? 'chosen by you' : S.auto ? 'automatic' : 'chosen by you'}`, `${EMBED ? '' : chk('s-auto', S.auto, 'Find my location automatically', 'Checked each time Wardi opens. It stays on this device.')}<div class="row"><button id="s-place">Choose a city</button>${EMBED ? '' : `<button id="s-gps">${icon('pin')}Update now</button>`}</div>`)}
  ${grp('azan', 'bell', 'Azan', S.on ? `On, ${VOICE[S.voice]}${off ? `, ${off} silenced` : ''}` : 'Off', `
    <p class="fine">${DROID ? 'The full azan sounds even when Wardi is closed. Tap the alert or swipe it away to stop it. It uses your phone’s alarm volume, and stays quiet when the phone is on silent. If it comes late or not at all, tap Open Settings, then Battery, and choose Unrestricted.' : NATIVE ? 'The alert plays about 28 seconds, the most iPhone allows. Tap it for the full azan. Open Wardi every two days to keep it going. If it is silent, check the ring switch, and allow Wardi in iPhone Settings, Focus, Sleep.' : 'The azan sounds while Wardi is open on your screen. A web app can’t ring once it is closed, so add the times to your calendar for alerts then.'}</p>
    <div class="row"><button class="${S.on ? '' : 'primary'}" id="s-on">${S.on ? 'Turn azan off' : 'Turn azan on'}</button>${DROID ? '<button data-set="app">Open Settings</button>' : NATIVE ? '' : '<button id="s-ics">Add 30 days to my calendar</button>'}</div>
    <label for="s-v">Azan sound</label>${sel('s-v', S.voice, Object.entries(VOICE).filter(([k]) => k !== 'own' || own.azan))}<div class="row"><button id="s-test">${icon('play')}Hear it</button></div>
    <h3>Prayers with azan</h3>${PRAYERS.map(([k, en]) => chk('s-b-' + k, S.bell[k], en)).join('')}
    <h3>Your own recordings</h3>${rec('azan', 'Azan', 'None added')}${rec('azan-fajr', 'Fajr azan', 'Built-in Fajr azan')}`)}
  ${grp('iqama', 'recent', 'Iqama', PRAYERS.map(([k]) => S.iqama[k]).join(', ') + ' min after azan', `${PRAYERS.map(([k, en]) => num('s-i-' + k, S.iqama[k], en)).join('')}<p class="fine">Set 0 for no iqama.</p>${rec('iqama', 'Iqama sound', 'A soft chime, with the words on screen')}<div class="row"><button id="s-iq">${icon('play')}Preview iqama</button></div>`)}
  ${grp('prayer', 'prayer', 'Prayer times', `${METHODS[methodName()]}, ${S.asr === 'Hanafi' ? 'Hanafi' : 'standard'} Asr`, `<label for="s-m">Calculation method</label>${sel('s-m', S.method, [['auto', `Automatic for ${S.place.country || 'your area'}`], ...Object.entries(METHODS)])}
    <label for="s-a">Asr</label>${sel('s-a', S.asr, [['Shafi', 'Standard (Shafi‘i, Maliki, Hanbali)'], ['Hanafi', 'Hanafi']])}`)}
  ${grp('dates', 'cal', 'Islamic calendar', HIJ().find(x => x[0] === S.hijri)[1], `<label for="s-h">Hijri date</label>${sel('s-h', S.hijri, HIJ())}<p class="fine">Move it if the moon was sighted on a different day where you are. Ramadan, Eid and the fasting days move with it.</p>${chk('s-w', S.white, 'Ayyam al-Bid reminder', 'The evening before the 13th')}`)}
  ${grp('rem', 'bell', 'Reminders', [['duha', 'Duha'], ['witr', 'Witr'], ['iftar', 'Iftar'], ['suhur', 'Suhoor'], ['score', 'Scorecard']].filter(x => S.rem[x[0]]).map(x => x[1]).join(', ') || 'Off', `${NATIVE ? '<p class="fine">Alerts need the azan turned on.</p>' : ''}
    ${chk('r-duha', S.rem.duha, 'Salat al-Duha')}${hm('r-duhaA', S.rem.duhaA, 'From')}${hm('r-duhaB', S.rem.duhaB, 'Until')}
    ${chk('r-witr', S.rem.witr, 'Shaf‘ and Witr')}${num('r-witrT', S.rem.witrT, 'After Isha', 300)}
    ${chk('r-iftar', S.rem.iftar, 'Iftar, in Ramadan')}${num('r-iftarT', S.rem.iftarT, 'Before Maghrib', 60)}
    ${chk('r-suhur', S.rem.suhur, 'Suhoor, in Ramadan')}${num('r-suhurT', S.rem.suhurT, 'Before Fajr')}
    ${chk('r-score', S.rem.score, 'Scorecard before sleep')}${hm('r-scoreT', S.rem.scoreT, 'At')}`)}
  ${grp('azkar', 'azkar', 'Azkar', [S.azkarOn.m && 'morning', S.azkarOn.e && 'evening', S.azkarOn.s && 'sleep'].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()) + (S.azkarOn.m || S.azkarOn.e || S.azkarOn.s ? ' reminders' : 'Reminders off'), `${chk('s-m-on', S.azkarOn.m, 'Morning reminder')}${num('s-m-t', S.azkarAfter.m, 'After Fajr')}${chk('s-e-on', S.azkarOn.e, 'Evening reminder')}${num('s-e-t', S.azkarAfter.e, 'After Asr')}${chk('s-s-on', S.azkarOn.s, 'Before sleep reminder')}${num('s-s-t', S.azkarAfter.s, 'After Isha', 300)}${S.lang === 'ar' ? '' : chk('s-en', S.english, S.lang === 'so' ? 'Muuji macnaha' : 'Show English meaning')}`)}
  ${grp('tasbih', 'tasbih', 'Tasbih', `Count to ${t.goal || 'any number'}${t.ms ? ', sound' : ''}${t.mv && CAN_BUZZ ? ', vibration' : ''}`, `<label for="s-ts">Dhikr to count</label>${sel('s-ts', t.set, [...Object.entries(SETS).map(([k, x]) => [k, x[0]]), ...t.custom.map((c, i) => ['c' + i, c[1] || c[0]])])}
    ${num('s-tg', t.goal, '<span>Count to<small>For a single dhikr. 0 for no limit.</small></span>', 100000, '')}<h3>At 33, 66, 99, 100 and 1,000</h3>${chk('s-ms', t.ms, 'Play a bell')}${navigator.audioSession && !NATIVE ? chk('s-loud', t.loud, 'Even when the phone is on silent', 'Leave this off if you count in the mosque.') : ''}${CAN_BUZZ ? chk('s-mv', t.mv, 'Vibrate when a dhikr is complete', SWITCH ? 'If you feel nothing, turn on System Haptics in iPhone Settings, Sounds & Haptics.' : '').replace('type="checkbox"', 'type="checkbox" switch') + chk('s-buzz', S.buzz, 'Also vibrate on each count') : ''}<div class="row"><button id="s-bell">${icon('play')}Hear the bell</button></div>
    <h3>Your own dhikr</h3>${t.custom.map((c, i) => `<div class="line"><span class="ar" dir="auto" data-raw>${esc(c[0])}</span><button data-dc="${i}">Delete</button></div>`).join('') || '<p class="fine">None added yet.</p>'}
    <div class="row"><button id="s-ta">Add your own</button><button id="s-tz">Clear today’s count (${t.days[today()] || 0})</button></div>`)}
  ${grp('quran', 'quran', 'Quran', QARI[S.qari][0], `<label for="s-q">Default qari</label>${sel('s-q', S.qari, Object.entries(QARI).map(([k, x]) => [k, x[0]]))}${S.qari === 'sufi' ? `<label for="s-r">Riwayah of Sheikh Abdur-Rasheed Sufi</label>${sel('s-r', S.riwaya, Object.entries(RIWAYAT).map(([k, x]) => [k, x[0]]))}<p class="fine">The Mushaf pages are in Hafs. In another riwayah some words will sound different from the page.</p>` : ''}
    <label for="s-tf">Default sheikh for Somali tafsir</label>${sel('s-tf', S.sheikh, Object.entries(TAFSIR))}
    <label for="s-sp">Speed</label>${sel('s-sp', S.rate, [.75, 1, 1.25, 1.5].map(x => [x, x + '×']))}${EMBED || NATIVE ? '' : '<button class="wide" id="s-off">Save the whole Mushaf for offline reading (37 MB)</button>'}`)}
  </div>`;
  $$('.grp', v).forEach(g => g.ontoggle = () => g.open ? open.add(g.dataset.g) : open.delete(g.dataset.g));
  if (arg) $(`[data-g="${arg}"]`, v)?.scrollIntoView({ block: 'start' });
  const again = () => { save(); drawPrayer(); render(); };
  $$('[data-th]', v).forEach(b => b.onclick = () => { S.theme = b.dataset.th; applyTheme(); again(); });
  $$('[data-lg]', v).forEach(b => b.onclick = () => setLang(b.dataset.lg));
  $('#s-perm')?.addEventListener('click', () => setup(() => render()));
  $('#s-place').onclick = placeDialog; $('#s-gps')?.addEventListener('click', () => locate());
  $('#s-on').onclick = async () => { await toggleAzan(); render(); };
  $('#s-test').onclick = () => preview('azan'); $('#s-iq').onclick = () => preview('iqama');
  $('#s-ics')?.addEventListener('click', exportIcs); $('#s-off')?.addEventListener('click', saveMushaf);
  $('#s-bell').onclick = () => bell(true);
  $('#s-ta').onclick = () => add(() => render());
  $('#s-tz').onclick = () => { delete t.days[today()]; t.n = t.step = 0; again(); toast('Today’s count cleared'); };
  $$('[data-dc]', v).forEach(b => b.onclick = () => { t.custom.splice(+b.dataset.dc, 1); if (/^c\d/.test(t.set)) t.set = 'after'; t.n = t.step = 0; again(); });
  $$('[data-del]', v).forEach(b => b.onclick = async () => { await delAudio(b.dataset.del); if (b.dataset.del === 'azan' && S.voice === 'own') S.voice = 'adhan-wardi'; again(); });
  v.onchange = async e => {
    const x = e.target, id = x.id, max = +x.max || 180, n = Math.min(max, Math.max(0, parseInt(x.value) || 0));
    if (x.dataset.rec) { const f = x.files[0]; if (!f) return; try { await putAudio(x.dataset.rec, f); if (x.dataset.rec === 'azan') S.voice = 'own'; toast('Recording saved on this device'); } catch { toast('That file couldn’t be saved'); } return again(); }
    if (id === 's-auto') { S.auto = x.checked; save(); if (S.auto) locate(); return; }
    if (id === 's-q') { setQari(x.value); return render(); } if (id === 's-tf') { setSheikh(x.value); return render(); }
    if (id === 's-r') { setRiwaya(x.value); return render(); } if (id === 's-sp') { setRate(+x.value); return render(); }
    if (id.startsWith('r-')) { const k = id.slice(2); S.rem[k] = x.type === 'checkbox' ? +x.checked : x.classList.contains('hm') ? toHm(x.value) || (toast('Type the time as 24 hours, for example 21:30.'), S.rem[k]) : (x.value = n); save(); drawPrayer(); if (x.type !== 'number') render(); return; }
    if (id === 's-m') S.method = x.value; else if (id === 's-a') S.asr = x.value; else if (id === 's-h') S.hijri = +x.value; else if (id === 's-v') S.voice = x.value;
    else if (id.startsWith('s-i-')) S.iqama[id.slice(4)] = x.value = n; else if (id.startsWith('s-b-')) S.bell[id.slice(4)] = +x.checked;
    else if (id === 's-m-on') S.azkarOn.m = +x.checked; else if (id === 's-e-on') S.azkarOn.e = +x.checked; else if (id === 's-m-t') S.azkarAfter.m = x.value = n; else if (id === 's-e-t') S.azkarAfter.e = x.value = n;
    else if (id === 's-en') S.english = x.checked; else if (id === 's-buzz') S.buzz = x.checked; else if (id === 's-w') S.white = +x.checked; else if (id === 's-ms') t.ms = +x.checked; else if (id === 's-mv') t.mv = +x.checked; else if (id === 's-loud') t.loud = +x.checked; else if (id === 's-s-on') S.azkarOn.s = +x.checked; else if (id === 's-s-t') S.azkarAfter.s = x.value = n;
    else if (id === 's-tg') { t.goal = x.value = n; t.n = 0; } else if (id === 's-ts') { t.set = x.value; t.n = t.step = 0; }
    save(); drawPrayer(); if (x.type !== 'number') render();
  };
}
