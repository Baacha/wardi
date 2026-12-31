import { $, $$, S, save, esc, icon, load, toast, openDialog, closeDialog, EMBED, NATIVE, DROID, ymd, minutesIn, clock, addDay, today, getAudio, loc, SILENCE } from './core.js';
import { hij, fastStart, MONTHS } from './hijri.js';
import { tr } from './i18n.js';

export const PRAYERS = [['fajr', 'Fajr', 'الفجر'], ['dhuhr', 'Dhuhr', 'الظهر'], ['asr', 'Asr', 'العصر'], ['maghrib', 'Maghrib', 'المغرب'], ['isha', 'Isha', 'العشاء']];
const nameOf = k => PRAYERS.find(p => p[0] === k);
export const METHODS = { MuslimWorldLeague: 'Muslim World League', UmmAlQura: 'Umm al-Qura, Makkah', Egyptian: 'Egyptian General Authority', Karachi: 'University of Islamic Sciences, Karachi', NorthAmerica: 'ISNA, North America', MoonsightingCommittee: 'Moonsighting Committee', Dubai: 'Dubai', Qatar: 'Qatar', Kuwait: 'Kuwait', Singapore: 'Singapore, Malaysia, Indonesia', Turkey: 'Diyanet, Türkiye', Tehran: 'Tehran' };
const BY_COUNTRY = { SA: 'UmmAlQura', YE: 'UmmAlQura', BH: 'UmmAlQura', OM: 'UmmAlQura', EG: 'Egyptian', SD: 'Egyptian', LY: 'Egyptian', SO: 'Egyptian', DJ: 'Egyptian', ER: 'Egyptian', PK: 'Karachi', IN: 'Karachi', BD: 'Karachi', AF: 'Karachi', US: 'NorthAmerica', CA: 'NorthAmerica', GB: 'MoonsightingCommittee', IE: 'MoonsightingCommittee', AE: 'Dubai', QA: 'Qatar', KW: 'Kuwait', SG: 'Singapore', MY: 'Singapore', ID: 'Singapore', BN: 'Singapore', TR: 'Turkey', IR: 'Tehran' };
export const methodName = () => S.method === 'auto' ? BY_COUNTRY[S.place.iso] || 'MuslimWorldLeague' : S.method;

export function timesFor(day) { // day: YYYY-MM-DD in the place's own calendar
  const [y, m, d] = day.split('-').map(Number), c = new adhan.Coordinates(S.place.lat, S.place.lng);
  const p = adhan.CalculationMethod[methodName()]();
  p.madhab = adhan.Madhab[S.asr];
  p.highLatitudeRule = adhan.HighLatitudeRule.recommended(c);
  // In Ramadan the Umm al-Qura calendar puts Isha 120 minutes after Maghrib instead of 90.
  if (methodName() === 'UmmAlQura' && new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { timeZone: 'UTC', month: 'numeric' }).format(new Date(day + 'T12:00:00Z')).startsWith('9')) p.adjustments.isha = 30;
  return new adhan.PrayerTimes(c, new Date(y, m - 1, d), p);
}
export function eventsFor(day) {
  const t = timesFor(day), ev = [];
  for (const [k] of PRAYERS) if (S.bell[k]) {
    ev.push({ id: `${day}-${k}`, kind: 'azan', k, at: +t[k] });
    if (S.iqama[k] > 0) ev.push({ id: `${day}-${k}-iq`, kind: 'iqama', k, at: +t[k] + S.iqama[k] * 6e4 });
  }
  if (S.azkarOn.m) ev.push({ id: `${day}-m`, kind: 'azkar', k: 'm', at: +t.fajr + S.azkarAfter.m * 6e4 });
  if (S.azkarOn.e) ev.push({ id: `${day}-e`, kind: 'azkar', k: 'e', at: +t.asr + S.azkarAfter.e * 6e4 });
  if (S.azkarOn.s) ev.push({ id: `${day}-s`, kind: 'azkar', k: 's', at: +t.isha + S.azkarAfter.s * 6e4 });
  if (S.white) { const h = hij(day), f = fastStart(h); if (f && h.d === f - 1) ev.push({ id: `${day}-w`, kind: 'fast', k: 'w', at: +t.maghrib + 30 * 6e4 }); }
  const R = S.rem, w = remTimes(day, t), add = (k, at) => ev.push({ id: `${day}-r-${k}`, kind: 'rem', k, at });
  if (R.duha && w.duhaB > w.duhaA) add('duha', w.duhaA);
  if (R.witr) add('witr', w.witr);
  if (w.ramadan && R.iftar) add('iftar', w.iftar);
  if (w.ramadan && R.suhur) add('suhur', w.suhur);
  if (R.score) add('score', w.score);
  return ev;
}
// Times of the day's reminders. Duha never starts before the sun is up nor runs into Dhuhr.
export function remTimes(day, t = timesFor(day)) {
  const R = S.rem, base = +t.dhuhr - Math.round(minutesIn(t.dhuhr, S.place.tz)) * 6e4, at = s => base + s.split(':').reduce((h, m) => h * 60 + +m, 0) * 6e4;
  return { duhaA: Math.max(at(R.duhaA), +t.sunrise + 15 * 6e4), duhaB: Math.min(at(R.duhaB), +t.dhuhr - 10 * 6e4), witr: +t.isha + R.witrT * 6e4, iftar: +t.maghrib - R.iftarT * 6e4, suhur: +t.fajr - R.suhurT * 6e4, score: at(R.score ? R.scoreT : '22:00'), ramadan: hij(day).m === 9 };
}
export const REM = { duha: ['Time for Salat al-Duha', 'Pray it before the time ends.', 'prayer'], witr: ['Time for Shaf‘ and Witr', 'Pray them before you sleep, or before Fajr.', 'prayer'], iftar: ['Iftar is near', 'Get ready to break your fast at Maghrib.', 'home'], suhur: ['Time for suhoor', 'Finish before Fajr.', 'home'], score: ['Complete your scorecard before sleep', 'Dear Mu’min, have you done your daily a‘mal?', 'score'] };
export const AZ = { m: 'Morning azkar', e: 'Evening azkar', s: 'Azkar before sleep', ds: 'Daily dhikr, short', dl: 'Daily dhikr, long' };
const FAST = ['Ayyam al-Bid begins tomorrow', 'Make your intention and have suhoor before Fajr.'];
function nextPrayer(now) {
  const day = today();
  for (const d of [day, addDay(day, 1)]) { const t = timesFor(d); for (const [k, en, ar] of PRAYERS) if (t[k] > now) return { k, en, ar, at: t[k] }; }
}

