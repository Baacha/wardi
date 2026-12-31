import { $, $$, S, save, esc, icon, load, toast, openDialog, closeDialog, EMBED, NATIVE, ymd, minutesIn, clock, addDay, today, putAudio, getAudio, delAudio } from './core.js';

export const PRAYERS = [['fajr', 'Fajr', 'الفجر'], ['dhuhr', 'Dhuhr', 'الظهر'], ['asr', 'Asr', 'العصر'], ['maghrib', 'Maghrib', 'المغرب'], ['isha', 'Isha', 'العشاء']];
const nameOf = k => PRAYERS.find(p => p[0] === k);
const METHODS = { MuslimWorldLeague: 'Muslim World League', UmmAlQura: 'Umm al-Qura, Makkah', Egyptian: 'Egyptian General Authority', Karachi: 'University of Islamic Sciences, Karachi', NorthAmerica: 'ISNA, North America', MoonsightingCommittee: 'Moonsighting Committee', Dubai: 'Dubai', Qatar: 'Qatar', Kuwait: 'Kuwait', Singapore: 'Singapore, Malaysia, Indonesia', Turkey: 'Diyanet, Türkiye', Tehran: 'Tehran' };
const BY_COUNTRY = { SA: 'UmmAlQura', YE: 'UmmAlQura', BH: 'UmmAlQura', OM: 'UmmAlQura', EG: 'Egyptian', SD: 'Egyptian', LY: 'Egyptian', SO: 'Egyptian', DJ: 'Egyptian', ER: 'Egyptian', PK: 'Karachi', IN: 'Karachi', BD: 'Karachi', AF: 'Karachi', US: 'NorthAmerica', CA: 'NorthAmerica', GB: 'MoonsightingCommittee', IE: 'MoonsightingCommittee', AE: 'Dubai', QA: 'Qatar', KW: 'Kuwait', SG: 'Singapore', MY: 'Singapore', ID: 'Singapore', BN: 'Singapore', TR: 'Turkey', IR: 'Tehran' };
const methodName = () => S.method === 'auto' ? BY_COUNTRY[S.place.iso] || 'MuslimWorldLeague' : S.method;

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
  return ev;
}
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
  return fajr ? 'audio/adhan-fajr.mp3' : `audio/${S.voice === 'own' ? 'adhan-makkah' : S.voice}.mp3`;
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
  } catch {}
}
export const rearm = () => { if ($("#alarm").hidden) unlock(); };
async function unlock() { // Browsers only let sound start later if it was first started by a tap.
  for (const a of [azan, iq]) { a.src = 'audio/adhan-makkah.mp3'; a.muted = true; try { await a.play(); } catch {} a.pause(); a.muted = false; }
  try { ctx ??= new (window.AudioContext || webkitAudioContext)(); await ctx.resume(); } catch {}
}
async function notify(title, body, tag) {
  if (NATIVE) return; // iOS already has these scheduled
  try {
    if (Notification.permission !== 'granted') return;
    const r = await navigator.serviceWorker?.getRegistration();
    r ? r.showNotification(title, { body, tag, icon: 'icons/wardi-192.png', vibrate: [300, 150, 300] }) : new Notification(title, { body, tag });
  } catch {}
}
const stopSound = () => { for (const a of [azan, iq]) a.pause(); };

async function playAlarm(a, src) {
  stopSound(); onQuiet(); a.src = src; a.currentTime = 0;
  try { await a.play(); return true; } catch { return false; }
}
const AZAN = fajr => [['اللَّهُ أَكْبَرُ', 4, 'Allah is the greatest'], ['أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ', 2, 'I bear witness that there is no god but Allah'], ['أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ', 2, 'I bear witness that Muhammad is the Messenger of Allah'], ['حَيَّ عَلَى الصَّلَاةِ', 2, 'Come to prayer'], ['حَيَّ عَلَى الْفَلَاحِ', 2, 'Come to success'], ...(fajr ? [['الصَّلَاةُ خَيْرٌ مِنَ النَّوْمِ', 2, 'Prayer is better than sleep']] : []), ['اللَّهُ أَكْبَرُ', 2, 'Allah is the greatest'], ['لَا إِلَهَ إِلَّا اللَّهُ', 1, 'There is no god but Allah']];
const IQAMA = hanafi => AZAN(false).slice(0, 5).map(([a, n, e], i) => [a, hanafi ? n : i ? 1 : 2, e]).concat([['قَدْ قَامَتِ الصَّلَاةُ', 2, 'The prayer has begun'], ['اللَّهُ أَكْبَرُ', 2, 'Allah is the greatest'], ['لَا إِلَهَ إِلَّا اللَّهُ', 1, 'There is no god but Allah']]);
const callHtml = rows => `<ol class="call">${rows.map(([a, n, e]) => `<li><p class="ar" lang="ar" dir="rtl">${a}</p><p>${e}</p><b>${n}×</b></li>`).join('')}</ol>`;

