// Shared helpers: saved state, DOM, dates in the chosen place's time zone.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Inside a Claude artifact, remote audio, location and service workers are blocked.
export const EMBED = !!window.claude || /claude/.test(location.hostname);

// Set by native.js inside the iPhone and Android apps: notifications, location and haptics.
export const NATIVE = window.WardiNative || null, DROID = NATIVE?.os === 'android';

const KEY = 'wird.v1';
const defaults = {
  place: { name: 'Makkah', country: 'Saudi Arabia', iso: 'SA', lat: 21.427, lng: 39.826, tz: 'Asia/Riyadh', src: 'sample' },
  auto: true, located: 0, theme: 'auto', lang: 'en',
  method: 'auto', asr: 'Shafi', hijri: 0,
  on: true, voice: 'adhan-makkah',
  bell: { fajr: 1, dhuhr: 1, asr: 1, maghrib: 1, isha: 1 },
  iqama: { fajr: 20, dhuhr: 15, asr: 15, maghrib: 5, isha: 15 },
  azkarOn: { m: 1, e: 1, s: 0 }, azkarAfter: { m: 20, e: 20, s: 90 }, white: 1,
  rem: { duha: 1, duhaA: '09:45', duhaB: '11:20', witr: 1, witrT: 60, iftar: 1, iftarT: 10, suhur: 1, suhurT: 45, score: 1, scoreT: '22:00' }, score: {},
  fired: {},
  page: 1, marks: [], notes: [], khatmah: null, khatmahs: 0, read: { d: '', p: [] }, days: {}, azdone: {}, riwaya: 'hafs', track: 1, pos: 0, rate: 1, qari: 'sufi', sheikh: 'dirir', kind: 'quran', tv: '1:1', tpos: 0,
  tasbih: { set: 'after', step: 0, n: 0, custom: [], days: {}, goal: 100, mv: 1, ms: 1, loud: 0 }, buzz: true,
  azkar: {}, english: true
};
const merge = (d, s) => {
  if (!s || typeof s !== 'object') return d;
  const o = { ...d };
  for (const k in s) o[k] = d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]) ? merge(d[k], s[k]) : s[k];
  return o;
};
let saved = null;
try { saved = JSON.parse(localStorage.getItem(KEY)); } catch {}
export const S = merge(defaults, saved);
if (saved?.place && !saved.place.src) S.place.src = saved.place.sample ? 'sample' : 'city';
if (saved?.mark && !saved.marks) S.marks = [{ page: saved.mark.page, at: Date.now() }];
delete S.mark;
// Once, for people who had Wardi before the azan came on by itself.
if (!S.v) { S.v = 2; if (saved) S.on = true; if ('switch' in HTMLInputElement.prototype && !navigator.vibrate && !NATIVE) S.buzz = false; }
if (S.v < 3) { S.v = 3; S.lang = 'en'; } // once: everyone starts from English again
export const applyTheme = () => { const r = document.documentElement; S.theme === 'auto' ? r.removeAttribute('data-theme') : r.dataset.theme = S.theme; NATIVE?.Bars?.setStyle({ bar: 'NavigationBar', style: { dark: 'DARK', light: 'LIGHT' }[S.theme] || 'DEFAULT' }).catch(() => {}); };
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

const cache = {};
export const load = n => cache[n] ??= fetch(`data/${n}.json`).then(r => { if (!r.ok) throw Error(n); return r.json(); }).catch(e => { delete cache[n]; throw e; });

