import { $, $$, S, save, esc, load, buzz, overlay, toast, today, minutesIn } from './core.js';
import { timesFor, AZ } from './prayer.js';
const AR = { m: 'أذكار الصباح', e: 'أذكار المساء', s: 'أذكار النوم', ds: 'الذكر اليومي المختصر', dl: 'الذكر اليومي المطول' }, TAB = { m: 'Morning', e: 'Evening', s: 'Before sleep', ds: 'Daily short', dl: 'Daily long' };
import { bell } from './tasbih.js';
import { source } from './i18n.js';
import { note, dhikr, letters } from './reward.js';
let tab = null, Z;
export const current = () => { const t = timesFor(today()), n = new Date(); return n >= t.dhuhr || n < t.fajr ? 'e' : 'm'; };
const bedtime = () => { const t = timesFor(today()), n = Date.now(); return n > +t.isha + 36e5 || n < t.fajr; };
export const show = k => { tab = k; };
const prog = () => { const d = today(); if (S.azkar.d !== d) S.azkar = { d, m: {}, e: {}, s: {} }; return S.azkar[tab] ??= {}; };
export async function render(k) {
  if (AZ[k]) tab = k;
  const v = $('#v-azkar');
  tab ||= bedtime() ? 's' : current();
  try { Z ??= await load('azkar'); } catch { v.innerHTML = '<div class="wrap"><p>The azkar didn’t load. Check your connection and open this tab again.</p></div>'; return; }
  note('iz'); save();
  const L = Z[tab], p = prog(), left = z => Math.max(0, z[2] - (p[z[0]] || 0)), done = L.filter(z => !left(z)).length;
  v.innerHTML = `<div class="band ${tab}"><div class="wrap"><h1>${AZ[tab]}${S.lang === 'ar' ? '' : `<span lang="ar">${AR[tab]}</span>`}</h1>
    <div class="seg">${Object.keys(AZ).map(k => `<button data-t="${k}" aria-pressed="${tab === k}">${TAB[k]}</button>`).join('')}</div>
    <div class="bar"><i style="width:${done / L.length * 100}%"></i></div><p id="z-done">${done} of ${L.length} complete</p></div></div>
  <div class="wrap">
  <ol class="azk${S.english ? '' : ' noen'}">${L.map(z => `<li data-z="${z[0]}" class="${left(z) ? '' : 'done'}"><p class="ar${z[5] ? ' uth' : ''}" lang="ar" dir="rtl">${esc(z[1]).replaceAll('\n', '<br>')}</p><p class="en${tab === 's' && /^s(1|14)$/.test(z[0]) ? ' how' : ''}">${esc(z[3])}</p>${z[6] ? `<div class="row">${z[6].map(([n, p]) => `<a class="btn" href="#quran" data-pg="${p}">Read ${n}</a>`).join('')}</div>` : ''}
    <div class="zf">${z[4] ? `<details><summary>Source</summary><p>${esc(source(z[0], z[4]))}</p></details>` : '<span></span>'}<span class="hp"><button class="cnt${tab[0] === 'd' ? ' big' : ''}" style="--p:${100 - left(z) / z[2] * 100}%" aria-label="Count one, ${left(z)} left"><b class="num">${left(z) || '✓'}</b><span>${left(z) ? (z[2] > 1 ? `of ${z[2]}` : 'time') : 'done'}</span></button></span></div></li>`).join('')}</ol>
  <div class="row"><button id="z-reset">Start again</button></div><p class="fine">${tab[0] === 'd' ? 'Each one ends with a bell and a vibration. Progress clears each day.' : 'Text and references from Hisn al-Muslim. Progress clears each day.'}</p></div>`;
  $$('[data-t]', v).forEach(b => b.onclick = () => { tab = b.dataset.t; render(); });
  $('#z-reset').onclick = () => { prog(); S.azkar[tab] = {}; save(); render(); scrollTo(0, 0); };
  const felt = (b, n) => overlay(b, n > 0 && (S.buzz || (n === 1 && S.tasbih.mv)));
  $$('.azk li').forEach((li, i) => felt($('.cnt', li), left(L[i])));
  $('.azk').onclick = e => {
    const go = e.target.closest('[data-pg]'); if (go) { S.page = +go.dataset.pg; save(); return; }
    const b = e.target.closest('.cnt'); if (!b) return; const li = b.closest('li'), z = L.find(x => x[0] === li.dataset.z), p = prog();
    if (!left2(z, p)) return; p[z[0]] = (p[z[0]] || 0) + 1; if (z[5]) { note('q', letters(z[1])); note('qa'); } else if (!z[6]) dhikr(z[1]); save(); const l = left2(z, p); if (tab[0] === 'd') { S.tasbih.days[today()] = (S.tasbih.days[today()] || 0) + 1; save(); if (!l && S.tasbih.ms) bell(true); } buzz(l ? 18 : [120, 60, 120], !l && S.tasbih.mv); felt(b, l);
    b.style.setProperty('--p', 100 - l / z[2] * 100 + '%');
    b.innerHTML = `<b class="num">${l || '✓'}</b><span>${l ? `of ${z[2]}` : 'done'}</span>`; b.setAttribute('aria-label', l ? `Count one, ${l} left` : 'Done');
    if (!l) { li.classList.add('done'); const n = L.filter(x => !left2(x, p)).length; $('.bar i').style.width = n / L.length * 100 + '%'; $('#z-done').textContent = `${n} of ${L.length} complete`;
      if (n === L.length) { const d = today(); (S.azdone[d] ??= {})[tab] = 1; for (const k of Object.keys(S.azdone).sort().slice(0, -400)) delete S.azdone[k]; save(); } if (n === L.length) toast('All complete. May Allah accept it.'); else li.nextElementSibling?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'center' }); }
  };
}
const left2 = (z, p) => Math.max(0, z[2] - (p[z[0]] || 0));