// --- alerts while the app is open -------------------------------------
const azan = new Audio(), iq = new Audio(); azan.preload = 'none';
const started = Date.now(); let ctx, curDay = '', evs = [], evKey = '';
let onAzkar = () => {}, onQuiet = () => {};
export const hooks = (azk, quiet) => { onAzkar = azk; onQuiet = quiet; };

async function srcFor(kind, fajr) {
  const own = await getAudio(kind === 'iqama' ? 'iqama' : fajr ? 'azan-fajr' : 'azan') || (kind === 'azan' && fajr && S.voice === 'own' ? await getAudio('azan') : null);
  if (kind === 'iqama') return own ? URL.createObjectURL(own) : null;
  if (own && S.voice === 'own') return URL.createObjectURL(own);
  return fajr ? 'audio/adhan-fajr.mp3' : `audio/${S.voice === 'own' ? 'adhan-wardi' : S.voice}.mp3`;
}
function chime() {
  try {
    ctx ??= new (window.AudioContext || webkitAudioContext)(); ctx.resume();
    [0, .5, 1, 2.2, 2.7, 3.2].forEach((t, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + t;
      o.frequency.value = [523, 659, 784][i % 3]; o.connect(g).connect(ctx.destination);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.35, at + .02); g.gain.exponentialRampToValueAtTime(.001, at + 1.2);
      o.start(at); o.stop(at + 1.3);
    });
    if (DROID) setTimeout(() => ctx.suspend(), 6000);
  } catch {}
}
export const rearm = () => { if ($("#alarm").hidden) unlock(); };
async function unlock() { // Browsers only let sound start later if it was first started by a tap.
  // The azan itself is never loaded here: a phone can let a muted or paused file be heard when the app is reopened.
  for (const a of [azan, iq]) { a.src = SILENCE; a.play().catch(() => {}); }
  if (DROID) return; // needs no tap there, and an open sound line would keep the phone awake
  try { ctx ??= new (window.AudioContext || webkitAudioContext)(); await ctx.resume(); } catch {}
}
async function notify(title, body, tag) {
  title = tr(title); body = tr(body);
  if (NATIVE) return; // the phone already has these scheduled
  try {
    if (Notification.permission !== 'granted') return;
    const r = await navigator.serviceWorker?.getRegistration();
    r ? r.showNotification(title, { body, tag, icon: 'icons/wardi-192.png', vibrate: [300, 150, 300] }) : new Notification(title, { body, tag });
  } catch {}
}
const stopSound = () => { for (const a of [azan, iq]) { a.pause(); if (a.getAttribute('src') !== SILENCE) a.src = SILENCE; } }; // nothing is left for the phone to resume
azan.onended = iq.onended = e => { if (e.target.getAttribute('src') !== SILENCE) e.target.src = SILENCE; };

