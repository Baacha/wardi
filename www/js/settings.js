// Every adjustment in one place. Groups open in place and show their current value when closed.
import { $, $$, S, save, esc, icon, toast, EMBED, NATIVE, putAudio, getAudio, delAudio, applyTheme, today } from './core.js';
import { PRAYERS, METHODS, methodName, toggleAzan, preview, exportIcs, placeDialog, locate, render as drawPrayer } from './prayer.js';
import { RIWAYAT, setRate, setRiwaya, saveMushaf } from './quran.js';
import { SETS, add } from './tasbih.js';
const open = new Set();
const sel = (id, v, o) => `<select id="${id}">${o.map(([a, b]) => `<option value="${a}"${String(a) === String(v) ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
const num = (id, v, l, max = 180, u = 'min') => `<label class="line" for="${id}">${l}<span><input id="${id}" type="number" inputmode="numeric" min="0" max="${max}" value="${v}"> ${u}</span></label>`;
const chk = (id, on, l, sub) => `<label class="line"><span>${l}${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" id="${id}"${on ? ' checked' : ''}></label>`;
const grp = (k, ic, t, now, html) => `<details class="grp" data-g="${k}"${open.has(k) ? ' open' : ''}><summary>${icon(ic)}<span>${t}<small>${now}</small></span>${icon('right')}</summary><div class="gb">${html}</div></details>`;
const THEMES = { light: 'Light', dark: 'Dark', auto: 'Match phone' }, VOICE = { 'adhan-makkah': 'Makkah', 'adhan-madinah': 'Madinah', own: 'My recording' };
const HIJ = [[-2, '2 days earlier'], [-1, '1 day earlier'], [0, 'Umm al-Qura calendar'], [1, '1 day later'], [2, '2 days later']];
export async function render(arg) {
  if (arg) { open.clear(); open.add(arg); }
  const own = { azan: !!await getAudio('azan'), 'azan-fajr': !!await getAudio('azan-fajr'), iqama: !!await getAudio('iqama') };
  const v = $('#v-settings'), t = S.tasbih, off = PRAYERS.filter(([k]) => !S.bell[k]).length;
  const rec = (k, l, none) => `<div class="line"><span>${l}<small>${own[k] ? 'Your recording' : none}</small></span><span class="row"><label class="btn">Choose file<input type="file" accept="audio/*" data-rec="${k}"></label>${own[k] ? `<button data-del="${k}">Remove</button>` : ''}</span></div>`;
  v.innerHTML = `<div class="wrap pg">
  ${grp('look', 'sun', 'Appearance', THEMES[S.theme], `<div class="seg3" role="group" aria-label="Light or dark">${Object.entries(THEMES).map(([k, l]) => `<button data-th="${k}" aria-pressed="${S.theme === k}">${l}</button>`).join('')}</div>`)}
  ${grp('place', 'pin', 'Location', `${esc(S.place.name)}, ${S.auto && S.place.src === 'gps' ? 'found automatically' : S.place.src === 'zone' ? 'from your time zone' : S.place.src === 'city' ? 'chosen by you' : S.auto ? 'automatic' : 'chosen by you'}`, `${EMBED ? '' : chk('s-auto', S.auto, 'Find my location automatically', 'Checked each time Wardi opens. It stays on this device.')}<div class="row"><button id="s-place">Choose a city</button>${EMBED ? '' : `<button id="s-gps">${icon('pin')}Update now</button>`}</div>`)}
  ${grp('azan', 'bell', 'Azan', S.on ? `On, ${VOICE[S.voice]}${off ? `, ${off} silenced` : ''}` : 'Off', `
    <p class="fine">${NATIVE ? 'The alert plays about 28 seconds, the most iPhone allows. Tap it for the full azan. Open Wardi at least once a week to keep it going. If it is silent, check the ring switch, and allow Wardi in iPhone Settings, Focus, Sleep.' : 'The azan sounds while Wardi is open on your screen. A web app can’t ring once it is closed, so add the times to your calendar for alerts then.'}</p>
    <div class="row"><button class="${S.on ? '' : 'primary'}" id="s-on">${S.on ? 'Turn azan off' : 'Turn azan on'}</button>${NATIVE ? '' : '<button id="s-ics">Add 30 days to my calendar</button>'}</div>
    <label for="s-v">Azan sound</label>${sel('s-v', S.voice, Object.entries(VOICE).filter(([k]) => k !== 'own' || own.azan))}<div class="row"><button id="s-test">${icon('play')}Hear it</button></div>
    <h3>Prayers with azan</h3>${PRAYERS.map(([k, en]) => chk('s-b-' + k, S.bell[k], en)).join('')}
    <h3>Your own recordings</h3>${rec('azan', 'Azan', 'None added')}${rec('azan-fajr', 'Fajr azan', 'Built-in Fajr azan')}`)}
  ${grp('iqama', 'recent', 'Iqama', PRAYERS.map(([k]) => S.iqama[k]).join(', ') + ' min after azan', `${PRAYERS.map(([k, en]) => num('s-i-' + k, S.iqama[k], en)).join('')}<p class="fine">Set 0 for no iqama.</p>${rec('iqama', 'Iqama sound', 'A soft chime, with the words on screen')}<div class="row"><button id="s-iq">${icon('play')}Preview iqama</button></div>`)}
  ${grp('prayer', 'prayer', 'Prayer times', `${METHODS[methodName()]}, ${S.asr === 'Hanafi' ? 'Hanafi' : 'standard'} Asr`, `<label for="s-m">Calculation method</label>${sel('s-m', S.method, [['auto', `Automatic for ${S.place.country || 'your area'}`], ...Object.entries(METHODS)])}
    <label for="s-a">Asr</label>${sel('s-a', S.asr, [['Shafi', 'Standard (Shafi‘i, Maliki, Hanbali)'], ['Hanafi', 'Hanafi']])}<label for="s-h">Hijri date</label>${sel('s-h', S.hijri, HIJ)}`)}
  ${grp('azkar', 'azkar', 'Azkar', [S.azkarOn.m && 'morning', S.azkarOn.e && 'evening'].filter(Boolean).join(' and ').replace(/^./, c => c.toUpperCase()) + (S.azkarOn.m || S.azkarOn.e ? ' reminders' : 'Reminders off'), `${chk('s-m-on', S.azkarOn.m, 'Morning reminder')}${num('s-m-t', S.azkarAfter.m, 'After Fajr')}${chk('s-e-on', S.azkarOn.e, 'Evening reminder')}${num('s-e-t', S.azkarAfter.e, 'After Asr')}${chk('s-en', S.english, 'Show English meaning')}`)}
  ${grp('tasbih', 'tasbih', 'Tasbih', `Count to ${t.goal || 'any number'}${S.buzz && (NATIVE || navigator.vibrate) ? ', vibrates' : ''}`, `<label for="s-ts">Dhikr to count</label>${sel('s-ts', t.set, [...Object.entries(SETS).map(([k, x]) => [k, x[0]]), ...t.custom.map((c, i) => ['c' + i, c[1] || c[0]])])}
    ${num('s-tg', t.goal, 'Count to<small>For a single dhikr. 0 for no limit.</small>', 100000, '')}${NATIVE || navigator.vibrate ? chk('s-buzz', S.buzz, 'Vibrate on each count') : ''}
    <h3>Your own dhikr</h3>${t.custom.map((c, i) => `<div class="line"><span class="ar" dir="auto">${esc(c[0])}</span><button data-dc="${i}">Delete</button></div>`).join('') || '<p class="fine">None added yet.</p>'}
    <div class="row"><button id="s-ta">Add your own</button><button id="s-tz">Clear today’s count (${t.days[today()] || 0})</button></div>`)}
  ${grp('quran', 'quran', 'Quran', `${RIWAYAT[S.riwaya][0]}, ${S.rate}× speed`, `<label for="s-r">Riwayah of Sheikh Abdur-Rasheed Sufi</label>${sel('s-r', S.riwaya, Object.entries(RIWAYAT).map(([k, x]) => [k, x[0]]))}<p class="fine">The Mushaf pages are in Hafs. In another riwayah some words will sound different from the page.</p>
    <label for="s-sp">Speed</label>${sel('s-sp', S.rate, [.75, 1, 1.25, 1.5].map(x => [x, x + '×']))}${EMBED || NATIVE ? '' : '<button class="wide" id="s-off">Save the whole Mushaf for offline reading (37 MB)</button>'}`)}
  </div>`;
  $$('.grp', v).forEach(g => g.ontoggle = () => g.open ? open.add(g.dataset.g) : open.delete(g.dataset.g));
  if (arg) $(`[data-g="${arg}"]`, v)?.scrollIntoView({ block: 'start' });
  const again = () => { save(); drawPrayer(); render(); };
  $$('[data-th]', v).forEach(b => b.onclick = () => { S.theme = b.dataset.th; applyTheme(); again(); });
  $('#s-place').onclick = placeDialog; $('#s-gps')?.addEventListener('click', locate);
  $('#s-on').onclick = async () => { await toggleAzan(); render(); };
  $('#s-test').onclick = () => preview('azan'); $('#s-iq').onclick = () => preview('iqama');
  $('#s-ics')?.addEventListener('click', exportIcs); $('#s-off')?.addEventListener('click', saveMushaf);
  $('#s-ta').onclick = () => add(() => render());
  $('#s-tz').onclick = () => { delete t.days[today()]; t.n = t.step = 0; again(); toast('Today’s count cleared'); };
  $$('[data-dc]', v).forEach(b => b.onclick = () => { t.custom.splice(+b.dataset.dc, 1); if (/^c\d/.test(t.set)) t.set = 'after'; t.n = t.step = 0; again(); });
  $$('[data-del]', v).forEach(b => b.onclick = async () => { await delAudio(b.dataset.del); if (b.dataset.del === 'azan' && S.voice === 'own') S.voice = 'adhan-makkah'; again(); });
  v.onchange = async e => {
    const x = e.target, id = x.id, max = +x.max || 180, n = Math.min(max, Math.max(0, parseInt(x.value) || 0));
    if (x.dataset.rec) { const f = x.files[0]; if (!f) return; try { await putAudio(x.dataset.rec, f); if (x.dataset.rec === 'azan') S.voice = 'own'; toast('Recording saved on this device'); } catch { toast('That file couldn’t be saved'); } return again(); }
    if (id === 's-auto') { S.auto = x.checked; save(); if (S.auto) locate(); return; }
    if (id === 's-r') { setRiwaya(x.value); return render(); } if (id === 's-sp') { setRate(+x.value); return render(); }
    if (id === 's-m') S.method = x.value; else if (id === 's-a') S.asr = x.value; else if (id === 's-h') S.hijri = +x.value; else if (id === 's-v') S.voice = x.value;
    else if (id.startsWith('s-i-')) S.iqama[id.slice(4)] = x.value = n; else if (id.startsWith('s-b-')) S.bell[id.slice(4)] = +x.checked;
    else if (id === 's-m-on') S.azkarOn.m = +x.checked; else if (id === 's-e-on') S.azkarOn.e = +x.checked; else if (id === 's-m-t') S.azkarAfter.m = x.value = n; else if (id === 's-e-t') S.azkarAfter.e = x.value = n;
    else if (id === 's-en') S.english = x.checked; else if (id === 's-buzz') S.buzz = x.checked;
    else if (id === 's-tg') { t.goal = x.value = n; t.n = 0; } else if (id === 's-ts') { t.set = x.value; t.n = t.step = 0; }
    save(); drawPrayer(); if (x.type !== 'number') render();
  };
}