export async function ring(kind, k, preview) {
  const [, en, ar] = nameOf(k), el = $('#alarm'), isAzan = kind === 'azan';
  el.innerHTML = `<div class="ainner"><p>${isAzan ? 'Azan' : 'Iqama'}</p><h2 id="al-title">${en}<span lang="ar">${ar}</span></h2>
    <p class="anote">${isAzan ? (S.iqama[k] ? `Iqama ${S.iqama[k]} minutes after the azan` : 'It is time to pray') : 'Stand for prayer'}</p>
    ${callHtml(isAzan ? AZAN(k === 'fajr') : IQAMA(S.asr === 'Hanafi'))}
    <div class="abtn"><button class="primary" id="al-play" hidden>Play sound</button><button id="al-stop">${isAzan ? 'Stop azan' : 'Close'}</button></div></div>`;
  el.hidden = false; $('#al-stop').focus();
  const close = () => { stopSound(); el.hidden = true; };
  $('#al-stop').onclick = close;
  if (!preview) notify(isAzan ? `${en}: time to pray` : `${en}: iqama`, S.place.name, `${kind}-${k}`);
  const src = await srcFor(kind, k === 'fajr'), a = isAzan ? azan : iq;
  if (!src) { chime(); return; }
  const go = async () => { const ok = await playAlarm(a, src); const b = $('#al-play'); if (b) b.hidden = ok; };
  $('#al-play').onclick = go; go();
}
export function tick() {
  const now = Date.now(), day = today();
  const key = day + JSON.stringify([S.place.lat, S.place.lng, S.method, S.asr, S.bell, S.iqama, S.azkarOn, S.azkarAfter]);
  // Yesterday is included because Isha's iqama can fall after midnight.
  if (key !== evKey) { evKey = key; evs = [...eventsFor(addDay(day, -1)), ...eventsFor(day)]; }
  for (const e of evs) if (e.at <= now && now - e.at < 18e4 && e.at >= started && !S.fired[e.id]) {
    S.fired[e.id] = 1; for (const id in S.fired) if (id < addDay(day, -3)) delete S.fired[id]; save();
    if (e.kind === 'azkar') { onAzkar(e.k); notify(e.k === 'm' ? 'Morning azkar' : 'Evening azkar', 'A few minutes of remembrance', 'azkar'); if (S.on) chime(); }
    else if (S.on) ring(e.kind, e.k);
  }
  if (day !== curDay) { curDay = day; render(); return; }
  live(new Date());
}