let tt;
export function toast(m) {
  const t = $('#toast'); t.textContent = m; t.className = 'show';
  clearTimeout(tt); tt = setTimeout(() => t.className = '', 3200);
}
// iPhone browsers have no vibration, but flipping a switch control gives a light tap. Since iOS 26.5 only a
// finger can do that, not code, so an unseen switch lies over a button when its next press should be felt.
export const SWITCH = 'switch' in HTMLInputElement.prototype && !navigator.vibrate && !NATIVE;
export function overlay(btn, on) {
  let i = btn.parentElement.querySelector(':scope > .hap');
  if (!SWITCH || !on) return i?.remove();
  if (i) return;
  i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.className = 'hap'; i.tabIndex = -1; i.setAttribute('aria-hidden', 'true');
  i.addEventListener('change', () => btn.click()); btn.after(i);
}
export const CAN_BUZZ = !!NATIVE || !!navigator.vibrate || SWITCH;
function tapHaptic(p) {
  if (!SWITCH) return;
  const one = () => { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); l.append(i); l.style.display = 'none'; document.head.append(l); l.click(); l.remove(); };
  if (Array.isArray(p)) { setTimeout(one, 130); setTimeout(one, 260); }
}
export const buzz = (p, always) => {
  if (!S.buzz && !always) return;
  if (!NATIVE) return navigator.vibrate ? navigator.vibrate(p) : tapHaptic(p);
  (Array.isArray(p) ? NATIVE.Haptics.notification({ type: 'SUCCESS' }) : NATIVE.Haptics.impact({ style: 'LIGHT' })).catch(() => {});
};

export function openDialog(title, html) {
  const d = $('#dlg');
  d.innerHTML = `<header><h2>${esc(title)}</h2><button class="icon" data-close aria-label="Close">${icon('x')}</button></header><div class="dbody">${html}</div>`;
  if (!d.open) d.showModal();
  $('.dbody', d).scrollTop = 0;
  return d;
}
export const closeDialog = () => $('#dlg').close();

// A moment of silence. Browsers only let sound start later if the player was first started by a tap.
export const SILENCE = 'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACA' + 'gICA'.repeat(266) + 'gA==';