async function playAlarm(a, src) {
  stopSound(); onQuiet(); a.src = src;
  try { await a.play(); return true; } catch { return false; }
}
const AZAN = fajr => [['اللَّهُ أَكْبَرُ', 4, 'Allah is the greatest'], ['أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ', 2, 'I bear witness that there is no god but Allah'], ['أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ', 2, 'I bear witness that Muhammad is the Messenger of Allah'], ['حَيَّ عَلَى الصَّلَاةِ', 2, 'Come to prayer'], ['حَيَّ عَلَى الْفَلَاحِ', 2, 'Come to success'], ...(fajr ? [['الصَّلَاةُ خَيْرٌ مِنَ النَّوْمِ', 2, 'Prayer is better than sleep']] : []), ['اللَّهُ أَكْبَرُ', 2, 'Allah is the greatest'], ['لَا إِلَهَ إِلَّا اللَّهُ', 1, 'There is no god but Allah']];
const IQAMA = hanafi => AZAN(false).slice(0, 5).map(([a, n, e], i) => [a, hanafi ? n : i ? 1 : 2, e]).concat([['قَدْ قَامَتِ الصَّلَاةُ', 2, 'The prayer has begun'], ['اللَّهُ أَكْبَرُ', 2, 'Allah is the greatest'], ['لَا إِلَهَ إِلَّا اللَّهُ', 1, 'There is no god but Allah']]);
const callHtml = rows => `<ol class="call">${rows.map(([a, n, e]) => `<li><p class="ar" lang="ar" dir="rtl">${a}</p><p>${e}</p><b>${n}×</b></li>`).join('')}</ol>`;

export async function ring(kind, k, preview, still) { // still: the words without the sound; 'on': Android's azan player is sounding already
  const [, en, ar] = nameOf(k), el = $('#alarm'), isAzan = kind === 'azan';
  el.innerHTML = `<div class="ainner"><p>${isAzan ? 'Azan' : 'Iqama'}</p><h2 id="al-title">${en}${S.lang === 'ar' ? '' : `<span lang="ar">${ar}</span>`}</h2>
    <p class="anote">${isAzan ? (S.iqama[k] ? `Iqama ${S.iqama[k]} minutes after the azan` : 'It is time to pray') : 'Stand for prayer'}</p>
    ${callHtml(isAzan ? AZAN(k === 'fajr') : IQAMA(S.asr === 'Hanafi'))}
    <div class="abtn"><button class="primary" id="al-play" hidden>Play sound</button><button id="al-stop">${isAzan ? 'Stop azan' : 'Close'}</button></div></div>`;
  const hush = () => { if (DROID) NATIVE.Phone.hush().catch(() => {}); }; if (still !== 'on') hush();
  el.hidden = false; $('#al-stop').focus(); rang = preview ? 0 : Date.now();
  const close = () => { rang = 0; stopSound(); hush(); el.hidden = true; };
  $('#al-stop').onclick = close;
  if (!preview) notify(isAzan ? `${en}: time to pray` : `${en}: iqama`, S.place.name, `${kind}-${k}`);
  const src = await srcFor(kind, k === 'fajr'), a = isAzan ? azan : iq;
  if (el.hidden) return; if (!src) { if (!still) chime(); return; }
  const go = async () => { const ok = await playAlarm(a, src); const b = $('#al-play'); if (b) b.hidden = ok; };
  $('#al-play').onclick = go; if (!still) go(); else if (still !== 'on') $('#al-play').hidden = false;
}
// The azan sounds only at its own minute. If the phone was asleep or Wardi was in the background when the
// time came, reopening shows a quiet line instead of a late azan.
let rang = 0;
const LATE = { azan: '{0} came in at {1}', iqama: '{0} iqama was at {1}' };
function missed(e) { const n = nameOf(e.k); if (n && S.on) toast(LATE[e.kind].replace('{0}', n[1]).replace('{1}', clock(new Date(e.at), S.place.tz))); else if (!n && e.kind === 'azkar') onAzkar(e.k, true); }
function back() { // a sound the phone held back while Wardi was away must not begin now
  if (document.hidden || NATIVE) return; const a = [azan, iq].find(x => x.getAttribute('src') && x.getAttribute('src') !== SILENCE);
  if (rang && Date.now() - rang > 2e4 && !(a && !a.paused && a.currentTime > 5)) $('#al-stop')?.click();
}
document.addEventListener('visibilitychange', back); addEventListener('pageshow', back);
export function tick() {
  if (DROID && document.hidden) return; // Android goes on running the page, but the phone's own alert sounds then
  const now = Date.now(), day = today();
  const key = day + JSON.stringify([S.place.lat, S.place.lng, S.method, S.asr, S.bell, S.iqama, S.azkarOn, S.azkarAfter, S.white, S.hijri, S.rem]);
  // Yesterday is included because Isha's iqama can fall after midnight.
  if (key !== evKey) { evKey = key; evs = [...eventsFor(addDay(day, -1)), ...eventsFor(day)]; }
  for (const e of evs) if (e.at <= now && now - e.at < 9e5 && e.at >= started && !S.fired[e.id]) {
    S.fired[e.id] = 1; for (const id in S.fired) if (id < addDay(day, -3)) delete S.fired[id]; save();
    if (now - e.at > (document.hidden ? 9e4 : 2e4)) { missed(e); continue; }
    if (e.kind === 'azkar') { onAzkar(e.k); notify(AZ[e.k], 'A few minutes of remembrance', 'azkar'); if (S.on) chime(); }
    else if (e.kind === 'rem') { toast(REM[e.k][0]); notify(REM[e.k][0], REM[e.k][1], e.k); if (S.on) chime(); }
    else if (e.kind === 'fast') { toast(FAST[0]); notify(...FAST, 'fast'); if (S.on) chime(); }
    else if (S.on) ring(e.kind, e.k);
  }
  if (day !== curDay) { curDay = day; render(); return; }
  live(new Date());
}