// --- iPhone app: azan while Wardi is closed -----------------------------
// iOS holds at most 64 scheduled notifications per app, so iqama alerts cover the first
// two days, azan and azkar fill the rest (about a week), and the last slot asks the
// person to open Wardi. Every opening of the app fills the week again.
export function planAlerts(now = Date.now()) {
  if (!S.on) return [];
  let d = addDay(today(), -1); const all = [];
  for (let i = 0; i < 16; i++, d = addDay(d, 1)) all.push(...eventsFor(d));
  const due = all.filter(e => e.at > now + 5000 && (e.kind !== 'iqama' || e.at < now + 1728e5)).sort((a, b) => a.at - b.at).slice(0, 63);
  if (!due.length) return [];
  const voice = S.voice === 'own' ? 'adhan-makkah' : S.voice;
  const list = due.map((e, i) => {
    const en = e.kind === 'azkar' ? '' : nameOf(e.k)[1];
    const [title, body, sound] = e.kind === 'azan' ? [`${en} azan`, S.iqama[e.k] ? `Iqama at ${clock(new Date(e.at + S.iqama[e.k] * 6e4), S.place.tz)}. Tap to hear the full azan.` : 'Tap to hear the full azan.', e.k === 'fajr' ? 'adhan-fajr.wav' : `${voice}.wav`]
      : e.kind === 'iqama' ? [`${en} iqama`, 'Stand for prayer.', 'chime.wav'] : [e.k === 'm' ? 'Morning azkar' : 'Evening azkar', 'A few minutes of remembrance.', 'chime.wav'];
    return { id: i + 1, title, body, sound, schedule: { at: new Date(e.at), allowWhileIdle: true }, interruptionLevel: e.kind === 'azkar' ? 'active' : 'timeSensitive', threadIdentifier: e.kind === 'azkar' ? 'azkar' : 'prayer', extra: { kind: e.kind, k: e.k, id: e.id, at: e.at } };
  });
  list.push({ id: 64, title: 'Open Wardi to keep your azan going', body: 'Your scheduled azans end tomorrow. Opening the app sets the next week.', sound: 'chime.wav', schedule: { at: new Date(Math.max(now + 6e4, due.at(-1).at - 864e5 + 6e4)) }, interruptionLevel: 'active', threadIdentifier: 'wird', extra: { kind: 'refresh' } });
  return list;
}
let queue = Promise.resolve(), timer, planned = '';
export const syncAlerts = force => {
  if (!NATIVE) return;
  if (force) planned = '';
  clearTimeout(timer); timer = setTimeout(() => queue = queue.then(async () => {
    const N = NATIVE.LocalNotifications, plan = planAlerts(), sig = JSON.stringify(plan.map(n => [n.title, n.body, n.sound, +n.schedule.at]));
    if (sig === planned) return;
    const old = (await N.getPending()).notifications;
    if (old.length) await N.cancel({ notifications: old.map(n => ({ id: n.id })) });
    if (plan.length) await N.schedule({ notifications: plan });
    planned = sig;
  }).catch(() => toast('Your azan alerts couldn’t be set. Close Wardi and open it again.')), 400);
};
async function turnOnNative() {
  const N = NATIVE.LocalNotifications; let p = await N.checkPermissions();
  if (p.display !== 'granted') p = await N.requestPermissions();
  if (p.display === 'granted') return true;
  toast('Allow notifications for Wardi in iPhone Settings, then try again'); return false;
}
export function startNative() {
  if (!NATIVE) return;
  NATIVE.LocalNotifications.addListener('localNotificationActionPerformed', ({ notification: n }) => {
    const x = n.extra || {};
    if (x.kind === 'azkar') { onAzkar(x.k); location.hash = 'azkar'; return; }
    if ((x.kind === 'azan' || x.kind === 'iqama') && Date.now() - x.at < 9e5) { S.fired[x.id] = 1; save(); ring(x.kind, x.k, true); }
  });
  NATIVE.App.addListener('resume', async () => { curDay = ''; tick(); if (S.on && (await NATIVE.LocalNotifications.checkPermissions()).display !== 'granted') toast('Notifications are off for Wardi, so the azan can’t sound'); syncAlerts(true); });
  syncAlerts(true);
}