const P = {
  home: '<path d="M3 11.500 12 4l9 7.500M5.500 10v10h13V10M10 20v-6h4v6"/>', menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  settings: '<circle cx="12" cy="12" r="3.200"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100"/>',
  kids: '<path d="M4 5h9M4 5v15h15v-8"/><path d="m9.500 15 .8-3.300L18.500 3.500l2.500 2.500-8.200 8.200z"/>', recent: '<path d="M12 7v5l3.500 2"/><path d="M3.500 12a8.500 8.500 0 1 0 2.600-6.100L3.500 8.500M3.500 4v4.500H8"/>', note: '<path d="M14 3H5v18h14v-9M9 9h4M9 13h3M20.500 4.500l-7 7-.5 3 3-.5 7-7z"/>',
  stats: '<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>', learn: '<circle cx="12" cy="12" r="9.500"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.300-1 .9-1 1.700M12 17v.2"/>',
  about: '<circle cx="12" cy="12" r="9.500"/><path d="M12 11v6M12 7.200v.2"/>', share: '<path d="M12 15V3M8 6.500 12 3l4 3.500M6 11H4.500v10h15V11H18"/>', check: '<path d="m5 12.500 4.500 4.500L19 7"/>', bin: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>', score: '<path d="M9 4H5v17h14V4h-4M9 2.500h6v4H9zM8.500 13.500l2.500 2.500 4.500-5"/>', lang: '<circle cx="12" cy="12" r="9.500"/><path d="M2.500 12h19M12 2.500c3 3 3.800 6 3.800 9.500S15 18.500 12 21.500C9 18.500 8.200 15.500 8.200 12S9 5.500 12 2.500z"/>', cal: '<path d="M4 5.500h16V21H4zM4 10h16M8 3v4M16 3v4"/>', moon: '<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  prayer: '<path d="M3 21h18M5 21v-8h14v8M5 13c0-4 4-5 7-9 3 4 7 5 7 9M12 4V2M10 21v-3a2 2 0 0 1 4 0v3"/>',
  quran: '<path d="M12 6c-2-2-5-2.500-9-2.500V18c4 0 7 .5 9 2.500 2-2 5-2.500 9-2.500V3.500C17 3.500 14 4 12 6zM12 6v14.500"/>',
  tasbih: '<circle cx="12" cy="3.800" r="1.800"/><circle cx="17.500" cy="6" r="1.800"/><circle cx="19.600" cy="11" r="1.800"/><circle cx="17.500" cy="16" r="1.800"/><circle cx="6.500" cy="6" r="1.800"/><circle cx="4.400" cy="11" r="1.800"/><circle cx="6.500" cy="16" r="1.800"/><path d="M8 17.500 12 19l4-1.500M12 19v4"/>',
  azkar: '<path d="M2 18h20M6 18a6 6 0 0 1 12 0M12 8V4M4.500 10.500 7 13M19.500 10.500 17 13M7 22h10"/>',
  qibla: '<circle cx="12" cy="12" r="9.500"/><path d="m12 5 3.500 11L12 14l-3.500 2z"/>',
  x: '<path d="M5 5l14 14M19 5 5 19"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 22h4"/>', belloff: '<path d="M6 17v-6a6 6 0 0 1 9-5.200M18 11v6l2 2H8M10 22h4M3 3l18 18"/>',
  play: '<path d="M7 4v16l13-8z" fill="currentColor"/>', pause: '<path d="M8 4v16M16 4v16" stroke-width="4"/>',
  prev: '<path d="M18 5v14L8 12zM6 5v14"/>', next: '<path d="M6 5v14l10-7zM18 5v14"/>',
  ear: '<path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3.500v6H5.500A1.500 1.500 0 0 1 4 18.500zM20 14h-3.500v6h2a1.500 1.500 0 0 0 1.500-1.500z"/>', full: '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>',
  left: '<path d="m15 5-7 7 7 7"/>', right: '<path d="m9 5 7 7-7 7"/>', mark: '<path d="M6 3h12v18l-6-5-6 5z"/>',
  list: '<path d="M4 6h16M4 12h16M4 18h16"/>', undo: '<path d="M4 9h10a6 6 0 0 1 0 12H8M4 9l5-5M4 9l5 5"/>', pin: '<path d="M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z"/><circle cx="12" cy="10" r="2.500"/>'
};
export const icon = n => `<svg class="ic i-${n}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

// --- time zone helpers -------------------------------------------------
export const ymd = (d, tz) => {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  return p; // YYYY-MM-DD
};
export const minutesIn = (d, tz) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, +x.value]));
  return p.hour * 60 + p.minute + p.second / 60;
};
export const clock = (d, tz) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
export const loc = () => S.lang === 'ar' ? 'ar-u-ca-gregory-nu-latn' : 'en-GB';
export const addDay = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const today = () => ymd(new Date(), S.place.tz);

// --- the user's own recordings (IndexedDB) -----------------------------
const db = () => new Promise((ok, no) => {
  const r = indexedDB.open('wird', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('audio');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const tx = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const q = fn(d.transaction('audio', mode).objectStore('audio')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); };
export const putAudio = (k, f) => tx('readwrite', s => s.put(f, k));
export const getAudio = k => tx('readonly', s => s.get(k)).catch(() => null);
export const audioKeys = () => tx('readonly', s => s.getAllKeys()).catch(() => []);
export const delAudio = k => tx('readwrite', s => s.delete(k));

// --- reading log: pages read each day, and progress through a khatmah ----
export function logPages(ps) {
  const d = today(); if (S.read.d !== d) S.read = { d, p: [] };
  for (const p of ps) if (!S.read.p.includes(p)) S.read.p.push(p);
  S.days[d] = S.read.p.length;
  for (const k of Object.keys(S.days).sort().slice(0, -400)) delete S.days[k];
  const k = S.khatmah; if (k) for (const p of [...ps].sort((a, b) => a - b)) if (p === k.done + 1) k.done = p;
  save();
}
