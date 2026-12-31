import { $, $$, S, icon, toast, EMBED, NATIVE, DROID, applyTheme } from './core.js';
import * as home from './home.js';
import * as prayer from './prayer.js';
import * as quran from './quran.js';
import * as tasbih from './tasbih.js';
import * as azkar from './azkar.js';
import * as qibla from './qibla.js';
import * as settings from './settings.js';
import * as score from './score.js';
import { initLang } from './i18n.js';
import { setup } from './setup.js';
import * as kids from './kids.js';
import { khatmah, index, notes, calendar, stats, learn, about, share } from './more.js';
const V = { home, prayer, quran, tasbih, azkar, qibla, settings, khatmah, index, notes, calendar, score, stats, learn, about, kids };
const L = { home: 'Home', prayer: 'Prayer', quran: 'Quran', tasbih: 'Tasbih', azkar: 'Azkar', qibla: 'Qibla', settings: 'Settings', khatmah: 'Khatmah', index: 'Index and bookmarks', notes: 'My notes', calendar: 'Islamic calendar', score: 'The Mu’min Scorecard', stats: 'Statistics', learn: 'How to use Wardi', about: 'About', kids: 'Arabic for children' };
const TABS = ['home', 'quran', 'prayer', 'tasbih', 'settings'], UNDER = { qibla: 'prayer', index: 'quran', khatmah: 'quran', notes: 'quran', calendar: 'home', score: 'home', azkar: 'home', kids: 'home' };
applyTheme();
$('main').innerHTML = Object.keys(V).map(k => `<section id="v-${k}" class="view" hidden></section>`).join('');
$('#tabs').innerHTML = TABS.map(k => `<a href="#${k}" data-k="${k}">${icon(k)}<span>${L[k]}</span></a>`).join('');
$('#tb').innerHTML = `<button class="icon" data-menu aria-label="Menu">${icon('menu')}</button><h1></h1>`;
const M = [['home', 'home', 'Home'], ['quran', 'recent', 'Recent page'], ['index', 'mark', 'Index and bookmarks'], ['notes', 'note', 'My notes'], ['score', 'score', 'The Mu’min Scorecard'], ['azkar', 'azkar', 'Azkar'], ['kids', 'kids', 'Arabic for children'], ['calendar', 'cal', 'Islamic calendar'], ['stats', 'stats', 'Statistics'], 0, ['learn', 'learn', 'Learn how to use'], ['settings', 'settings', 'Settings'], ['about', 'about', 'About']];
$('#menu').innerHTML = `<div class="mhead"><div class="art" role="img" aria-label="Wardi"></div></div><nav>${M.map(m => m ? `<a href="#${m[0]}" data-k="${m[0]}">${icon(m[1])}${m[2]}</a>` : '<hr>').join('')}<button id="m-share">${icon('share')}Share app</button></nav>`;
await initLang();
let cur = '';
function show() {
  const [h, ...arg] = location.hash.slice(1).split('/'), k = V[h] ? h : 'home', tab = UNDER[k] || k;
  for (const n in V) $('#v-' + n).hidden = n !== k;
  $$('#tabs a').forEach(a => a.dataset.k === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $$('#menu a').forEach(a => a.dataset.k === k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#tb').hidden = k === 'home' || k === 'quran'; $('#tb h1').textContent = k === 'azkar' ? 'Azkar' : L[k];
  if (k !== 'qibla') qibla.stop(); if (k !== 'kids') kids.leave();
  document.body.dataset.view = cur = k; scrollTo(0, 0); V[k].render(...arg);
}
addEventListener('hashchange', show);
document.addEventListener('click', e => { if (e.target.closest('[data-menu]')) $('#menu').showModal(); });
$('#menu').addEventListener('click', e => { if (e.target.id === 'menu' || e.target.closest('a,button')) $('#menu').close(); });
$('#m-share').onclick = share;
$('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg' || e.target.closest('[data-close]')) $('#dlg').close(); });
$('#dlg').addEventListener('close', () => { $('#dlg').onchange = null; });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#alarm').hidden) $('#al-stop').click(); });
if (DROID) NATIVE.App.addListener('backButton', ({ canGoBack }) => { // the phone's Back closes what is on top first
  const d = $$('dialog[open]').at(-1); if (!$('#alarm').hidden) return $('#al-stop').click(); if (d) return d.close();
  if (cur === 'home') return NATIVE.App.minimizeApp(); canGoBack ? history.back() : location.hash = 'home';
});
prayer.onPlace(() => { if (['home', 'qibla', 'settings'].includes(cur)) V[cur].render(); });
prayer.hooks((k, late) => { azkar.show(k); if (!late) toast({ m: 'Time for the morning azkar', e: 'Time for the evening azkar', s: 'Time for the azkar before sleep' }[k]); if (cur === 'azkar') azkar.render(); }, () => { quran.pause(); kids.hush(); });
prayer.render(); prayer.zonePlace(); show(); prayer.startNative(); prayer.tick();
setInterval(() => { prayer.tick(); if (cur === 'home') home.live(); }, 1000);
// The opening picture stays five seconds; a tap skips it. Location is asked for once it has gone.
const sp = $('#splash'); let gone = false;
if (sessionStorage.nosplash) { delete sessionStorage.nosplash; setTimeout(() => end()); }
const end = () => { if (gone) return; gone = true; sp.remove(); S.setup || EMBED ? prayer.autoPlace() : setup(() => { V[cur].render(); prayer.autoPlace(); }); };
document.addEventListener('visibilitychange', () => { if (!document.hidden && gone && !NATIVE) prayer.autoPlace(); });
sp.addEventListener('animationend', end); sp.addEventListener('click', end); setTimeout(end, 7000);
if (S.on && !EMBED) addEventListener('click', () => prayer.rearm(), { once: true, capture: true });
if (!EMBED && !NATIVE && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