// --- iPhone and Android apps: azan while Wardi is closed ----------------
// iOS holds at most 64 scheduled notifications per app, so iqama alerts cover the first
// two days, azan and azkar fill the rest (about a week), and the last slot asks the
// person to open Wardi. Every opening of the app fills the week again. Android holds 500 and plays the whole azan.
export function planAlerts(now = Date.now()) {
  if (!S.on) return [];
  let d = addDay(today(), -1); const all = [];
  for (let i = 0; i < 16; i++, d = addDay(d, 1)) all.push(...eventsFor(d));
  const due = all.filter(e => e.at > now + 5000 && (DROID || e.kind !== 'iqama' || e.at < now + 1728e5)).sort((a, b) => a.at - b.at).slice(0, DROID ? 400 : 63);
  if (!due.length) return [];
  const voice = S.voice === 'own' ? 'adhan-wardi' : S.voice;
  const list = due.map((e, i) => {
    const en = nameOf(e.k)?.[1] || '';
    const [title, body, sound] = e.kind === 'azan' ? [`${en} azan`, `${S.iqama[e.k] ? `Iqama at ${clock(new Date(e.at + S.iqama[e.k] * 6e4), S.place.tz)}. ` : ''}${DROID ? 'Tap to stop the azan.' : 'Tap to hear the full azan.'}`, e.k === 'fajr' ? 'adhan-fajr.wav' : `${voice}.wav`]
      : e.kind === 'iqama' ? [`${en} iqama`, 'Stand for prayer.', 'chime.wav'] : e.kind === 'fast' ? [...FAST, 'chime.wav'] : e.kind === 'rem' ? [REM[e.k][0], REM[e.k][1], 'chime.wav'] : [AZ[e.k], 'A few minutes of remembrance.', 'chime.wav'];
    return { id: DROID ? idAt(e.at, i) : i + 1, title: tr(title), body: tr(body), sound, schedule: { at: new Date(e.at), allowWhileIdle: true }, interruptionLevel: nameOf(e.k) ? 'timeSensitive' : 'active', threadIdentifier: nameOf(e.k) ? 'prayer' : e.kind, extra: { kind: e.kind, k: e.k, id: e.id, at: e.at } };
  });
  list.push({ id: DROID ? 1 : 64, title: tr('Open Wardi to keep your azan going'), body: tr('Your scheduled azans end tomorrow. Opening the app sets the next days.'), sound: 'chime.wav', schedule: { at: new Date(Math.max(now + 6e4, due.at(-1).at - 864e5 + 6e4)) }, interruptionLevel: 'active', threadIdentifier: 'wird', extra: { kind: 'refresh' } });
  return list;
}
// On Android an alert keeps its own number, so renewing the plan never silences one that is sounding.
const idAt = (at, i) => Math.floor(at / 6e4) * 8 % 2e9 + i % 8;
// The azan's channel has no sound of its own: the app's azan player sounds it whole.
const channels = () => Promise.all([['wardi-azan', 'Azan'], ['wardi-soft', 'Iqama and reminders', 'chime.mp3']].map(([id, n, sound]) => NATIVE.LocalNotifications.createChannel({ id, name: tr(n), ...(sound ? { sound } : {}), importance: 4, visibility: 1, vibration: true })));
const forDroid = ({ sound, extra, ...n }) => { const az = extra.kind === 'azan'; return { ...n, channelId: az ? 'wardi-azan' : 'wardi-soft', extra: az ? { ...extra, sound: sound.replace('-', '_').replace('.wav', ''), stop: tr('Stop') } : extra }; };
let queue = Promise.resolve(), timer, planned = '';
export const syncAlerts = force => {
  if (!NATIVE) return;
  if (force) planned = '';
  clearTimeout(timer); timer = setTimeout(() => queue = queue.then(async () => {
    const N = NATIVE.LocalNotifications, plan = (await N.checkPermissions()).display === 'granted' ? planAlerts() : [], sig = JSON.stringify(plan.map(n => [n.title, n.body, n.sound, +n.schedule.at]));
    if (sig === planned) return;
    const old = (await N.getPending()).notifications;
    if (old.length) await N.cancel({ notifications: old.map(n => ({ id: n.id })) });
    if (plan.length && DROID) await channels();
    if (plan.length) await N.schedule({ notifications: DROID ? plan.map(forDroid) : plan });
    planned = sig;
  }).catch(() => toast('Your azan alerts couldn’t be set. Close Wardi and open it again.')), 400);
};
async function turnOnNative(quiet) {
  const N = NATIVE.LocalNotifications; let p = await N.checkPermissions();
  if (p.display !== 'granted') p = await N.requestPermissions();
  if (p.display === 'granted') return true;
  if (!quiet) blocked('al'); return false;
}
// Opened while the azan sounds: its words and the Stop button are shown.
const sounding = async () => { if (!DROID) return; const { k } = await NATIVE.Phone.now().catch(() => ({})); if (k && $('#alarm').hidden) ring('azan', k, true, 'on'); };
export function startNative() {
  if (!NATIVE) return;
  NATIVE.LocalNotifications.addListener('localNotificationActionPerformed', ({ notification: n }) => {
    const x = n.extra || {};
    if (x.kind === 'azkar') { onAzkar(x.k); location.hash = 'azkar'; return; }
    if (x.kind === 'rem') { location.hash = REM[x.k][2]; return; }
    if (x.kind === 'fast') { location.hash = 'calendar'; return; }
    if ((x.kind === 'azan' || x.kind === 'iqama') && Date.now() - x.at < 9e5) { S.fired[x.id] = 1; save(); ring(x.kind, x.k, true, DROID); }
  });
  NATIVE.App.addListener('resume', async () => { sounding(); curDay = ''; tick(); autoPlace(); if (S.on && (await NATIVE.LocalNotifications.checkPermissions()).display !== 'granted') toast('Notifications are off for Wardi, so the azan can’t sound'); syncAlerts(!DROID); });
  syncAlerts(true); sounding();
}

