import { $, $$, S, icon, toast, EMBED, NATIVE } from './core.js';
import * as prayer from './prayer.js';
import * as quran from './quran.js';
import * as tasbih from './tasbih.js';
import * as azkar from './azkar.js';
import * as qibla from './qibla.js';
const V = { prayer, quran, tasbih, azkar, qibla }, L = { prayer: 'Prayer', quran: 'Quran', tasbih: 'Tasbih', azkar: 'Azkar', qibla: 'Qibla' };
$('#tabs').innerHTML = Object.keys(V).map(k => `<a href="#${k}" data-k="${k}">${icon(k)}<span>${L[k]}</span></a>`).join('');
function show() {
  const k = V[location.hash.slice(1)] ? location.hash.slice(1) : 'prayer';
  for (const n in V) $('#v-' + n).hidden = n !== k;
  $$('#tabs a').forEach(a => a.dataset.k === k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.body.dataset.view = k; V[k].render(); scrollTo(0, 0);
}
addEventListener('hashchange', show);
$('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg' || e.target.closest('[data-close]')) $('#dlg').close(); });
$('#dlg').addEventListener('close', () => { $('#dlg').onchange = null; });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#alarm').hidden) $('#al-stop').click(); });
prayer.onPlace(() => { if (location.hash === '#qibla') qibla.render(); });
prayer.hooks(k => { azkar.show(k); toast(k === 'm' ? 'Time for the morning azkar' : 'Time for the evening azkar'); if (location.hash === '#azkar') azkar.render(); }, () => quran.pause());
show(); prayer.startNative(); prayer.tick(); setInterval(prayer.tick, 1000);
if (S.on && !EMBED) addEventListener('pointerdown', () => prayer.rearm(), { once: true });
if (!EMBED && !NATIVE && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
