import { $, $$, S, save, esc, icon, load, toast, openDialog, closeDialog, EMBED, NATIVE, DROID, putAudio, getAudio, audioKeys, logPages, SILENCE } from './core.js';
import { note as tally, reading as readLetters } from './reward.js';
import { tr } from './i18n.js';
const HOST = 'https://cdn.mp3quran.net/audio/';
export const RIWAYAT = { hafs: ['Hafs ‘an ‘Asim', 'r3'], khalaf: ['Khalaf ‘an Hamzah', 'r1'], soosi: ['As-Susi ‘an Abi ‘Amr', 'r2'] };
export const QARI = {
  sufi: ['Sheikh Abdur-Rasheed Sufi', 'abdulrasheed-sufi'], maher: ['Sheikh Maher Al-Muaiqly', 'maher-muaiqly'], sudais: ['Sheikh Abdurrahman As-Sudais', 'abdulrahman-sudais'],
  afasy: ['Sheikh Mishary Alafasy', 'mishary-alafasy'], matrood: ['Sheikh Abdullah Al-Matrood', 'abdullah-matrood'], haneef: ['Sheikh Abdulwadood Haneef', 'abdulwadood-haneef'], basfar: ['Sheikh Abdullah Basfar', 'abdullah-basfar']
};
export const TAFSIR = { dirir: 'Sheikh Mohamed Omar Dirir', faruq: 'Sheikh Omar Faruq' };
if (!QARI[S.qari]) S.qari = 'sufi'; if (!TAFSIR[S.sheikh]) S.sheikh = 'dirir';
// The bar plays one of two things: a surah by the chosen qari, or the Somali tafsir of one verse.
const taf = () => S.kind === 'tafsir', set = () => S.qari === 'sufi' ? `sufi-${S.riwaya}` : S.qari;
const who = () => taf() ? TAFSIR[S.sheikh] : QARI[S.qari][0];
const url = (n = S.track) => taf() ? TAF[S.sheikh].base + encodeURIComponent(TAF[S.sheikh].f[seg()[0]]) : `${HOST}${QARI[S.qari][1]}/${S.qari === 'sufi' ? RIWAYAT[S.riwaya][1] : 'r1'}/${String(n).padStart(3, '0')}.mp3`;
// Surahs the person has loaded from their own files, kept on this device.
const own = new Set(), key = (n = S.track) => taf() ? `taf-${S.sheikh}-${S.tv}` : `${set()}-${n}`;
let blobUrl = null, loaded = '', TAF = null, tim = null, timKey = '';
const canPlay = () => !EMBED || own.has(key());
let M, SUR, JUZ, built = false, fonts = {};
const au = new Audio(); au.preload = 'none';
const surahOf = p => { let i = 113; while (SUR[i][4] > p) i--; return i; }; // last surah starting on or before p
const firstOn = p => { for (const l of M[p - 1]) for (const s of l) { if (s[0] === 'h') return surahAt(p, l); if (s[0].includes(':')) return +s[0].split(':')[0] - 1; } return 0; };
const surahAt = (p, l) => { const rest = M[p - 1].slice(M[p - 1].indexOf(l)); for (const x of rest) for (const s of x) if (s[0].includes(':')) return +s[0].split(':')[0] - 1; for (const x of M[p] || []) for (const s of x) if (s[0].includes(':')) return +s[0].split(':')[0] - 1; return 0; };
const juzOf = p => { let j = 29; while (JUZ[j] > p) j--; return j + 1; };
const font = n => fonts[n] ??= (async () => {
  const id = n ? `QCF4_Hafs_${String(n).padStart(2, '0')}_W` : 'QCF4_QBSML', f = new FontFace('q' + n, `url(fonts/mushaf/${id}.woff2)`);
  document.fonts.add(await f.load());
})().catch(e => { delete fonts[n]; throw e; });
const spread = () => innerWidth >= 1000;
const right = p => spread() ? p - (p + 1) % 2 : p; // odd pages sit on the right