// --- view --------------------------------------------------------------
// Written from Wardi's own month names: Android's web view knows the calendar but prints "22 July 1448 BC".
export const hijri = () => { const h = hij(today()); return `${h.d} ${tr(MONTHS[h.m - 1])} ${h.y} ${{ ar: 'هـ', so: 'H' }[S.lang] || 'AH'}`; };
let T;
function sky() { // the sun's height through the day, with the five prayers on it
  const w = 720, h = 210, tz = S.place.tz, noon = minutesIn(T.dhuhr, tz), x = m => m / 1440 * w;
  const y = m => 108 - 84 * Math.cos((m - noon) / 720 * Math.PI), hor = y(minutesIn(T.sunrise, tz));
  let d = ''; for (let m = 0; m <= 1440; m += 20) d += `${m ? 'L' : 'M'}${x(m).toFixed(1)} ${y(m).toFixed(1)}`;
  const pts = PRAYERS.map(([k, en]) => { const m = minutesIn(T[k], tz); return `<circle cx="${x(m)}" cy="${y(m)}" r="6" class="pt" data-k="${k}"/><text x="${Math.min(w - 26, Math.max(26, x(m)))}" y="${y(m) + (k === 'dhuhr' ? 26 : k === 'isha' && Math.abs(minutesIn(T.isha, tz) - minutesIn(T.maghrib, tz)) < 100 ? 30 : -14)}" text-anchor="${k === 'fajr' ? 'end' : k === 'asr' ? 'start' : k === 'maghrib' ? 'start' : 'middle'}" dx="${k === 'fajr' ? -8 : k === 'asr' || k === 'maghrib' ? 6 : 0}">${en}</text>`; }).join('');
  return `<svg class="sky" viewBox="0 0 ${w} ${h}" role="img" aria-label="The sun's path today with the five prayers"><defs><clipPath id="up"><rect width="${w}" height="${hor}"/></clipPath></defs><path d="${d}L${w} ${h}L0 ${h}Z" class="day" clip-path="url(#up)"/><path d="${d}" class="arc"/><path d="M0 ${hor}H${w}" class="hor"/>${pts}<circle id="sun" r="13"/></svg>`;
}
export async function toggleAzan() {
  if (NATIVE && !S.on && !await turnOnNative()) return render();
  S.on = !S.on; save();
  if (S.on) { await unlock(); if (!EMBED && !NATIVE && 'Notification' in window && Notification.permission === 'default') await Notification.requestPermission().catch(() => {}); }
  toast(!S.on ? 'Azan is off' : NATIVE ? 'Azan is on' : 'Azan is on while Wardi is open'); render();
}
// 'Hear it' plays the chosen azan, so never the separate one of Fajr.
export const preview = kind => { const { k } = nextPrayer(new Date()); ring(kind, kind === 'azan' && k === 'fajr' ? 'dhuhr' : k, true); };
export function render() {
  const day = today(); T = timesFor(day);
  const now = new Date(), v = $('#v-prayer');
  v.innerHTML = `<div class="hero"><div class="wrap">
    <div class="top"><button class="ghost" id="p-place">${icon('pin')}<span>${esc(S.place.name)}</span></button><a class="btn ghost" href="#qibla">${icon('qibla')}Qibla</a></div>
    <div class="now"><p id="p-label"></p><h1 id="p-next"></h1><p id="p-count" class="num"></p></div>
    ${sky()}
    <p class="date">${now.toLocaleDateString(loc(), { timeZone: S.place.tz, weekday: 'long', day: 'numeric', month: 'long' })}<span>${hijri(now)}</span></p></div></div>
  <div class="wrap">
    ${S.place.src === 'sample' || S.place.src === 'zone' ? `<div class="note"><p>${S.place.src === 'zone' ? `Using ${esc(S.place.name)}, from your phone’s time zone. Allow location for exact times.` : 'These times are for Makkah. Set your own place to get yours.'}</p><button class="primary" id="p-place2">Set my location</button></div>` : ''}
    <ul class="times">${PRAYERS.map(([k, en, ar]) => row(k, en, ar)).join('')}</ul>
    <p class="fine">Sunrise ${clock(T.sunrise, S.place.tz)}. ${METHODS[methodName()]} method, ${S.asr === 'Hanafi' ? 'Hanafi' : 'standard'} Asr. Check against your local mosque.</p>
    <div class="note azn"><p>${S.on ? `<b>The azan is on.</b> ${NATIVE ? 'It sounds even when Wardi is closed.' : 'It sounds while Wardi is open on your screen.'}` : '<b>The azan is off.</b> Turn it on to hear it at each prayer.'}</p><div class="row">${S.on ? '' : '<button class="primary" id="p-on">Turn on</button>'}<a class="btn" href="#settings/azan">Azan settings</a></div></div></div>`;
  $('#p-place').onclick = placeDialog; $('#p-place2')?.addEventListener('click', placeDialog);
  $('#p-on')?.addEventListener('click', toggleAzan);
  $$('[data-bell]', v).forEach(b => b.onclick = () => { const k = b.dataset.bell; S.bell[k] = S.bell[k] ? 0 : 1; save(); render(); toast(`${nameOf(k)[1]} azan ${S.bell[k] ? 'on' : 'off'}`); });
  live(now); syncAlerts();
}
const row = (k, en, ar) => `<li data-k="${k}"><span class="pn">${en}${S.lang === 'ar' ? '' : `<i lang="ar">${ar}</i>`}</span><span class="iq">${S.iqama[k] ? `Iqama <span>${clock(new Date(+T[k] + S.iqama[k] * 6e4), S.place.tz)}</span>` : ''}</span><time class="num">${clock(T[k], S.place.tz)}</time><button class="icon" data-bell="${k}" aria-pressed="${!!S.bell[k]}" aria-label="${en} azan">${icon(S.bell[k] ? 'bell' : 'belloff')}</button></li>`;
export function cue(now) { // what is coming next: a prayer, or the iqama of the one just called
  T ??= timesFor(today());
  const n = nextPrayer(now), i = PRAYERS.find(([k]) => S.iqama[k] && now >= T[k] && now < +T[k] + S.iqama[k] * 6e4);
  const at = i ? +T[i[0]] + S.iqama[i[0]] * 6e4 : +n.at, s = Math.max(0, Math.ceil((at - now) / 1000)), f = x => String(x).padStart(2, '0');
  return { k: i ? i[0] : n.k, en: i ? i[1] : n.en, at: new Date(at), label: i ? 'Iqama for' : 'Next prayer', left: `in ${s >= 3600 ? Math.floor(s / 3600) + ':' : ''}${f(Math.floor(s / 60) % 60)}:${f(s % 60)}` };
}
function live(now) {
  if (!T || !$('#sun')) return;
  const c = cue(now), tz = S.place.tz;
  $('#p-label').textContent = c.label; $('#p-next').textContent = c.en; $('#p-count').textContent = c.left;
  const m = minutesIn(now, tz), noon = minutesIn(T.dhuhr, tz), sun = $('#sun');
  sun.setAttribute('cx', m / 1440 * 720); sun.setAttribute('cy', 108 - 84 * Math.cos((m - noon) / 720 * Math.PI));
  sun.classList.toggle('night', now < T.sunrise || now > T.maghrib);
  $$('.times li').forEach(l => l.classList.toggle('next', l.dataset.k === c.k));
}