// --- view --------------------------------------------------------------
const hijri = d => { try { const x = new Date(+d + S.hijri * 864e5); return new Intl.DateTimeFormat('en-GB-u-ca-islamic-umalqura', { timeZone: S.place.tz, day: 'numeric', month: 'long', year: 'numeric' }).format(x); } catch { return ''; } };
let T;
function sky() { // the sun's height through the day, with the five prayers on it
  const w = 720, h = 210, tz = S.place.tz, noon = minutesIn(T.dhuhr, tz), x = m => m / 1440 * w;
  const y = m => 108 - 84 * Math.cos((m - noon) / 720 * Math.PI), hor = y(minutesIn(T.sunrise, tz));
  let d = ''; for (let m = 0; m <= 1440; m += 20) d += `${m ? 'L' : 'M'}${x(m).toFixed(1)} ${y(m).toFixed(1)}`;
  const pts = PRAYERS.map(([k, en]) => { const m = minutesIn(T[k], tz); return `<circle cx="${x(m)}" cy="${y(m)}" r="6" class="pt" data-k="${k}"/><text x="${Math.min(w - 26, Math.max(26, x(m)))}" y="${y(m) + (k === 'dhuhr' ? 26 : k === 'isha' && Math.abs(minutesIn(T.isha, tz) - minutesIn(T.maghrib, tz)) < 100 ? 30 : -14)}" text-anchor="${k === 'fajr' ? 'end' : k === 'asr' ? 'start' : k === 'maghrib' ? 'start' : 'middle'}" dx="${k === 'fajr' ? -8 : k === 'asr' || k === 'maghrib' ? 6 : 0}">${en}</text>`; }).join('');
  return `<svg class="sky" viewBox="0 0 ${w} ${h}" role="img" aria-label="The sun's path today with the five prayers"><defs><clipPath id="up"><rect width="${w}" height="${hor}"/></clipPath></defs><path d="${d}L${w} ${h}L0 ${h}Z" class="day" clip-path="url(#up)"/><path d="${d}" class="arc"/><path d="M0 ${hor}H${w}" class="hor"/>${pts}<circle id="sun" r="13"/></svg>`;
}
export function render() {
  const day = today(); T = timesFor(day);
  const now = new Date(), v = $('#v-prayer');
  v.innerHTML = `<div class="hero"><div class="wrap">
    <div class="top"><button class="ghost" id="p-place">${icon('pin')}<span>${esc(S.place.name)}</span></button><button class="ghost icon" id="p-set" aria-label="Prayer settings">${icon('gear')}</button></div>
    <div class="now"><p id="p-label"></p><h1 id="p-next"></h1><p id="p-count" class="num"></p></div>
    ${sky()}
    <p class="date">${now.toLocaleDateString(undefined, { timeZone: S.place.tz, weekday: 'long', day: 'numeric', month: 'long' })}<span>${hijri(now)}</span></p></div></div>
  <div class="wrap">
    ${S.place.sample ? `<div class="note"><p>These times are for Makkah. Set your own place to get yours.</p><button class="primary" id="p-place2">Set my location</button></div>` : ''}
    <ul class="times">${PRAYERS.map(([k, en, ar]) => row(k, en, ar)).join('')}</ul>
    <p class="fine">Sunrise ${clock(T.sunrise, S.place.tz)}. ${METHODS[methodName()]} method, ${S.asr === 'Hanafi' ? 'Hanafi' : 'standard'} Asr. Check against your local mosque.</p>
    <div class="cards"><section><h2>Azan on this device</h2><p>${NATIVE ? (S.on ? 'On, even when Wardi is closed. The alert plays about 28 seconds, the most iPhone allows. Tap it for the full azan. Open Wardi at least once a week to keep it going.' : 'Turn it on to hear the azan at each prayer time, even when Wardi is closed, with your iqama and azkar reminders.') : S.on ? 'On. Keep Wardi open and the azan and iqama will sound on time.' : 'Turn it on, then leave Wardi open to hear the azan and iqama at their times.'}</p>
      <div class="row"><button class="${S.on ? '' : 'primary'}" id="p-on">${S.on ? 'Turn off' : 'Turn on azan'}</button><button id="p-test">Hear the azan</button><button id="p-iq">Preview iqama</button></div></section>
    ${NATIVE ? `<section><h2>If the azan is silent</h2><p>iPhone mutes alerts when the ring switch is on silent. For Fajr, open iPhone Settings, Focus, Sleep, and allow Wardi.</p></section></div></div>` : `<section><h2>Alerts when Wardi is closed</h2><p>A web app can’t ring once it is closed. Put the next 30 days of prayers and azkar in your phone’s calendar and it will alert you instead.</p>
      <div class="row"><button id="p-ics">Add to my calendar</button></div></section></div></div>`}`;
  $('#p-place').onclick = placeDialog; $('#p-place2')?.addEventListener('click', placeDialog); $('#p-set').onclick = settings;
  $('#p-on').onclick = async () => {
    if (NATIVE && !S.on && !await turnOnNative()) return;
    S.on = !S.on; save();
    if (S.on) { await unlock(); if (!EMBED && !NATIVE && 'Notification' in window && Notification.permission === 'default') await Notification.requestPermission().catch(() => {}); toast(NATIVE ? 'Azan is on' : 'Azan is on while Wardi is open'); }
    render();
  };
  $('#p-test').onclick = () => ring('azan', nextPrayer(new Date()).k, true);
  $('#p-iq').onclick = () => ring('iqama', nextPrayer(new Date()).k, true);
  $('#p-ics')?.addEventListener('click', exportIcs);
  $$('[data-bell]', v).forEach(b => b.onclick = () => { const k = b.dataset.bell; S.bell[k] = S.bell[k] ? 0 : 1; save(); render(); toast(`${nameOf(k)[1]} azan ${S.bell[k] ? 'on' : 'off'}`); });
  live(now); syncAlerts();
}
const row = (k, en, ar) => `<li data-k="${k}"><span class="pn">${en}<i lang="ar">${ar}</i></span><span class="iq">${S.iqama[k] ? `Iqama <span>${clock(new Date(+T[k] + S.iqama[k] * 6e4), S.place.tz)}</span>` : ''}</span><time class="num">${clock(T[k], S.place.tz)}</time><button class="icon" data-bell="${k}" aria-pressed="${!!S.bell[k]}" aria-label="${en} azan">${icon(S.bell[k] ? 'bell' : 'belloff')}</button></li>`;
function live(now) {
  if (!T || !$('#sun')) return;
  const n = nextPrayer(now), tz = S.place.tz;
  const iqNow = PRAYERS.find(([k]) => S.iqama[k] && now >= T[k] && now < +T[k] + S.iqama[k] * 6e4);
  const at = iqNow ? +T[iqNow[0]] + S.iqama[iqNow[0]] * 6e4 : +n.at, s = Math.max(0, Math.ceil((at - now) / 1000));
  const f = x => String(x).padStart(2, '0');
  $('#p-label').textContent = iqNow ? 'Iqama for' : 'Next prayer'; $('#p-next').textContent = iqNow ? iqNow[1] : n.en;
  $('#p-count').textContent = `in ${s >= 3600 ? Math.floor(s / 3600) + ':' : ''}${f(Math.floor(s / 60) % 60)}:${f(s % 60)}`;
  const m = minutesIn(now, tz), noon = minutesIn(T.dhuhr, tz), sun = $('#sun');
  sun.setAttribute('cx', m / 1440 * 720); sun.setAttribute('cy', 108 - 84 * Math.cos((m - noon) / 720 * Math.PI));
  sun.classList.toggle('night', now < T.sunrise || now > T.maghrib);
  const hot = iqNow ? iqNow[0] : n.k;
  $$('.times li').forEach(l => l.classList.toggle('next', l.dataset.k === hot));
}

