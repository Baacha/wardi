import { $, $$, S, save, esc, icon, load, toast, openDialog, closeDialog, EMBED, NATIVE, putAudio, getAudio, audioKeys, logPages } from './core.js';
const HOST = 'https://cdn.mp3quran.net/audio/abdulrasheed-sufi/';
export const RIWAYAT = { hafs: ['Hafs ‘an ‘Asim', 'r3'], khalaf: ['Khalaf ‘an Hamzah', 'r1'], soosi: ['As-Susi ‘an Abi ‘Amr', 'r2'] };
const url = (n = S.track) => `${HOST}${RIWAYAT[S.riwaya][1]}/${String(n).padStart(3, '0')}.mp3`;
// Surahs the person has loaded from their own files, kept on this device.
const own = new Set(), key = (n = S.track) => `sufi-${S.riwaya}-${n}`;
let blobUrl = null, loaded = '';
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
let seq = 0, dwell;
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
  hl(sel); clearTimeout(dwell); dwell = setTimeout(() => { if (!$('#v-quran').hidden && document.visibilityState === 'visible') logPages(ps.filter(p => p < 605)); }, 12000); const n = Math.min(604, ps.at(-1) + 1); font(M[n - 1].at(-1)[0][2]).catch(() => {});
}
function fit() { // one size for the whole page, set by its widest line
  for (const pg of $$('.mpage')) {
    const ml = $('.ml', pg); ml.style.fontSize = '20px';
    const w = Math.max(...$$('.l:not(.hd):not(.bs)>span', ml).map(x => x.getBoundingClientRect().width));
    ml.style.fontSize = 20 * ml.clientWidth / w * .995 + 'px';
    for (const s of $$('.hd>span', ml)) { s.style.fontSize = ''; s.style.fontSize = '1.35em'; }
    const room = (innerHeight - 288) / 15, em = parseFloat(ml.style.fontSize);
    ml.style.setProperty('--lh', +pg.dataset.p < 3 ? '2.2em' : Math.min(2.1, Math.max(1.68, room / em)) + 'em');
  }
}
export function go(p) { p = Math.min(604, Math.max(1, Math.round(p) || 1)); S.page = p; sel = null; save(); draw(); }
const step = d => go(right(S.page) + d * (spread() ? 2 : 1));

let sel = null;
function hl(v) { sel = v; const q = $('#q-sel'); if (q) { q.hidden = !v; if (v) $('b', q).textContent = `${SUR[v.split(':')[0] - 1][0]} ${v.split(':')[1]}`; } $$('.mpage [data-v]').forEach(e => e.classList.toggle('sel', e.dataset.v === v)); }