// --- calendar file -----------------------------------------------------
export function buildIcs(days = 30) {
  const z = t => new Date(t).toISOString().replace(/[-:]|\.\d+/g, ''), now = Date.now(), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wardi//Prayer times//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Wardi'];
  let d = today();
  for (let i = 0; i < days; i++, d = addDay(d, 1)) for (const e of eventsFor(d)) {
    if (e.kind === 'iqama' || e.at < now) continue;
    const t = e.kind === 'azan' ? `${nameOf(e.k)[1]} prayer` : e.kind === 'fast' ? FAST[0] : e.kind === 'rem' ? REM[e.k][0] : AZ[e.k];
    L.push('BEGIN:VEVENT', `UID:${e.id}@wird.app`, `DTSTAMP:${z(now)}`, `DTSTART:${z(e.at)}`, `DTEND:${z(e.at + 10 * 6e4)}`, `SUMMARY:${tr(t)}`, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${tr(t)}`, 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT');
  }
  L.push('END:VCALENDAR'); return L.join('\r\n') + '\r\n';
}
export async function exportIcs() {
  const text = buildIcs(), name = 'wardi-prayer-times.ics';
  if (EMBED) {
    const d = await window.claude?.use?.('downloads');
    if (!d) return toast('Saving files isn’t available here');
    try { await d.save({ filename: name, data: text }); } catch { toast('The file wasn’t saved'); }
    return;
  }
  const file = new File([text], name, { type: 'text/calendar' });
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch {} return; }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name }); a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1e4); toast('Open the file to add it to your calendar');
}

// --- place & settings --------------------------------------------------
const km = (a, b, c, d) => { const r = Math.PI / 180, h = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
let placeChanged = () => {}; export const onPlace = f => placeChanged = f;
function setPlace(p, quiet) { S.place = p; save(); if ($('#d-list')) closeDialog(); T = null; render(); placeChanged(); if (!quiet) toast(`Times set for ${p.name}`); }
async function fromCoords(c, quiet) {
  let near = null, best = 1e9;
  try { for (const x of await load('cities')) { const d = km(c.latitude, c.longitude, x[3], x[4]); if (d < best) { best = d; near = x; } } } catch {}
  const o = S.place, tz = Intl.DateTimeFormat().resolvedOptions().timeZone; S.located = Date.now(); S.auto = true; save();
  if (quiet && o.src === 'gps' && o.tz === tz && km(o.lat, o.lng, c.latitude, c.longitude) < 3) return;
  const name = near && best < 60 ? near[0] : 'My location', moved = km(o.lat, o.lng, c.latitude, c.longitude), kept = S.keep && km(S.keep[0], S.keep[1], c.latitude, c.longitude) < 25;
  if (quiet && o.src === 'gps' && moved > 25 && name !== o.name) { // a new place: ask first
    if (kept || $('#dlg').open || !$('#alarm').hidden) return;
    const d = openDialog('You are in a new place', `<p>${tr(`Wardi found you in ${name}. Update the prayer times and qibla?`)}</p><button class="primary wide" id="mv-y">Update to ${esc(name)}</button><button class="wide" id="mv-n">Keep ${esc(o.name)}</button>`);
    $('#mv-y', d).onclick = () => { closeDialog(); fromCoords(c); };
    $('#mv-n', d).onclick = () => { S.keep = [c.latitude, c.longitude]; save(); closeDialog(); };
    return;
  }
  S.keep = null;
  setPlace({ name: near && best < 60 ? near[0] : 'My location', country: near?.[1] || '', iso: near?.[2] || '', lat: c.latitude, lng: c.longitude, tz, src: 'gps' }, quiet && o.name === near?.[0]);
}
const getPos = (ok, no, o) => NATIVE ? NATIVE.Geolocation.getCurrentPosition(o).then(ok, no) : navigator.geolocation.getCurrentPosition(ok, no, o);
// Where iPhone keeps each permission. The iPhone app opens its own page; Safari only has an unofficial link, so the steps are always shown too.
const IOS = NATIVE && !DROID || /iPhone|iPad|iPod/.test(navigator.userAgent);
export const STEPS = {
  loc: DROID ? 'In Settings, tap Permissions, then Location, and choose Allow only while using the app. Then come back to Wardi.' : NATIVE ? 'In Settings, tap Location and choose While Using the App. Then come back to Wardi.' : 'In Settings, go to Privacy & Security, Location Services, Safari Websites, and choose While Using. Then come back to Wardi.',
  al: DROID ? 'In Settings, turn on notifications for Wardi. Then come back to Wardi.' : NATIVE ? 'In Settings, tap Notifications and turn on Allow Notifications. Then come back to Wardi.' : 'In Settings, go to Notifications, Wardi, and turn on Allow Notifications. Then come back to Wardi.' };
export const toSettings = k => DROID ? `<button class="primary" data-set="${k}">Open Settings</button>` : IOS ? `<a class="btn primary" data-set="${k}" href="${NATIVE ? 'app-settings:' : k === 'loc' ? 'App-prefs:Privacy&amp;path=LOCATION' : 'App-prefs:NOTIFICATIONS_ID'}">Open Settings</a>` : '';
export async function denied(k) { // true when iPhone will not ask again, so only Settings can change it
  try {
    if (NATIVE) return k === 'loc' ? (p => p.location === 'denied' && p.coarseLocation !== 'granted')(await NATIVE.Geolocation.checkPermissions()) : (await NATIVE.LocalNotifications.checkPermissions()).display === 'denied';
    return k === 'loc' ? (await navigator.permissions.query({ name: 'geolocation' })).state === 'denied' : 'Notification' in window && Notification.permission === 'denied';
  } catch { return false; }
}
let again = null; // what to try once more when the person returns from Settings
document.addEventListener('click', e => { const a = e.target.closest?.('[data-set]'); if (!a) return; again = a.dataset.set; if (DROID) NATIVE.Phone.settings({ page: again }).catch(() => {}); });
document.addEventListener('visibilitychange', () => { if (document.hidden || !again) return; const k = again; again = null; dispatchEvent(new CustomEvent('from-settings', { detail: k })); });
const blocked = k => openDialog(k === 'loc' ? 'Location is off' : 'Alerts are off', `<p>${STEPS[k]}</p><p id="blk">${toSettings(k)}</p>`);
addEventListener('from-settings', async e => { const d = $('#dlg'); if (!d.open || !$('#blk')) return; d.close(); if (e.detail === 'loc') locate(); else if (!await askAlerts()) toast('Alerts are on'); });
// Resolves to nothing when it worked, or to the reason it did not.
export function locate(silent) {
  silent = silent === true; const say = m => { if (!silent) NATIVE ? toast(m) : openDialog('Location', `<p>${m}</p>`); return m; };
  if (!NATIVE && !navigator.geolocation) return Promise.resolve(say('Location isn’t available. Search for your city.'));
  if (!silent) toast('Finding your location…');
  return new Promise(ok => getPos(async p => { await fromCoords(p.coords, false); ok(); }, async e => { if (NATIVE ? !await denied('loc') : e?.code > 1) return ok(say('Your location couldn’t be found. Try again near a window.')); if (!silent) blocked('loc'); ok(STEPS.loc); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 6e4 }));
}
export const alertsState = () => NATIVE ? +!!S.alerts : 'Notification' in window && Notification.permission === 'granted' ? 1 : 0;
export async function askAlerts() {
  unlock();
  if (NATIVE) { if (!await turnOnNative(true)) return STEPS.al; S.alerts = 1; S.on = true; save(); syncAlerts(true); return; }
  if (!('Notification' in window)) return 'Add Wardi to your Home Screen first, then open it from there.';
  try { if (await Notification.requestPermission() === 'granted') return; } catch {}
  return STEPS.al;
}
// Before any permission, the phone's time zone gives a sensible first city.
export async function zonePlace() {
  if (S.place.src !== 'sample' || !S.auto) return;
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone, same = {};
  const is = z => same[z] ??= z === tz || (() => { try { return new Intl.DateTimeFormat('en', { timeZone: z }).resolvedOptions().timeZone === tz; } catch { return false; } })();
  try { const x = (await load('cities')).find(c => is(c[5])); if (x && S.place.src === 'sample') setPlace({ name: x[0], country: x[1], iso: x[2], lat: x[3], lng: x[4], tz: x[5], src: 'zone' }, true); } catch {}
}
// Runs on every start and return to the app. Browsers that would ask again each time are asked at most
// every three hours, or at once when the phone's time zone has changed.
let looking = false;
export async function autoPlace() {
  if (!S.auto || !S.setup || looking || EMBED || (!NATIVE && !navigator.geolocation)) return;
  looking = true;
  try {
    let st = NATIVE ? 'granted' : ''; if (DROID) { const p = await NATIVE.Geolocation.checkPermissions(); if (p.location !== 'granted' && p.coarseLocation !== 'granted') return; }
    try { st ||= (await navigator.permissions.query({ name: 'geolocation' })).state; } catch {}
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone, away = tz !== S.place.tz && tz !== S.askTz;
    if (st === 'denied' || (st !== 'granted' && !away && Date.now() - S.located < 108e5)) return;
    S.askTz = tz; S.located = Date.now(); save();
    await new Promise(ok => getPos(p => fromCoords(p.coords, true).finally(ok), ok, { enableHighAccuracy: false, timeout: 20000, maximumAge: 0 }));
  } finally { looking = false; }
}
export async function placeDialog() {
  const d = openDialog('Your location', `${EMBED ? '' : `<button class="primary wide" id="d-gps">${icon('pin')}Use my location</button>`}<label for="d-city">Search for a city</label><input id="d-city" type="search" autocomplete="off" placeholder="London, Kano, Jakarta"><ul class="pick" id="d-list"></ul>`);
  $('#d-gps')?.addEventListener('click', () => locate());
  let C; try { C = await load('cities'); } catch { return toast('The city list didn’t load. Try again when online.'); }
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), inp = $('#d-city', d);
  const draw = () => {
    const q = norm(inp.value.trim()), hits = q ? C.filter(c => norm(c[0]).startsWith(q)).concat(C.filter(c => !norm(c[0]).startsWith(q) && norm(c[0] + ' ' + c[1]).includes(q))).slice(0, 30) : C.slice(0, 12);
    $('#d-list').innerHTML = hits.map(c => `<li><button data-i="${C.indexOf(c)}"><b>${esc(c[0])}</b><span>${esc(c[1])}</span></button></li>`).join('') || '<li class="fine">No city by that name. Try the nearest large town.</li>';
  };
  inp.oninput = draw; draw();
  $('#d-list').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const c = C[b.dataset.i]; S.auto = false; setPlace({ name: c[0], country: c[1], iso: c[2], lat: c[3], lng: c[4], tz: c[5], src: 'city' }); };
}