// --- calendar file -----------------------------------------------------
export function buildIcs(days = 30) {
  const z = t => new Date(t).toISOString().replace(/[-:]|\.\d+/g, ''), now = Date.now(), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wardi//Prayer times//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Wardi'];
  let d = today();
  for (let i = 0; i < days; i++, d = addDay(d, 1)) for (const e of eventsFor(d)) {
    if (e.kind === 'iqama' || e.at < now) continue;
    const t = e.kind === 'azan' ? `${nameOf(e.k)[1]} prayer` : e.k === 'm' ? 'Morning azkar' : 'Evening azkar';
    L.push('BEGIN:VEVENT', `UID:${e.id}@wird.app`, `DTSTAMP:${z(now)}`, `DTSTART:${z(e.at)}`, `DTEND:${z(e.at + 10 * 6e4)}`, `SUMMARY:${t}`, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${t}`, 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT');
  }
  L.push('END:VCALENDAR'); return L.join('\r\n') + '\r\n';
}
async function exportIcs() {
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
function setPlace(p) { S.place = p; save(); closeDialog(); render(); placeChanged(); toast(`Times set for ${p.name}`); }
export function locate() {
  if (!NATIVE && !navigator.geolocation) return toast('Location isn’t available. Search for your city.');
  toast('Finding your location…');
  const get = NATIVE ? (ok, no, o) => NATIVE.Geolocation.getCurrentPosition(o).then(ok, no) : (ok, no, o) => navigator.geolocation.getCurrentPosition(ok, no, o);
  get(async ({ coords: c }) => {
    let near = null, best = 1e9;
    try { for (const x of await load('cities')) { const d = km(c.latitude, c.longitude, x[3], x[4]); if (d < best) { best = d; near = x; } } } catch {}
    setPlace({ name: near && best < 60 ? near[0] : 'My location', country: near?.[1] || '', iso: near?.[2] || '', lat: c.latitude, lng: c.longitude, tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
  }, () => toast('Location was not allowed. Search for your city instead.'), { enableHighAccuracy: true, timeout: 15000 });
}
export async function placeDialog() {
  const d = openDialog('Your location', `${EMBED ? '' : `<button class="primary wide" id="d-gps">${icon('pin')}Use my location</button>`}<label for="d-city">Search for a city</label><input id="d-city" type="search" autocomplete="off" placeholder="London, Kano, Jakarta"><ul class="pick" id="d-list"></ul>`);
  $('#d-gps')?.addEventListener('click', locate);
  let C; try { C = await load('cities'); } catch { return toast('The city list didn’t load. Try again when online.'); }
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), inp = $('#d-city', d);
  const draw = () => {
    const q = norm(inp.value.trim()), hits = q ? C.filter(c => norm(c[0]).startsWith(q)).concat(C.filter(c => !norm(c[0]).startsWith(q) && norm(c[0] + ' ' + c[1]).includes(q))).slice(0, 30) : C.slice(0, 12);
    $('#d-list').innerHTML = hits.map(c => `<li><button data-i="${C.indexOf(c)}"><b>${esc(c[0])}</b><span>${esc(c[1])}</span></button></li>`).join('') || '<li class="fine">No city by that name. Try the nearest large town.</li>';
  };
  inp.oninput = draw; draw();
  $('#d-list').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const c = C[b.dataset.i]; setPlace({ name: c[0], country: c[1], iso: c[2], lat: c[3], lng: c[4], tz: c[5] }); };
}
async function settings() {
  const own = { azan: !!await getAudio('azan'), 'azan-fajr': !!await getAudio('azan-fajr'), iqama: !!await getAudio('iqama') };
  const sel = (id, v, o) => `<select id="${id}">${o.map(([a, b]) => `<option value="${a}"${a === v ? ' selected' : ''}>${b}</option>`).join('')}</select>`;
  const num = (id, v, l) => `<label class="line" for="${id}">${l}<span><input id="${id}" type="number" inputmode="numeric" min="0" max="180" value="${v}"> min</span></label>`;
  const rec = (k, l, none) => `<div class="line"><span>${l}<small>${own[k] ? 'Your recording' : none}</small></span><span class="row"><label class="btn">Choose file<input type="file" accept="audio/*" data-rec="${k}"></label>${own[k] ? `<button data-del="${k}">Remove</button>` : ''}</span></div>`;
  const d = openDialog('Prayer settings', `
    <h3>Calculation</h3><label for="s-m">Method</label>${sel('s-m', S.method, [['auto', `Automatic for ${esc(S.place.country || 'your area')}`], ...Object.entries(METHODS)])}
    <label for="s-a">Asr</label>${sel('s-a', S.asr, [['Shafi', 'Standard (Shafi‘i, Maliki, Hanbali)'], ['Hanafi', 'Hanafi']])}
    <label for="s-h">Hijri date</label>${sel('s-h', String(S.hijri), [['-2', '2 days earlier'], ['-1', '1 day earlier'], ['0', 'Umm al-Qura calendar'], ['1', '1 day later'], ['2', '2 days later']])}
    <h3>Iqama, minutes after the azan</h3>${PRAYERS.map(([k, en]) => num('s-i-' + k, S.iqama[k], en)).join('')}<p class="fine">Set 0 for no iqama.</p>
    <h3>Azan sound</h3><label for="s-v">Azan</label>${sel('s-v', S.voice, [['adhan-makkah', 'Makkah'], ['adhan-madinah', 'Madinah'], ...(own.azan ? [['own', 'My recording']] : [])])}
    ${rec('azan', 'Azan recording', 'None added')}${rec('azan-fajr', 'Fajr azan recording', 'Built-in Fajr azan')}${rec('iqama', 'Iqama recording', 'A soft chime, with the words on screen')}
    <h3>Azkar reminders</h3><label class="line">Morning<input type="checkbox" id="s-m-on"${S.azkarOn.m ? ' checked' : ''}></label>${num('s-m-t', S.azkarAfter.m, 'After Fajr')}
    <label class="line">Evening<input type="checkbox" id="s-e-on"${S.azkarOn.e ? ' checked' : ''}></label>${num('s-e-t', S.azkarAfter.e, 'After Asr')}`);
  d.onchange = async e => {
    const t = e.target, id = t.id, n = Math.min(180, Math.max(0, parseInt(t.value) || 0));
    if (t.dataset.rec) { const f = t.files[0]; if (!f) return; try { await putAudio(t.dataset.rec, f); if (t.dataset.rec === 'azan') S.voice = 'own'; save(); toast('Recording saved on this device'); } catch { toast('That file couldn’t be saved'); } return settings(); }
    if (id === 's-m') S.method = t.value; else if (id === 's-a') S.asr = t.value; else if (id === 's-h') S.hijri = +t.value; else if (id === 's-v') S.voice = t.value;
    else if (id.startsWith('s-i-')) S.iqama[id.slice(4)] = t.value = n;
    else if (id === 's-m-on') S.azkarOn.m = +t.checked; else if (id === 's-e-on') S.azkarOn.e = +t.checked;
    else if (id === 's-m-t') S.azkarAfter.m = t.value = n; else if (id === 's-e-t') S.azkarAfter.e = t.value = n;
    save(); render();
  };
  $$('[data-del]', d).forEach(b => b.onclick = async () => { await delAudio(b.dataset.del); if (b.dataset.del === 'azan' && S.voice === 'own') S.voice = 'adhan-makkah'; save(); settings(); });
}
