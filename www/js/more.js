// The smaller pages behind the side menu: khatmah, index and bookmarks, notes, statistics, guide, about, share.
import { tr } from './i18n.js';
import { $, $$, S, save, esc, icon, load, toast, today, addDay, EMBED, NATIVE, DROID, loc } from './core.js';
import { rewardOf, rewardSum, total } from './reward.js';
import { hij, next, gap, fastStart, EVENTS, MONTHS, MONTHS_AR } from './hijri.js';
const date = t => new Date(t).toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: 'numeric' });
const go = p => { S.page = p; save(); location.hash = 'quran'; };
const surah = (SUR, p) => { let i = 113; while (SUR[i][4] > p) i--; return SUR[i][0]; };
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

// --- khatmah: one full reading of the Quran, in daily portions ----------
export const khatmah = { render() {
  const v = $('#v-khatmah'), k = S.khatmah;
  if (!k) {
    v.innerHTML = `<div class="wrap pg"><h2>Start a khatmah</h2><p>Choose how long you want to take. Wardi works out how many pages to read each day.</p><label class="f" for="k-d">Finish in</label><div class="row"><input id="k-d" type="number" inputmode="numeric" min="1" max="604" value="30"> days</div><p class="fine" id="k-e"></p>
      <label class="f" for="k-p">Pages already read (0 to start from the beginning)</label><input id="k-p" type="number" inputmode="numeric" min="0" max="603" value="0"><button class="primary wide" id="k-go">Start</button>${S.khatmahs ? `<p>Khatmahs completed: ${S.khatmahs}</p>` : ''}</div>`;
    const D = () => Math.min(604, Math.max(1, parseInt($('#k-d').value) || 30)), P = () => Math.min(603, Math.max(0, parseInt($('#k-p').value) || 0));
    const say = () => { $('#k-e').textContent = `About ${Math.ceil((604 - P()) / D())} pages a day, finishing ${date(addDay(today(), D() - 1))}.`; };
    $('#k-d').oninput = $('#k-p').oninput = say; say();
    $('#k-go').onclick = () => { S.khatmah = { start: today(), days: D(), from: P(), done: P() }; save(); khatmah.render(); };
    return;
  }
  if (k.done >= 604) {
    v.innerHTML = '<div class="wrap pg kh"><h2>Khatmah complete</h2><p style="margin:auto">You have read all 604 pages. May Allah accept it from you.</p><button class="primary wide" id="k-new">Start another</button></div>';
    $('#k-new').onclick = () => { S.khatmahs++; S.khatmah = null; save(); khatmah.render(); }; return;
  }
  const n = days(k.start, today()) + 1, target = Math.min(604, k.from + Math.ceil((604 - k.from) * Math.min(n, k.days) / k.days)), left = target - k.done;
  v.innerHTML = `<div class="wrap pg"><div class="kh"><b class="num">${Math.floor(k.done / 6.04)}%</b><p style="margin:auto">${k.done} of 604 pages</p><div class="pbar"><i style="width:${k.done / 6.04}%"></i></div></div>
    <h2>${n > k.days ? 'Past your finish date' : `Day ${n} of ${k.days}`}</h2><p>${left > 0 ? `Read pages ${k.done + 1} to ${target} to finish today’s portion.` : 'Today’s portion is done. You can read ahead.'}</p>
    <button class="primary wide" id="k-r">${icon('quran')}Continue at page ${k.done + 1}</button>${left > 0 ? `<button class="wide" id="k-t">${icon('check')}I’ve read today’s pages</button>` : ''}
    <p class="fine">Pages you read in order inside Wardi are counted for you.</p><label class="f" for="k-x">Read elsewhere? Last page you finished</label><div class="row"><input id="k-x" type="number" inputmode="numeric" min="0" max="604" value="${k.done}"><button id="k-s">Update</button></div>
    <h2>Finish date</h2><p>${date(addDay(k.start, k.days - 1))}</p><button id="k-q">Stop this khatmah</button></div>`;
  $('#k-r').onclick = () => go(k.done + 1);
  $('#k-t')?.addEventListener('click', () => { k.done = target; save(); khatmah.render(); });
  $('#k-s').onclick = () => { k.done = Math.min(604, Math.max(0, parseInt($('#k-x').value) || 0)); save(); khatmah.render(); };
  $('#k-q').onclick = sure('Tap again to stop it', () => { S.khatmah = null; save(); khatmah.render(); });
} };
const sure = (msg, f) => e => { const b = e.currentTarget; if (b.dataset.sure) return f(); b.dataset.sure = 1; const t = b.innerHTML; b.textContent = msg; setTimeout(() => { delete b.dataset.sure; if (b.isConnected) b.innerHTML = t; }, 3000); };