function index() {
  const d = openDialog('Open the Mushaf', `<div class="row jump"><label for="j-p">Page<input id="j-p" type="number" inputmode="numeric" min="1" max="604" value="${S.page}"></label><label for="j-j">Juz<select id="j-j">${JUZ.map((_, i) => `<option${i + 1 === juzOf(S.page) ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></label><a class="btn" href="#index" data-close>${icon('mark')}Bookmarks</a></div>
    <label for="j-q">Find a surah</label><input id="j-q" type="search" placeholder="Name or number" autocomplete="off"><ul class="pick sur"></ul>`);
  const norm = s => s.toLowerCase().replace(/[^a-z0-9\u0621-\u064a]/g, ''), list = () => { const q = norm($('#j-q').value); $('.sur').innerHTML = SUR.map((s, i) => [s, i]).filter(([s, i]) => !q || norm(s[0]).includes(q) || norm(s[2]).includes(q) || norm(s[1]).includes(q) || String(i + 1) === q).map(([s, i]) => `<li><button data-s="${i}"><i class="num">${i + 1}</i><b>${esc(s[0])}<small>${S.lang === 'ar' ? '' : esc(s[2]) + ', '}${s[3]} verses</small></b><span lang="ar">${s[1]}</span></button></li>`).join('') || '<li class="fine">No surah by that name.</li>'; };
  list(); $('#j-q').oninput = list;
  $('.sur').onclick = e => { const b = e.target.closest('[data-s]'); if (b) { closeDialog(); go(SUR[b.dataset.s][4]); } };
  $('#j-p').onchange = e => { closeDialog(); go(e.target.value); }; $('#j-j').onchange = e => { closeDialog(); go(JUZ[e.target.selectedIndex]); };
}

// --- Sheikh Abdur-Rasheed Sufi ----------------------------------------
const mm = s => Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '–:––';
export const pause = () => au.pause();
async function play(n, at = 0) {
  if (n) { S.track = n; S.pos = at; }
  save(); const k = key(), mine = own.has(k) ? await getAudio(k) : null;
  if (!mine && EMBED) return bar();
  if (blobUrl) URL.revokeObjectURL(blobUrl); blobUrl = mine ? URL.createObjectURL(mine) : null;
  loaded = k; au.src = blobUrl || url(); au.playbackRate = S.rate; bar();
  const from = S.pos; if (from > 3) au.addEventListener('loadedmetadata', () => { au.currentTime = from; }, { once: true });
  try { await au.play(); } catch (e) { if (e.name !== 'AbortError') fail(); }
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: `Surah ${SUR[S.track - 1][0]}`, artist: 'Sheikh Abdur-Rasheed Sufi', album: RIWAYAT[S.riwaya][0], artwork: [{ src: 'icons/wardi-512.png', sizes: '512x512', type: 'image/png' }] });
}
const fail = () => { const m = $('#a-t'); if (m) m.textContent = navigator.onLine ? 'The recitation didn’t load. Try again in a moment.' : 'You’re offline. The recitation needs a connection.'; };
function bar() {
  const b = $('#q-audio'); if (!b) return; const s = SUR[S.track - 1];
  b.innerHTML = `<div class="ab1">${!canPlay() ? `<a class="btn primary" href="${url()}" target="_blank" rel="noopener">Listen</a>` : `<button class="primary icon" id="a-play" aria-label="Play">${icon('play')}</button>`}<button id="a-s" class="aname"><span><b>${esc(s[0])}</b><small>Sheikh Abdur-Rasheed Sufi</small></span></button><button class="icon" id="a-prev" aria-label="Previous surah">${icon('prev')}</button><button class="icon" id="a-next" aria-label="Next surah">${icon('next')}</button></div>
    ${!canPlay() ? '' : `<div class="ab2"><input type="range" id="a-r" min="0" max="1000" value="0" aria-label="Position"><span class="num" id="a-t">${S.pos > 3 ? `Resume at ${mm(S.pos)}` : ''}</span></div>`}`;
  $('#a-play')?.addEventListener('click', () => au.paused ? (au.getAttribute('src') && !au.error && loaded === key() ? au.play().catch(fail) : play()) : au.pause());
  $('#a-prev').onclick = () => pick(S.track > 1 ? S.track - 1 : 114); $('#a-next').onclick = () => pick(S.track < 114 ? S.track + 1 : 1);
  $('#a-s').onclick = audioDialog; const r = $('#a-r'); if (r) r.onchange = () => { if (au.duration) au.currentTime = r.value / 1000 * au.duration; };
  sync();
}
function pick(n) { const was = !au.paused; au.pause(); S.track = n; S.pos = 0; save(); was && canPlay() ? play(n) : (au.removeAttribute('src'), bar()); }
function sync() { const b = $('#a-play'); if (b) { b.innerHTML = icon(au.paused ? 'play' : 'pause'); b.setAttribute('aria-label', au.paused ? 'Play' : 'Pause'); } }
let last = 0;
au.ontimeupdate = () => { const r = $('#a-r'); if (r && !r.matches(':active') && au.duration) r.value = au.currentTime / au.duration * 1000; if ($('#a-t') && au.currentTime) $('#a-t').textContent = `${mm(au.currentTime)} / ${mm(au.duration)}`; if (Math.abs(au.currentTime - last) > 5) { last = S.pos = au.currentTime; save(); } };
au.onplay = au.onpause = sync; au.onerror = () => { if (au.getAttribute('src')) fail(); };
au.onended = () => { S.pos = 0; if (S.track < 114) play(S.track + 1); };
if ('mediaSession' in navigator) for (const [k, f] of [['play', () => au.play()], ['pause', () => au.pause()], ['previoustrack', () => pick(Math.max(1, S.track - 1))], ['nexttrack', () => pick(Math.min(114, S.track + 1))]]) try { navigator.mediaSession.setActionHandler(k, f); } catch {}
function audioDialog() {
  const d = openDialog('Recitation', `<label for="r-r">Riwayah</label><select id="r-r">${Object.entries(RIWAYAT).map(([k, v]) => `<option value="${k}"${k === S.riwaya ? ' selected' : ''}>${v[0]}</option>`).join('')}</select><p class="fine">The Mushaf pages are in Hafs. In another riwayah some words will sound different from the page.</p>
    <label for="r-s">Speed</label><select id="r-s">${[.75, 1, 1.25, 1.5].map(x => `<option value="${x}"${x === S.rate ? ' selected' : ''}>${x}×</option>`).join('')}</select><button class="wide" id="r-go">Open ${esc(SUR[S.track - 1][0])} in the Mushaf</button><h3>Your own audio files</h3><p class="fine">Load Sheikh Sufi’s MP3s from this device to hear them here, even offline. Name each file by its surah number, such as 001.mp3. ${[...own].filter(k => k.startsWith(`sufi-${S.riwaya}-`)).length} of 114 loaded for this riwayah.</p><label class="btn wide">Add audio files<input type="file" accept="audio/*" multiple id="r-f"></label><h3>Choose a surah to hear</h3><ul class="pick sur">${SUR.map((s, i) => `<li><button data-s="${i + 1}"${i + 1 === S.track ? ' aria-current="true"' : ''}><i class="num">${i + 1}</i><b>${esc(s[0])}${own.has(key(i + 1)) ? '<small>On this device</small>' : ''}</b><span lang="ar">${s[1]}</span></button></li>`).join('')}</ul>`);
  $('#r-f').onchange = e => addFiles([...e.target.files]);
  $('#r-s').onchange = e => { S.rate = au.playbackRate = +e.target.value; save(); };
  $('#r-r').onchange = e => { S.riwaya = e.target.value; pick(S.track); };
  $('#r-go').onclick = () => { closeDialog(); go(SUR[S.track - 1][4]); };
  $('.sur', d).onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; closeDialog(); play(+b.dataset.s); };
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
  const v = $('#v-quran'); if (built) { draw(); return; }
  v.innerHTML = '<p class="wrap">Opening the Mushaf…</p>';
  try { [M, SUR, JUZ] = await Promise.all([load('mushaf'), load('surahs'), load('juz')]); } catch { v.innerHTML = '<p class="wrap">The Mushaf didn’t load. Check your connection and open this tab again.</p>'; return; }
  for (const k of await audioKeys()) if (String(k).startsWith('sufi-')) own.add(k);
  if (built) return; built = true;
  v.innerHTML = `<div class="qbar"><button id="q-idx" class="aname">${icon('list')}<span><b id="q-title"></b><small id="q-sub"></small></span></button><button class="icon" id="q-next" aria-label="Next page">${icon('left')}</button><button class="icon" id="q-prev" aria-label="Previous page">${icon('right')}</button><button class="icon" id="q-hear" aria-label="Listen to this surah">${icon('play')}</button><button class="icon" id="q-mark" aria-label="Bookmark this page">${icon('mark')}</button></div><div id="q-book"></div><div id="q-sel" hidden><b></b><a class="btn" id="q-note">${icon('note')}Add a note</a></div><div id="q-audio"></div>`;
  $('#q-idx').onclick = index; $('#q-next').onclick = () => step(1); $('#q-prev').onclick = () => step(-1);
  $('#q-hear').onclick = () => { const n = (sel ? +sel.split(':')[0] : firstOn(S.page) + 1); play(n); };
  $('#q-mark').onclick = () => { const on = marked(); S.marks = on ? S.marks.filter(m => m.page !== S.page) : [{ page: S.page, at: Date.now() }, ...S.marks]; save(); $('#q-mark').setAttribute('aria-pressed', !on); toast(on ? 'Bookmark removed' : `Page ${S.page} bookmarked`); };
  $('#q-note').onclick = () => { location.hash = `notes/${S.page}/${sel}`; };
  const b = $('#q-book'); let x0 = null, y0;
  b.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
  b.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) step(dx > 0 ? 1 : -1); x0 = null; }, { passive: true });
  b.onclick = e => { const t = e.target.closest('[data-v]'); if (t) { hl(sel === t.dataset.v ? null : t.dataset.v); if (sel) { const [a, n] = sel.split(':'); $('#q-sub').textContent = `${SUR[a - 1][0]} ${n}, page ${S.page}`; } } };
  addEventListener('keydown', e => { if (v.hidden || $('#dlg').open || /INPUT|SELECT/.test(e.target.tagName)) return; if (e.key === 'ArrowLeft') step(1); if (e.key === 'ArrowRight') step(-1); });
  let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw && !v.hidden) { rw = innerWidth; draw(); } });
  bar(); draw();
}

export async function saveMushaf(e) { // settings: keep every page for offline reading
    const b = e.target; b.disabled = true; let n = 0;
    try { for (let i = 0; i <= 47; i++) { await fetch(`fonts/mushaf/${i ? `QCF4_Hafs_${String(i).padStart(2, '0')}_W` : 'QCF4_QBSML'}.woff2`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }); b.textContent = `Saving, ${++n} of 48`; } b.textContent = 'Saved for offline reading'; }
    catch { b.disabled = false; b.textContent = `Stopped at ${n} of 48. Tap to continue.`; }
}
export const setRate = r => { S.rate = au.playbackRate = r; save(); };
export const setRiwaya = r => { const was = !au.paused; au.pause(); S.riwaya = r; S.pos = 0; au.removeAttribute('src'); save(); if (built) bar(); if (was) toast('Tap play to hear the new riwayah'); };
