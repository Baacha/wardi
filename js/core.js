// Shared helpers: saved state, DOM, dates in the chosen place's time zone.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Inside a Claude artifact, remote audio, location and service workers are blocked.
export const EMBED = !!window.claude || /claude/.test(location.hostname);

// Set by native.js inside the iPhone app: notifications, location and haptics.
export const NATIVE = window.WardiNative || null;

const KEY = 'wird.v1';
const defaults = {
  place: { name: 'Makkah', country: 'Saudi Arabia', iso: 'SA', lat: 21.427, lng: 39.826, tz: 'Asia/Riyadh', sample: true },
  method: 'auto', asr: 'Shafi', hijri: 0,
  on: false, voice: 'adhan-makkah',
  bell: { fajr: 1, dhuhr: 1, asr: 1, maghrib: 1, isha: 1 },
  iqama: { fajr: 20, dhuhr: 15, asr: 15, maghrib: 5, isha: 15 },
  azkarOn: { m: 1, e: 1 }, azkarAfter: { m: 20, e: 20 },
  fired: {},
  page: 1, mark: null, riwaya: 'hafs', track: 1, pos: 0, rate: 1,
  tasbih: { set: 'after', step: 0, n: 0, custom: [], days: {} }, buzz: true,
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
if (saved?.place && !saved.place.sample) S.place.sample = false; // a chosen place is never the sample
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

const cache = {};
export const load = n => cache[n] ??= fetch(`data/${n}.json`).then(r => { if (!r.ok) throw Error(n); return r.json(); }).catch(e => { delete cache[n]; throw e; });

let tt;
export function toast(m) {
  const t = $('#toast'); t.textContent = m; t.className = 'show';
  clearTimeout(tt); tt = setTimeout(() => t.className = '', 3200);
}
export const buzz = p => {
  if (!S.buzz) return;
  if (!NATIVE) return navigator.vibrate?.(p);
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

const P = {
  prayer: '<path d="M3 21h18M5 21v-8h14v8M5 13c0-4 4-5 7-9 3 4 7 5 7 9M12 4V2M10 21v-3a2 2 0 0 1 4 0v3"/>',
  quran: '<path d="M12 6c-2-2-5-2.500-9-2.500V18c4 0 7 .5 9 2.500 2-2 5-2.500 9-2.500V3.500C17 3.500 14 4 12 6zM12 6v14.500"/>',
  tasbih: '<circle cx="12" cy="3.800" r="1.800"/><circle cx="17.500" cy="6" r="1.800"/><circle cx="19.600" cy="11" r="1.800"/><circle cx="17.500" cy="16" r="1.800"/><circle cx="6.500" cy="6" r="1.800"/><circle cx="4.400" cy="11" r="1.800"/><circle cx="6.500" cy="16" r="1.800"/><path d="M8 17.500 12 19l4-1.500M12 19v4"/>',
  azkar: '<path d="M2 18h20M6 18a6 6 0 0 1 12 0M12 8V4M4.500 10.500 7 13M19.500 10.500 17 13M7 22h10"/>',
  qibla: '<circle cx="12" cy="12" r="9.500"/><path d="m12 5 3.500 11L12 14l-3.500 2z"/>',
  x: '<path d="M5 5l14 14M19 5 5 19"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 22h4"/>', belloff: '<path d="M6 17v-6a6 6 0 0 1 9-5.200M18 11v6l2 2H8M10 22h4M3 3l18 18"/>',
  play: '<path d="M7 4v16l13-8z" fill="currentColor"/>', pause: '<path d="M8 4v16M16 4v16" stroke-width="4"/>',
  prev: '<path d="M18 5v14L8 12zM6 5v14"/>', next: '<path d="M6 5v14l10-7zM18 5v14"/>',
  left: '<path d="m15 5-7 7 7 7"/>', right: '<path d="m9 5 7 7-7 7"/>', mark: '<path d="M6 3h12v18l-6-5-6 5z"/>',
  list: '<path d="M4 6h16M4 12h16M4 18h16"/>', undo: '<path d="M4 9h10a6 6 0 0 1 0 12H8M4 9l5-5M4 9l5 5"/>', pin: '<path d="M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z"/><circle cx="12" cy="10" r="2.500"/>'
};
export const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

// --- time zone helpers -------------------------------------------------
export const ymd = (d, tz) => {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  return p; // YYYY-MM-DD
};
export const minutesIn = (d, tz) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, +x.value]));
  return p.hour * 60 + p.minute + p.second / 60;
};
export const clock = (d, tz) => new Intl.DateTimeFormat(undefined, { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(d);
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