// --- index and bookmarks ------------------------------------------------
let tab = '';
export const index = { async render() {
  const v = $('#v-index'); tab ||= S.marks.length ? 'b' : 's';
  let SUR, JUZ; try { [SUR, JUZ] = await Promise.all([load('surahs'), load('juz')]); } catch { v.innerHTML = '<div class="wrap pg"><p>The index didn’t load. Check your connection.</p></div>'; return; }
  const body = { s: () => `<ul class="pick sur">${SUR.map((s, i) => `<li><button data-p="${s[4]}"><i class="num">${i + 1}</i><b>${esc(s[0])}<small>${S.lang === 'ar' ? '' : esc(s[2]) + ', '}page ${s[4]}</small></b><span lang="ar">${s[1]}</span></button></li>`).join('')}</ul>`,
    j: () => `<ul class="pick sur">${JUZ.map((p, i) => `<li><button data-p="${p}"><i class="num">${i + 1}</i><b>Juz ${i + 1}<small>${esc(surah(SUR, p))}, page ${p}</small></b></button></li>`).join('')}</ul>`,
    b: () => S.marks.length ? `<ul class="pick sur">${S.marks.map(m => `<li><button data-p="${m.page}"><b>${esc(surah(SUR, m.page))}<small>Page ${m.page}, saved ${date(m.at)}</small></b></button><button class="icon" data-x="${m.page}" aria-label="Remove bookmark, page ${m.page}">${icon('bin')}</button></li>`).join('')}</ul>` : '<p>No bookmarks yet. While reading, tap the ribbon at the top of the page to save it here.</p>' }[tab]();
  v.innerHTML = `<div class="wrap pg idx"><div class="seg3">${[['b', 'Bookmarks'], ['s', 'Surahs'], ['j', 'Juz']].map(([k, l]) => `<button data-t="${k}" aria-pressed="${k === tab}">${l}</button>`).join('')}</div>${body}</div>`;
  $$('[data-t]', v).forEach(b => b.onclick = () => { tab = b.dataset.t; index.render(); });
  $$('[data-p]', v).forEach(b => b.onclick = () => go(+b.dataset.p));
  $$('[data-x]', v).forEach(b => b.onclick = () => { S.marks = S.marks.filter(m => m.page !== +b.dataset.x); save(); index.render(); });
} };

// --- notes --------------------------------------------------------------
export const notes = { async render(page, verse) {
  const v = $('#v-notes'); let SUR; try { SUR = await load('surahs'); } catch { SUR = null; }
  const ref = n => !n.page ? '' : n.v && SUR ? `${SUR[n.v.split(':')[0] - 1][0]} ${n.v.split(':')[1]}, page ${n.page}` : `${SUR ? surah(SUR, n.page) + ', page' : 'Page'} ${n.page}`;
  const at = page ? { page: +page, v: verse } : null;
  v.innerHTML = `<div class="wrap pg"><label class="f" for="n-t">${at ? `Note on ${esc(ref(at))}` : 'New note'}</label><textarea id="n-t" dir="auto" maxlength="5000" placeholder="A reflection, a reminder, something to look up"></textarea><button class="primary wide" id="n-s">Save note</button>
    <p class="fine">Notes stay on this device. ${at ? '' : 'To attach one to a verse, tap the verse in the Mushaf and choose Add a note.'}</p>
    <ul class="nl">${S.notes.map(n => `<li><p dir="auto" data-raw>${esc(n.t)}</p><div class="row"><span>${n.page ? `<a href="#quran" data-p="${n.page}">${esc(ref(n))}</a><br>` : ''}<small>${date(n.id)}</small></span><button data-x="${n.id}">Delete</button></div></li>`).join('')}</ul></div>`;
  $('#n-s').onclick = () => { const t = $('#n-t').value.trim(); if (!t) return $('#n-t').focus(); S.notes.unshift({ id: Date.now(), t, ...at }); save(); toast('Note saved'); at ? location.hash = 'notes' : notes.render(); };
  $$('[data-p]', v).forEach(b => b.onclick = () => { S.page = +b.dataset.p; save(); });
  $$('[data-x]', v).forEach(b => b.onclick = sure('Tap again to delete', () => { S.notes = S.notes.filter(n => n.id !== +b.dataset.x); save(); notes.render(); }));
} };