function pageHtml(p) {
  if (p > 604) return '';
  return `<article class="mpage${p < 3 ? ' open' : ''}" data-p="${p}" lang="ar" dir="rtl" aria-label="Page ${p}"><header><span>${SUR[firstOn(p)][1]}</span><span>الجزء ${juzOf(p).toLocaleString('ar-EG')}</span></header><div class="ml">${M[p - 1].map(l => `<div class="l${l[0][0] === 'h' ? ' hd' : l[0][0] === 'b' ? ' bs' : ''}"><span>${l.map(s => `<span${s[0].includes(':') ? ` data-v="${s[0]}"` : ''} style="font-family:q${s[2]}">${s[1]}</span>`).join('')}</span></div>`).join('')}</div><footer>${p.toLocaleString('ar-EG')}</footer></article>`;
}
let seq = 0, dwell, onPage = [];
setInterval(() => { if (onPage.length) readLetters(onPage, !$('#v-quran').hidden && document.visibilityState === 'visible' && au.paused); }, 1000);
const marked = () => S.marks.some(m => m.page === S.page);
async function draw() {
  const my = ++seq, b = $('#q-book'), a = right(S.page), ps = spread() ? [a, a + 1] : [a];
  $('#q-title').textContent = SUR[firstOn(S.page)][0]; $('#q-sub').textContent = `Page ${S.page}, juz ${juzOf(S.page)}`;
  const need = new Set(ps.filter(p => p < 605).flatMap(p => M[p - 1].flat().map(s => s[2])));
  b.classList.add('wait');
  try { await Promise.all([...need].map(font)); } catch { if (my === seq) { b.classList.remove('wait'); b.innerHTML = '<div class="qerr"><p>This page hasn’t been saved yet and you’re offline.</p><button id="q-retry">Try again</button></div>'; $('#q-retry').onclick = draw; } return; }
  if (my !== seq) return;
  b.innerHTML = ps.map(pageHtml).join(''); fit(); b.classList.remove('wait');
  $('#q-mark').setAttribute('aria-pressed', marked());
  onPage = ps.filter(p => p < 605); tally('iq'); save();
  hl(sel); clearTimeout(dwell); dwell = setTimeout(() => { if (!$('#v-quran').hidden && document.visibilityState === 'visible') logPages(ps.filter(p => p < 605)); }, 12000); const n = Math.min(604, ps.at(-1) + 1); font(M[n - 1].at(-1)[0][2]).catch(() => {});
}
const reading = () => document.body.classList.contains('qread');
function fit() { // one size for the whole page, set by its widest line; when reading, the page also fills the screen exactly
  const bk = $('#q-book'), cs = getComputedStyle(bk), full = reading() && innerHeight > 520 ? bk.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) : 0;
  for (const pg of $$('.mpage')) {
    const ml = $('.ml', pg); ml.style.fontSize = '20px';
    const w = Math.max(...$$('.l:not(.hd):not(.bs)>span', ml).map(x => x.getBoundingClientRect().width));
    let em = 20 * ml.clientWidth / w * .995;
    for (const s of $$('.hd>span', ml)) { s.style.fontSize = ''; s.style.fontSize = '1.35em'; }
    const ps = getComputedStyle(pg), room = full ? (full - $('header', pg).offsetHeight - $('footer', pg).offsetHeight - parseFloat(ps.paddingTop) - parseFloat(ps.paddingBottom) - 14) / 15 : (innerHeight - 288) / 15;
    if (full) em = Math.min(em, room / 1.62);
    ml.style.fontSize = em + 'px';
    ml.style.setProperty('--lh', +pg.dataset.p < 3 ? '2.2em' : Math.min(full ? 2.5 : 2.1, Math.max(full ? 1.6 : 1.68, room / em)) + 'em');
  }
}
// Reading: only the page. Listening: the bars come back.
function mode(read) {
  if (!built || reading() === read) return; document.body.classList.toggle('qread', read); menu(); fit(); if (!read) seen(); else scrollTo(0, 0);
}
export function go(p) { p = Math.min(604, Math.max(1, Math.round(p) || 1)); S.page = p; sel = null; menu(); save(); if (!live()) mode(true); draw(); }
const step = d => go(right(S.page) + d * (spread() ? 2 : 1));

