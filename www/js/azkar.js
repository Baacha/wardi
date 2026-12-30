import { $, $$, S, save, esc, load, buzz, toast, today, minutesIn } from './core.js';
import { timesFor } from './prayer.js';
let tab = null, Z;
export const show = k => { tab = k; };
const prog = () => { const d = today(); if (S.azkar.d !== d) S.azkar = { d, m: {}, e: {} }; return S.azkar[tab]; };
export async function render() {
  const v = $('#v-azkar');
  if (!tab) { const t = timesFor(today()), n = new Date(); tab = n >= t.dhuhr || n < t.fajr ? 'e' : 'm'; }
  try { Z ??= await load('azkar'); } catch { v.innerHTML = '<div class="wrap"><p>The azkar didn’t load. Check your connection and open this tab again.</p></div>'; return; }
  const L = Z[tab], p = prog(), left = z => Math.max(0, z[2] - (p[z[0]] || 0)), done = L.filter(z => !left(z)).length;
  v.innerHTML = `<div class="band ${tab}"><div class="wrap"><h1>${tab === 'm' ? 'Morning azkar' : 'Evening azkar'}<span lang="ar">${tab === 'm' ? 'أذكار الصباح' : 'أذكار المساء'}</span></h1>
    <div class="seg"><button data-t="m" aria-pressed="${tab === 'm'}">Morning</button><button data-t="e" aria-pressed="${tab === 'e'}">Evening</button></div>
    <div class="bar"><i style="width:${done / L.length * 100}%"></i></div><p id="z-done">${done} of ${L.length} complete</p></div></div>
  <div class="wrap"><label class="line">Show English meaning<input type="checkbox" id="z-en"${S.english ? ' checked' : ''}></label>
  <ol class="azk${S.english ? '' : ' noen'}">${L.map(z => `<li data-z="${z[0]}" class="${left(z) ? '' : 'done'}"><p class="ar${z[5] ? ' uth' : ''}" lang="ar" dir="rtl">${esc(z[1]).replace('\n', '<br>')}</p><p class="en">${esc(z[3])}</p>
    <div class="zf"><details><summary>Source</summary><p>${esc(z[4])}</p></details><button class="cnt" aria-label="Count one, ${left(z)} left"><b class="num">${left(z) || '✓'}</b><span>${left(z) ? (z[2] > 1 ? `of ${z[2]}` : 'time') : 'done'}</span></button></div></li>`).join('')}</ol>
  <div class="row"><button id="z-reset">Start again</button></div><p class="fine">Text and references from Hisn al-Muslim. Progress clears each day.</p></div>`;
  $$('[data-t]', v).forEach(b => b.onclick = () => { tab = b.dataset.t; render(); });
  $('#z-en').onchange = e => { S.english = e.target.checked; save(); $('.azk').classList.toggle('noen', !S.english); };
  $('#z-reset').onclick = () => { prog(); S.azkar[tab] = {}; save(); render(); scrollTo(0, 0); };
  $('.azk').onclick = e => {
    const b = e.target.closest('.cnt'); if (!b) return; const li = b.closest('li'), z = L.find(x => x[0] === li.dataset.z), p = prog();
    if (!left2(z, p)) return; p[z[0]] = (p[z[0]] || 0) + 1; save(); const l = left2(z, p); buzz(l ? 18 : [80, 40, 80]);
    b.innerHTML = `<b class="num">${l || '✓'}</b><span>${l ? `of ${z[2]}` : 'done'}</span>`; b.setAttribute('aria-label', l ? `Count one, ${l} left` : 'Done');
    if (!l) { li.classList.add('done'); const n = L.filter(x => !left2(x, p)).length; $('.bar i').style.width = n / L.length * 100 + '%'; $('#z-done').textContent = `${n} of ${L.length} complete`;
      if (n === L.length) toast('All complete. May Allah accept it.'); else li.nextElementSibling?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'center' }); }
  };
}
const left2 = (z, p) => Math.max(0, z[2] - (p[z[0]] || 0));