// --- Islamic calendar ----------------------------------------------------
let first = '';
export const calendar = { render(keep) {
  const t = today(), h0 = hij(t); if (!keep || !first) first = addDay(t, 1 - h0.d);
  const h = hij(first), D = []; for (let x = first; hij(x).m === h.m; x = addDay(x, 1)) D.push(x);
  const g = (x, o) => new Date(x + 'T12:00Z').toLocaleDateString(loc(), { timeZone: 'UTC', ...o }), ev = d => EVENTS.find(e => e[0] === h.m && e[1] === d), f = fastStart(h), white = d => f && d >= f && d <= 15;
  const left = x => { const n = gap(t, x); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`; };
  let w = t; while (!(fastStart(hij(w)) && hij(w).d >= fastStart(hij(w)) && hij(w).d <= 15)) w = addDay(w, 1);
  const soon = [[w, 'Ayyam al-Bid, recommended fasts'], ...EVENTS.map(e => [next(e[0], e[1], t), e[2]])].filter(x => x[0]).sort((a, b) => a[0] < b[0] ? -1 : 1);
  $('#v-calendar').innerHTML = `<div class="wrap pg cal"><div class="chd"><button class="icon" data-mv="-1" aria-label="Previous month">${icon('left')}</button><div><h2>${S.lang === 'ar' ? `<span lang="ar">${MONTHS_AR[h.m - 1]} ${h.y}</span>` : `${MONTHS[h.m - 1]} ${h.y}<span lang="ar">${MONTHS_AR[h.m - 1]}</span>`}</h2><p>${g(D[0], { day: 'numeric', month: 'short' })} to ${g(D.at(-1), { day: 'numeric', month: 'short', year: 'numeric' })}</p></div><button class="icon" data-mv="1" aria-label="Next month">${icon('right')}</button></div>
    <div class="cg cw" aria-hidden="true">${[3, 4, 5, 6, 7, 8, 9].map(x => `<span>${g(`2027-01-0${x}`, { weekday: 'short' })}</span>`).join('')}</div>
    <ol class="cg">${D.map((x, i) => { const e = ev(i + 1), a = `${i + 1} ${MONTHS[h.m - 1]}, ${g(x, { weekday: 'long', day: 'numeric', month: 'long' })}${e ? ', ' + e[2] : ''}${white(i + 1) ? ', recommended fast' : ''}`; return `<li${i ? '' : ` style="grid-column:${new Date(x + 'T12:00Z').getUTCDay() + 1}"`} class="${x === t ? 'now ' : ''}${e ? 'ev ' : ''}${white(i + 1) ? 'wh' : ''}"${x === t ? ' aria-current="date"' : ''} title="${esc(a)}"><b>${i + 1}</b><small>${g(x, { day: 'numeric' })}</small></li>`; }).join('')}</ol>
    <p class="key"><span class="k1"></span>Special day<span class="k2"></span>Ayyam al-Bid fast</p>${h.y !== h0.y || h.m !== h0.m ? '<button id="c-t">Back to this month</button>' : ''}
    <h2>Coming up</h2><ul class="soon">${soon.map(([x, l]) => `<li><div><b>${l}</b><small>${g(x, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</small></div><span class="num">${left(x)}</span></li>`).join('')}</ul>
    <p class="fine">Dates follow the Umm al-Qura calendar. Ramadan and Eid depend on the moon being sighted, so follow the announcement where you live.</p><div class="row"><a class="btn" href="#settings/dates">Adjust the Hijri date</a></div></div>`;
  $$('[data-mv]').forEach(b => b.onclick = () => { first = +b.dataset.mv > 0 ? addDay(D.at(-1), 1) : (() => { const p = addDay(first, -1); return addDay(p, 1 - hij(p).d); })(); calendar.render(true); });
  $('#c-t')?.addEventListener('click', () => calendar.render());
} };

// --- statistics ---------------------------------------------------------
export const stats = { render() {
  const d = today(), wk = [...Array(7)].map((_, i) => addDay(d, i - 6)), T = S.tasbih.days, R = S.days;
  let streak = 0; for (let x = R[d] ? d : addDay(d, -1); R[x]; x = addDay(x, -1)) streak++;
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0), az = wk.reduce((n, x) => n + (S.azdone[x]?.m || 0) + (S.azdone[x]?.e || 0), 0);
  const chart = (o, what, none) => { if (!wk.some(x => o[x])) return `<p class="fine">${none}</p>`; const m = Math.max(1, ...wk.map(x => o[x] || 0)); return `<div class="wk" role="img" aria-label="${what}, last 7 days: ${wk.map(x => o[x] || 0).join(', ')}">${wk.map(x => `<div title="${date(x)}: ${o[x] || 0}">${o[x] ? `<span class="num">${o[x].toLocaleString()}</span><i style="height:${Math.max(3, o[x] / m * 135)}px"></i>` : ''}</div>`).join('')}</div><div class="wkd" aria-hidden="true">${wk.map(x => `<span${x === d ? ' class="t"' : ''}>${new Date(x + 'T12:00Z').toLocaleDateString(loc(), { weekday: 'short', timeZone: 'UTC' })}</span>`).join('')}</div>`; };
  const W = Object.fromEntries(wk.map(x => [x, total(rewardOf(x))])), n = x => x.toLocaleString(), T30 = rewardSum([...Array(30)].map((_, i) => addDay(d, -i))), t = rewardOf(d);
  const row = (l, how, v) => v ? `<li><span>${l}<small>${how}</small></span><b class="num">${n(v)}</b></li>` : '';
  const rows = row('Reading the Quran', `${n(t.q)} letters × 10`, t.q * 10) + row('Dhikr and azkar', `${n(t.z)} said × 10`, t.z * 10) + row('La ilaha illallahu wahdahu la sharika lah', `${n(t.h)} said, 100 for every hundred`, t.h) + row('Prayers ticked in the scorecard', `${t.p} × 10`, t.p * 10) + row('Good deeds ticked in the scorecard', `${t.g} × 10`, t.g * 10) + row('Good intention', 'You opened the Quran or the azkar but did not finish a page or a dhikr, if you meant to read', t.i) + (t.fast ? '<li><span>Fasting<small>Its reward is with Allah alone, so it has no number here</small></span><b>✓</b></li>' : '');
  const RULES = [['A good deed is rewarded ten times over', 'Quran 6:160. Al-Bukhari 6491 adds: up to seven hundred times and more.'], ['Each letter of the Quran is one hasanah, times ten', 'At-Tirmidhi 2910, sahih. Alif Lam Mim is three letters.'], ['Each dhikr is ten on the scale', 'Abu Dawud 5065, sahih: a hundred on the tongue is a thousand on the scale. Muslim 2698 says the same for a hundred SubhanAllah.'], ['La ilaha illallahu wahdahu la sharika lah, a hundred times', 'Al-Bukhari 6403, Muslim 2691: a hundred hasanat, a hundred sins wiped away and the reward of freeing ten slaves.'], ['Five prayers are equal to fifty', 'Al-Bukhari 349.'], ['A good deed intended but not done is one hasanah', 'Al-Bukhari 6491. It needs a true intention, which only Allah and you know.'], ['Fasting has no number', 'Muslim 1151: it is for Allah, and He gives its reward.']];
  $('#v-stats').innerHTML = `<div class="wrap pg"><h2 style="margin-top:4px">Your hasanat, in sha Allah</h2><p>Only Allah knows your true hasanat. This is the least reward reported in the Quran and hadith for what you did in Wardi, if He accepts it.</p>
    <div class="sts"><p><b class="num">${n(total(t))}</b><span>today</span></p><p><b class="num">${n(total(T30))}</b><span>in the last 30 days</span></p></div>
    ${rows ? `<h3>Today</h3><ul class="hab has">${rows}</ul>` : ''}${chart(W, 'Hasanat', 'Your last 7 days will appear here once you read or count.')}
    <details class="how"><summary>How this is counted</summary><ul>${RULES.map(([a, b]) => `<li><b>${a}</b><p>${b}</p></li>`).join('')}</ul><p>The letters of a page are counted once it has been open long enough to read: about one minute for a full page, and 30 seconds for the pages from Surah Abasa to An-Nas. Nothing is counted while the sheikh is reciting. Counting began when this was added to Wardi.</p></details>
    <h2>Pages of Quran read</h2><div class="sts"><p><b class="num">${R[d] || 0}</b><span>today</span></p><p><b class="num">${streak}</b><span>${streak === 1 ? 'day' : 'days'} in a row</span></p></div>${chart(R, 'Pages read', 'Your last 7 days will appear here once you start reading.')}
    <h2>Tasbih counted</h2><div class="sts"><p><b class="num">${(T[d] || 0).toLocaleString()}</b><span>today</span></p><p><b class="num">${sum(T).toLocaleString()}</b><span>in the last 60 days</span></p></div>${chart(T, 'Tasbih counted', 'Your last 7 days will appear here once you start counting.')}
    <h2>Azkar and khatmah</h2><div class="sts"><p><b class="num">${az}</b><span>azkar sessions finished this week, of 14</span></p><p><b class="num">${S.khatmahs + (S.khatmah?.done >= 604 ? 1 : 0)}</b><span>khatmahs completed</span></p></div>
    <p class="fine">A page counts once it has been open for 12 seconds. These numbers stay on this device.</p></div>`;
} };

// --- guide and about ----------------------------------------------------
export const learn = { render() {
  const L = [['Let Wardi find you', 'Allow location when asked. Prayer times and the qibla follow you when you travel. To fix one city instead, open Settings, Location.'], ['Turn on the azan', DROID ? 'Open Settings, Azan. The full azan sounds even when Wardi is closed. Tap the alert or swipe it away to stop.' : NATIVE ? 'Open Settings, Azan. It sounds even when Wardi is closed. Tap the alert to hear the full azan.' : 'Open Settings, Azan. It sounds while Wardi is open. For alerts when it is closed, add the times to your calendar from the same place.'], ['Read the Mushaf', 'The page fills the screen. Swipe right for the next page and left to go back. Tap the lines at the foot of the page to bring back the controls, and the corners at the top to hide them.'], ['Listen to the Quran', 'Tap a verse and choose Play. The verse being recited is marked and the page turns by itself. Tap the qari’s name to choose another qari or surah.'], ['Listen to Somali tafsir', 'Tap a verse and choose Tafsir in Somali. The sheikh explains that verse and stops. Choose the sheikh in Settings, Quran.'], ['Write a note', 'Tap a verse, then Add a note. Find your notes in the menu.'], ['Finish a khatmah', 'Choose how many days. Wardi gives you a daily portion and counts the pages you read.'], ['Follow the Islamic calendar', 'The home page counts down to Ramadan and reminds you before Ayyam al-Bid. If the moon was sighted on another day, change the Hijri date in Settings, Islamic calendar.'], ['Fill in the scorecard', 'Tick each deed as you do it. Wardi ticks azkar, Quran and dhikr for you when you do them here. A reminder comes before sleep, and the statistics are on the same page.'], ['Count tasbih', 'Tap anywhere on the beads. A bell marks 33, 66, 99, 100 and 1,000. Undo takes one back. Add your own dhikr in Settings, Tasbih.'], ['Find the qibla', 'Open Prayer, then Qibla, and tap Use phone compass. Hold the phone flat and turn until the Kaaba reaches the top.']];
  $('#v-learn').innerHTML = `<div class="wrap pg"><ol class="steps2">${L.map(([h, t]) => `<li><b>${h}</b><p>${t}</p></li>`).join('')}</ol></div>`;
} };
export const about = { render() {
  $('#v-about').innerHTML = `<div class="wrap pg"><div class="art about"></div><h2 style="text-align:center;margin-top:8px">Wardi <span class="ar" lang="ar">وردي</span></h2><p style="text-align:center;margin:auto">Powered by Hassan Basha</p>
    <h2>Where everything comes from</h2><p><b>Mushaf:</b> the 604 pages of the Madinah Mushaf, in the fonts of the King Fahd Glorious Quran Printing Complex.</p><p><b>Recitation:</b> seven qaris, with the timing of each verse, from mp3quran.net.</p><p><b>Somali tafsir:</b> the lessons of Sheikh Mohamed Omar Dirir and Sheikh Omar Faruq, from archive.org.</p><p><b>Azkar:</b> Hisn al-Muslim, with a source under each one.</p><p><b>Prayer times and qibla:</b> calculated on your device with the open-source Adhan library. Check them against your local mosque.</p>
    <h2>Your information</h2><p>Your location, counts, notes and bookmarks stay on this device. Wardi has no accounts, adverts or tracking. Recitation comes from mp3quran.net and tafsir from archive.org when you press play.</p></div>`;
} };
export async function share() {
  const url = NATIVE || EMBED ? 'https://baacha.github.io/wardi/' : location.origin + location.pathname, d = { title: 'Wardi', text: tr('Wardi: prayer times, Quran, tasbih and azkar'), url };
  if (DROID) return NATIVE.Phone.share({ text: `${d.text}\n${url}` }).catch(() => {});
  if (navigator.share && !EMBED) { try { await navigator.share(d); } catch {} return; }
  try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { toast(url); }
}