let sel = null, now = null;
const live = () => !!loaded && !!au.getAttribute('src') && !au.paused;
function hl(v) { sel = v; paint(); }
function paint() { $$('.mpage [data-v]').forEach(e => { e.classList.toggle('sel', e.dataset.v === sel); e.classList.toggle('reciting', e.dataset.v === now && !reading()); }); }
function seen() { // keep the verse being recited clear of the bars
  const e = now && !reading() ? $$(`.mpage [data-v="${now}"]`) : []; if (!e.length) return; const b = { top: e[0].getBoundingClientRect().top, bottom: e.at(-1).getBoundingClientRect().bottom }, top = $('.qbar').offsetHeight + 8, end = $('#q-audio').getBoundingClientRect().top - 8;
  if (b.top < top || b.bottom > end) scrollBy({ top: b.bottom - b.top > end - top ? b.top - top : (b.top + b.bottom - top - end) / 2, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
const label = v => { const [a, n] = v.split(':'); return `${SUR[a - 1][0]} ${n}`; };
function menu(v, x, y) { // the small menu on a verse
  const m = $('#q-menu'); if (!m) return; if (!v) { m.hidden = true; if (sel) hl(null); return; }
  hl(v); m.innerHTML = `<b>${esc(label(v))}</b><button data-a="play">${icon('play')}<span>Play<small>${esc(QARI[S.qari][0])}</small></span></button><button data-a="taf">${icon('quran')}<span>Tafsir in Somali<small>${esc(TAFSIR[S.sheikh])}</small></span></button><button data-a="note">${icon('note')}<span>Add a note</span></button><button data-a="mark">${icon('mark')}<span>${marked() ? 'Remove bookmark' : 'Bookmark this page'}</span></button>`;
  m.hidden = false; const w = m.offsetWidth, h = m.offsetHeight; m.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + 'px';
  m.style.top = Math.max(8, y + 26 + h < innerHeight - 8 ? y + 26 : y - h - 26) + 'px';
  $('button', m).focus({ preventScroll: true });
}
const mark = () => { const on = marked(); S.marks = on ? S.marks.filter(m => m.page !== S.page) : [{ page: S.page, at: Date.now() }, ...S.marks]; save(); $('#q-mark').setAttribute('aria-pressed', !on); toast(on ? 'Bookmark removed' : `Page ${S.page} bookmarked`); };
function act(a) {
  const v = sel, [s, n] = v.split(':').map(Number); menu();
  if (a === 'play') { S.kind = 'quran'; play(s, n); }
  else if (a === 'taf') playTafsir(s, n);
  else if (a === 'mark') mark();
  else location.hash = `notes/${S.page}/${v}`;
}

function index() {
  const d = openDialog('Open the Mushaf', `<div class="row jump"><label for="j-p">Page<input id="j-p" type="number" inputmode="numeric" min="1" max="604" value="${S.page}"></label><label for="j-j">Juz<select id="j-j">${JUZ.map((_, i) => `<option${i + 1 === juzOf(S.page) ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></label><a class="btn" href="#index" data-close>${icon('mark')}Bookmarks</a></div>
    <label for="j-q">Find a surah</label><input id="j-q" type="search" placeholder="Name or number" autocomplete="off"><ul class="pick sur"></ul>`);
  const norm = s => s.toLowerCase().replace(/[^a-z0-9\u0621-\u064a]/g, ''), list = () => { const q = norm($('#j-q').value); $('.sur').innerHTML = SUR.map((s, i) => [s, i]).filter(([s, i]) => !q || norm(s[0]).includes(q) || norm(s[2]).includes(q) || norm(s[1]).includes(q) || String(i + 1) === q).map(([s, i]) => `<li><button data-s="${i}"><i class="num">${i + 1}</i><b>${esc(s[0])}<small>${S.lang === 'ar' ? '' : esc(s[2]) + ', '}${s[3]} verses</small></b><span lang="ar">${s[1]}</span></button></li>`).join('') || '<li class="fine">No surah by that name.</li>'; };
  list(); $('#j-q').oninput = list;
  $('.sur').onclick = e => { const b = e.target.closest('[data-s]'); if (b) { closeDialog(); go(SUR[b.dataset.s][4]); } };
  $('#j-p').onchange = e => { closeDialog(); go(e.target.value); }; $('#j-j').onchange = e => { closeDialog(); go(JUZ[e.target.selectedIndex]); };
}

// --- recitation and tafsir -------------------------------------------
const mm = s => Number.isFinite(s) ? `${s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '–:––';
const pos = () => taf() ? S.tpos : S.pos, setPos = x => { taf() ? S.tpos = x : S.pos = x; };
export const pause = () => au.pause();
const loadTafsir = async () => { const k = S.sheikh, [f, v] = await Promise.all([load('tafsir'), load('tv-' + k)]); f[k].v = v; TAF = f; };
// The sheikhs teach in recordings of about an hour. For each verse: which recording, the second its tafsir
// begins and ends, and, where he explains a few verses together, the first and last of them.
const seg = (v = S.tv) => { const [s, n] = v.split(':'); return TAF?.[S.sheikh]?.v?.[s - 1]?.[n - 1] || null; };
const tafName = () => { const [s, n] = S.tv.split(':'), g = seg(); return `${tr(SUR[s - 1][0])} ${g && g[3] ? `${g[3]}–${g[4]}` : n}`; };
// Where each verse of the surah starts, in seconds; the last value is where the surah ends.
async function timing() {
  const k = `${set()}-${S.track}`; if (timKey === k) return tim; let t = null;
  try { const d = (await load('t-' + set()))[S.track - 1]; let x = 0; t = d ? d.map(v => (x += v) / 10) : null; } catch { return null; }
  timKey = k; return tim = t;
}
let run = 0, primed = false;
// Fetched ahead, so that sound starts within the tap itself.
const ready = () => { load('t-' + set()).catch(() => {}); loadTafsir().catch(() => {}); };
async function play(n, ayah = 0) { // n: another surah; ayah: start from this verse
  const my = ++run; loaded = ''; au.pause(); now = null;
  if (!primed) { primed = true; au.src = SILENCE; au.play().catch(() => {}); } // iPhone ties sound to the tap, even if a list is still loading
  if (n) { S.kind = 'quran'; S.track = n; S.pos = 0; }
  const wait = []; if (taf()) wait.push(loadTafsir()); else wait.push(timing()); // iPhone still counts this as part of the tap
  let t; try { [t] = await Promise.all(wait); } catch { return fail(); }
  if (my !== run) return;
  if (taf() && !seg()) { bar(); return toast(TAF[S.sheikh].part ? 'The tafsir of this verse isn’t ready yet. It’s coming soon.' : 'This sheikh’s recordings have no tafsir for this verse'); }
  if (ayah > 1) { if (t) S.pos = t[ayah - 1]; else toast('This recording can’t start from a verse, so it plays from the start of the surah'); }
  save(); mode(false); const k = key(), mine = own.has(k) ? await getAudio(k) : null; if (my !== run) return;
  if (!mine && EMBED) return bar();
  if (blobUrl) URL.revokeObjectURL(blobUrl); blobUrl = mine ? URL.createObjectURL(mine) : null;
  loaded = k; au.src = blobUrl || url(); au.playbackRate = S.rate; bar();
  const from = taf() ? seg()[1] + S.tpos : pos(); if (from > .5) {
    const seek = () => { if (my === run && Math.abs(au.currentTime - from) > 1.5) au.currentTime = from; };
    au.addEventListener('loadedmetadata', seek, { once: true }); au.addEventListener('playing', seek, { once: true }); // some iPhones drop the first one
  }
  try { await au.play(); } catch (e) { if (e.name !== 'AbortError' && my === run) fail(); }
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: title(), artist: who(), album: taf() ? 'Tafsir' : S.qari === 'sufi' ? RIWAYAT[S.riwaya][0] : RIWAYAT.hafs[0], artwork: [{ src: 'icons/wardi-512.png', sizes: '512x512', type: 'image/png' }] });
}
async function playTafsir(s, n) { S.kind = 'tafsir'; S.tv = `${s}:${n}`; S.tpos = 0; play(); }
const title = () => taf() ? tafName() : `Surah ${SUR[S.track - 1][0]}`;
const fail = () => { const m = $('#a-t'); if (m) m.textContent = navigator.onLine ? 'It didn’t load. Try again in a moment.' : 'You’re offline. Listening needs a connection.'; };
async function kind(k) { // Quran or tafsir in the bar
  if (S.kind === k) return; au.pause(); au.removeAttribute('src'); now = null; paint(); S.kind = k;
  if (k === 'tafsir') { try { await loadTafsir(); } catch { S.kind = 'quran'; return toast('The tafsir list didn’t load. Check your connection.'); } const v = $('.mpage [data-v]')?.dataset.v; if (v && !$(`.mpage [data-v="${S.tv}"]`)) { S.tv = v; S.tpos = 0; } }
  else if (!(S.pos > 3)) S.track = firstOn(S.page) + 1;
  save(); bar();
}
function bar() {
  const b = $('#q-audio'); if (!b) return; if (taf() && !TAF?.[S.sheikh].v) { loadTafsir().then(bar, () => { S.kind = 'quran'; bar(); }); return; }
  b.innerHTML = `<div class="seg" role="group" aria-label="What to hear"><button data-k="quran" aria-pressed="${!taf()}">Recitation</button><button data-k="tafsir" aria-pressed="${taf()}">Somali tafsir</button></div><div class="ab1">${!canPlay() ? `<a class="btn primary" href="${url()}" target="_blank" rel="noopener">Listen</a>` : `<button class="primary icon" id="a-play" aria-label="Play">${icon('play')}</button>`}<button id="a-s" class="aname"><span><b>${esc(taf() ? tafName() : SUR[S.track - 1][0])}</b><small>${esc(who())}</small></span></button><button class="icon" id="a-prev" aria-label="${taf() ? 'Previous verse' : 'Previous surah'}">${icon('prev')}</button><button class="icon" id="a-next" aria-label="${taf() ? 'Next verse' : 'Next surah'}">${icon('next')}</button></div>
    ${!canPlay() ? '' : `<div class="ab2"><input type="range" id="a-r" min="0" max="1000" value="0" aria-label="Position"><span class="num" id="a-t">${pos() > 3 ? `Resume at ${mm(pos())}` : ''}</span></div>`}`;
  $$('[data-k]', b).forEach(x => x.onclick = () => kind(x.dataset.k));
  $('#a-play')?.addEventListener('click', () => au.paused ? (au.getAttribute('src') && !au.error && loaded === key() ? au.play().catch(fail) : play()) : au.pause());
  $('#a-prev').onclick = () => turn(-1); $('#a-next').onclick = () => turn(1);
  $('#a-s').onclick = audioDialog; const r = $('#a-r'); if (r) r.onchange = () => { const [a, b] = part(); if (b > a) au.currentTime = a + r.value / 1000 * (b - a); };
  sync();
}
const part = () => taf() ? seg()?.slice(1, 3) || [0, 0] : [0, au.duration || 0]; // the stretch of the recording that belongs to this surah or verse
function turn(d) {
  if (!taf()) return pick((S.track - 1 + d + 114) % 114);
  let [s, n] = S.tv.split(':').map(Number); const g = seg(); if (g?.[3]) n = d > 0 ? g[4] : g[3]; // past the whole group
  n += d; if (n < 1) { s = s > 1 ? s - 1 : 114; n = SUR[s - 1][3]; } else if (n > SUR[s - 1][3]) { s = s < 114 ? s + 1 : 1; n = 1; }
  S.tv = `${s}:${n}`; pick(0);
}
function pick(i) { // i counts surahs from 0
  const was = live(); run++; au.pause(); if (!taf()) S.track = i + 1; setPos(0); now = null; paint(); save();
  was && canPlay() ? play() : (loaded = '', au.removeAttribute('src'), bar(), taf() && show(S.tv));
}
function sync() { const b = $('#a-play'); if (b) { b.innerHTML = icon(au.paused ? 'play' : 'pause'); b.setAttribute('aria-label', au.paused ? 'Play' : 'Pause'); } }
const pageOf = v => { let p = SUR[v.split(':')[0] - 1][4]; while (p < 604 && !M[p - 1].some(l => l.some(s => s[0] === v))) p++; return p; };
function show(v) { // the verse of the tafsir, on its page
  now = v; const p = pageOf(v), on = spread() ? right(p) === right(S.page) : p === S.page;
  if (on || $('#v-quran').hidden) { paint(); seen(); } else { S.page = p; save(); draw().then(seen); }
}
function follow() { // mark the verse being recited, and turn the page with it
  if (taf()) { if (now !== S.tv) show(S.tv); return; }
  if (!tim || timKey !== `${set()}-${S.track}` || loaded !== key() || (own.has(key()) && Math.abs(au.duration - tim.at(-1)) > 8)) return;
  const t = au.currentTime + .15; let i = 0; while (i < tim.length - 2 && tim[i + 1] <= t) i++;
  const v = `${S.track}:${i + 1}`; if (v === now) return;
  const before = now; now = v; const on = p => M[p - 1]?.some(l => l.some(s => s[0] === v)), here = p => spread() ? on(right(p)) || on(right(p) + 1) : on(p);
  if (!here(S.page) && !$('#v-quran').hidden && $('#q-menu').hidden) { // only when the page was following the recitation, or it has just begun
    if (!before || $(`.mpage [data-v="${before}"]`)) { let p = SUR[S.track - 1][4]; while (p < 604 && !on(p)) p++; S.page = p; save(); draw().then(seen); return; }
  }
  paint(); seen();
}
let last = 0;
au.ontimeupdate = () => {
  if (loaded !== key()) return; const [a, b] = part(), t = au.currentTime, x = Math.max(0, t - a);
  if (taf() && t >= b && b && !au.paused) return done(); // only this verse: stop where the sheikh moves on
  const r = $('#a-r'); if (r && !r.matches(':active') && b > a) r.value = x / (b - a) * 1000; if ($('#a-t') && t) $('#a-t').textContent = `${mm(x)} / ${mm(b - a)}`;
  if (!au.paused && t >= a - 1) { follow(); if (Math.abs(x - last) > 5) { last = x; setPos(x); save(); } }
};
// Android stops a sound once the screen is off unless a small service, with its own notification, holds it. The
// short wait lets one surah follow another without a break.
let held = 0;
const hold = () => { if (!DROID || au.getAttribute('src') === SILENCE) return; clearTimeout(held); if (!au.paused) NATIVE.Phone.playing({ on: true, title: tr(title()), stop: tr('Stop') }).catch(() => {}); else held = setTimeout(() => NATIVE.Phone.playing({ on: false }).catch(() => {}), 8000); };
if (DROID) NATIVE.Phone.addListener('stop', () => pause());
au.onplay = au.onpause = () => { sync(); hold(); }; au.onerror = () => { if (loaded && au.getAttribute('src')) fail(); };
function done() { au.pause(); setPos(0); save(); loaded = ''; const r = $('#a-r'); if (r) r.value = 0; sync(); }
au.onended = () => { if (loaded !== key()) return; if (taf()) return done(); setPos(0); if (S.track < 114) { S.track++; play(); } else { now = null; paint(); save(); } };
if ('mediaSession' in navigator) for (const [k, f] of [['play', () => { if (au.getAttribute('src')) au.play(); }], ['pause', () => au.pause()], ['previoustrack', () => turn(-1)], ['nexttrack', () => turn(1)]]) try { navigator.mediaSession.setActionHandler(k, f); } catch {}
const opts = (o, v, f = x => x) => Object.entries(o).map(([k, x]) => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(f(x))}</option>`).join('');
const speed = () => `<label for="r-s">Speed</label><select id="r-s">${[.75, 1, 1.25, 1.5].map(x => `<option value="${x}"${x === S.rate ? ' selected' : ''}>${x}×</option>`).join('')}</select>`;
function audioDialog() {
  if (taf()) return tafsirDialog();
  const d = openDialog('Recitation', `<label for="r-q">Qari</label><select id="r-q">${opts(QARI, S.qari, x => x[0])}</select>${S.qari === 'sufi' ? `<label for="r-r">Riwayah</label><select id="r-r">${opts(RIWAYAT, S.riwaya, x => x[0])}</select><p class="fine">The Mushaf pages are in Hafs. In another riwayah some words will sound different from the page.</p>` : ''}
    ${speed()}<button class="wide" id="r-go">Open ${esc(SUR[S.track - 1][0])} in the Mushaf</button><h3>Choose a surah to hear</h3><ul class="pick sur">${SUR.map((s, i) => `<li><button data-s="${i + 1}"${i + 1 === S.track ? ' aria-current="true"' : ''}><i class="num">${i + 1}</i><b>${esc(s[0])}${own.has(key(i + 1)) ? '<small>On this device</small>' : ''}</b><span lang="ar">${s[1]}</span></button></li>`).join('')}</ul><h3>Your own audio files</h3><p class="fine">Load this qari’s MP3s from this device to hear them here, even offline. Name each file by its surah number, such as 001.mp3. ${[...own].filter(k => k.startsWith(set() + '-')).length} of 114 loaded.</p><label class="btn wide">Add audio files<input type="file" accept="audio/*" multiple id="r-f"></label>`);
  $('#r-f').onchange = e => addFiles([...e.target.files]);
  $('#r-s').onchange = e => setRate(+e.target.value);
  $('#r-q').onchange = e => { setQari(e.target.value); audioDialog(); };
  $('#r-r')?.addEventListener('change', e => setRiwaya(e.target.value));
  $('#r-go').onclick = () => { closeDialog(); go(SUR[S.track - 1][4]); };
  $('.sur', d).onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; closeDialog(); play(+b.dataset.s, 1); };
}
function tafsirDialog() {
  const [s0, n0] = S.tv.split(':').map(Number), d = openDialog('Somali tafsir', `<label for="r-q">Sheikh</label><select id="r-q">${opts(TAFSIR, S.sheikh)}</select>${speed()}<h3>Choose a verse</h3><div class="row jump"><label for="r-su">Surah<select id="r-su">${SUR.map((s, i) => `<option value="${i + 1}"${i + 1 === s0 ? ' selected' : ''}>${i + 1}. ${esc(tr(s[0]))}</option>`).join('')}</select></label><label for="r-ay">Verse<input id="r-ay" type="number" inputmode="numeric" min="1" max="${SUR[s0 - 1][3]}" value="${n0}"></label></div><button class="wide primary" id="r-go">Play the tafsir of this verse</button><p class="fine">You can also tap a verse on the page and choose Tafsir in Somali.</p>`);
  $('#r-s').onchange = e => setRate(+e.target.value);
  $('#r-q').onchange = e => setSheikh(e.target.value);
  $('#r-su').onchange = e => { $('#r-ay').value = 1; $('#r-ay').max = SUR[e.target.value - 1][3]; };
  $('#r-go').onclick = () => { const s = +$('#r-su').value, n = Math.min(SUR[s - 1][3], Math.max(1, parseInt($('#r-ay').value) || 1)); closeDialog(); playTafsir(s, n); };
}
async function addFiles(fs) {
  let ok = 0; const bad = []; navigator.storage?.persist?.().catch(() => {});
  for (const f of fs) {
    const m = f.name.replace(/\.\w+$/, '').match(/\d+/g)?.map(Number).find(x => x >= 1 && x <= 114), n = m || (fs.length === 1 ? S.track : 0);
    if (!n) { bad.push(f.name); continue; }
    try { await putAudio(key(n), f); own.add(key(n)); ok++; toast(`Loading, ${ok} of ${fs.length}`); } catch { toast(`Stopped after ${ok}. This device may be out of space.`); bar(); return audioDialog(); }
  }
  bar(); audioDialog(); toast(bad.length ? `${ok} added. ${bad.length} skipped, no surah number in the name.` : `${ok} added`);
}

export async function render() {
  const v = $('#v-quran'); if (built) { menu(); mode(!live()); draw(); return; }
  v.innerHTML = '<p class="wrap">Opening the Mushaf…</p>';
  try { [M, SUR, JUZ] = await Promise.all([load('mushaf'), load('surahs'), load('juz')]); } catch { v.innerHTML = '<p class="wrap">The Mushaf didn’t load. Check your connection and open this tab again.</p>'; return; }
  for (const k of await audioKeys()) if (QARI[String(k).split('-')[0]]) own.add(k);
  if (built) return; built = true;
  v.innerHTML = `<div class="qbar"><button id="q-idx" class="aname">${icon('list')}<span><b id="q-title"></b><small id="q-sub"></small></span></button><button class="icon" id="q-next" aria-label="Next page">${icon('left')}</button><button class="icon" id="q-prev" aria-label="Previous page">${icon('right')}</button><button class="icon" id="q-mark" aria-label="Bookmark this page">${icon('mark')}</button><button class="icon" id="q-full" aria-label="Full screen page">${icon('full')}</button></div><div id="q-book"></div><div id="q-mini"><button class="icon" id="q-more" aria-label="Show the controls">${icon('menu')}</button><button class="icon" id="q-ear" aria-label="Listen">${icon('ear')}</button></div><div id="q-menu" role="dialog" aria-label="Verse menu" hidden></div><div id="q-audio"></div>`;
  $('#q-idx').onclick = index; $('#q-next').onclick = () => step(1); $('#q-prev').onclick = () => step(-1);
  $('#q-full').onclick = () => mode(true); $('#q-mark').onclick = mark;
  $('#q-more').onclick = () => mode(false);
  $('#q-ear').onclick = () => { if (!taf() && !live() && !(S.pos > 3)) S.track = firstOn(S.page) + 1; mode(false); bar(); };
  $('#q-menu').onclick = e => { const a = e.target.closest('[data-a]'); if (a) act(a.dataset.a); };
  const b = $('#q-book'); let x0 = null, y0;
  b.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
  b.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) step(dx > 0 ? 1 : -1); x0 = null; }, { passive: true });
  let away = false; addEventListener('pointerdown', e => { away = !$('#q-menu').hidden && !e.target.closest('#q-menu'); if (away) menu(); }, true); // a tap outside only closes the menu
  b.onclick = e => { if (away) return; const t = e.target.closest('[data-v]'); if (t) menu(t.dataset.v, e.clientX, e.clientY); else if (e.target.closest('.mpage,#q-book')) mode(!reading()); };
  addEventListener('scroll', () => { if (sel && !$('#q-menu').hidden) menu(); }, { passive: true });
  addEventListener('keydown', e => { if (v.hidden || $('#dlg').open || /INPUT|SELECT/.test(e.target.tagName)) return; if (e.key === 'Escape') $('#q-menu').hidden ? mode(!reading()) : menu(); if (e.key === 'ArrowLeft') step(1); if (e.key === 'ArrowRight') step(-1); });
  let rw = innerWidth, rh = innerHeight; addEventListener('resize', () => { if (v.hidden || (innerWidth === rw && innerHeight === rh)) return; const w = innerWidth !== rw; rw = innerWidth; rh = innerHeight; w ? draw() : fit(); });
  document.body.classList.toggle('qread', !live()); ready(); bar(); draw();
}

export async function saveMushaf(e) { // settings: keep every page for offline reading
    const b = e.target; b.disabled = true; let n = 0;
    try { for (let i = 0; i <= 47; i++) { await fetch(`fonts/mushaf/${i ? `QCF4_Hafs_${String(i).padStart(2, '0')}_W` : 'QCF4_QBSML'}.woff2`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }); b.textContent = `Saving, ${++n} of 48`; } b.textContent = 'Saved for offline reading'; }
    catch { b.disabled = false; b.textContent = `Stopped at ${n} of 48. Tap to continue.`; }
}
export const setRate = r => { S.rate = au.playbackRate = r; save(); };
// Changing the voice keeps the place: the same surah or verse, in the new voice.
function swap(f, part) {
  const was = live() && taf() === part, v = part ? null : now; if (taf() === part) { run++; au.pause(); au.removeAttribute('src'); }
  f(); save(); if (!built) return; ready(); if (was) v ? play(S.track, +v.split(':')[1]) : play(); else bar();
}
export const setQari = q => swap(() => { S.qari = q; S.pos = 0; }, false);
export const setRiwaya = r => swap(() => { S.riwaya = r; S.pos = 0; }, false);
export const setSheikh = k => swap(() => { S.sheikh = k; S.tpos = 0; }, true);
