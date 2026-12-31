// Arabic for children: each letter is heard, seen in a word, written with a finger and found in a game;
// then short vowels, long vowels, sukoon, tanween and whole words. Nothing needs reading: sound and movement lead.
import { $, $$, S, save, load, icon, toast, EMBED, SILENCE } from './core.js';
import { pause } from './quran.js';
let K = null, at = null, run = 0; // run: a new screen or sound cancels what the last one was still doing
const AR = 'lang="ar" dir="rtl"', wait = ms => new Promise(r => setTimeout(r, ms));
const HUE = ['#e2574c', '#f08a24', '#d6a128', '#3a9d5d', '#1f8fd0', '#6a63c9', '#c4549a'];
const UNITS = {
  l: ['الحُرُوف', 'Letters', 'Hear, write and find each letter'],
  h: ['الحَرَكَات', 'Short vowels', 'fatha, kasra, damma'],
  m: ['المَدّ', 'Long vowels', 'alif, waw, ya'],
  s: ['السُّكُون', 'Sukoon', 'a letter with no vowel'],
  t: ['التَّنْوِين', 'Tanween', 'an, in, un'],
  w: ['الكَلِمَات', 'Reading words', 'Build words from their sounds']
};
const MARK = { h: ['َ', 'ِ', 'ُ'], t: ['ً', 'ٍ', 'ٌ'] };
const form = (k, i, j) => { // what the card shows for letter i and vowel j
  const c = K.l[i][0];
  if (k === 's') return ['أَ', 'إِ', 'أُ'][j] + c + 'ْ';
  if (k === 'm') return i ? c + ['َا', 'ُو', 'ِي'][j] : ['آ', 'أُو', 'إِي'][j];
  return (i ? c : ['أ', 'إ', 'أ'][j]) + MARK[k][j];
};
const NAMES = { h: ['fatha', 'kasra', 'damma'], m: ['with alif', 'with waw', 'with ya'], s: ['fatha', 'kasra', 'damma'], t: ['two fathas', 'two kasras', 'two dammas'] };
const letters = k => K.l.map((_, i) => i).filter(i => k !== 's' || K.c.s[i]);
const groups = k => { const a = letters(k), g = []; for (let i = 0; i < a.length; i += 4) g.push(a.slice(i, i + 4)); return g; };
const count = k => k === 'l' ? 28 : groups(k).length;
const all = () => Object.keys(UNITS).flatMap(k => Array.from({ length: count(k) }, (_, i) => [k, i]));
const stars = (k, i) => (S.kids || {})[k + i] || 0;

// --- sound --------------------------------------------------------------
const au = new Audio(), ready = {}; let whole = {}, open = false, told = false;
const unlock = () => { if (open) return; open = true; if (au.paused && !au.src) { au.src = SILENCE; au.play().catch(() => { open = false; }); } };
async function bytes([f, a, b]) { // one short piece of the lesson, kept on the device once heard
  const key = `./kids/${f}-${a}-${b}`, c = await caches?.open('wird-kids').catch(() => null), hit = await c?.match(key);
  if (hit) return hit.arrayBuffer();
  const url = K.base + K.f[f]; let d;
  if (!whole[f]) {
    let r; try { r = await fetch(url, { headers: { Range: `bytes=${a}-${b - 1}` } }); } catch { r = await fetch(url); }
    if (!r.ok) throw Error(r.status);
    d = await r.arrayBuffer(); if (r.status !== 206) { whole = { [f]: d }; d = null; }
  }
  d ||= whole[f].slice(a, b);
  c?.put(key, new Response(d.slice(0), { headers: { 'Content-Type': 'audio/mpeg' } })).catch(() => {});
  return d;
}
function wav(x, rate) {
  const b = new DataView(new ArrayBuffer(44 + x.length * 2)), t = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  t(0, 'RIFF'); b.setUint32(4, 36 + x.length * 2, true); t(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, rate, true); b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); t(36, 'data'); b.setUint32(40, x.length * 2, true);
  x.forEach((v, i) => b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true));
  return URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }));
}
const sound = c => ready[c[0] + '-' + c[1] + '-' + c[3]] ??= (async () => {
  const R = 22050, buf = await new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, R).decodeAudioData(await bytes(c));
  const x = buf.getChannelData(0).slice(Math.max(0, Math.round(c[3] * R)), Math.round((c[3] + c[4]) * R)), n = Math.round(R * .012);
  let top = .01; for (const v of x) top = Math.max(top, Math.abs(v));
  for (let i = 0; i < x.length; i++) x[i] *= .9 / top * Math.min(1, i / n, (x.length - i) / n);
  return wav(x, R);
})().catch(e => { delete ready[c[0] + '-' + c[1] + '-' + c[3]]; throw e; });
const stop = () => { au.pause(); try { speechSynthesis.cancel(); } catch {} };
async function start(url) { // resolves when it has finished
  au.src = url; await au.play();
  await new Promise(r => { au.onended = au.onerror = r; setTimeout(r, 7000); });
}
async function play(c, mine = ++run) {
  stop();
  try { const u = await sound(c); if (mine === run) await start(u); }
  catch (e) { if (mine === run && e.name !== 'NotAllowedError' && !told) { told = true; toast('Connect to the internet to hear the teacher'); setTimeout(() => told = false, 15e3); } }
}
async function name(i) { // the teacher when online, a recording kept in the app otherwise
  const mine = ++run; stop();
  try { const u = await sound(K.c.n[i]); if (mine === run) await start(u); }
  catch { if (mine === run) await start(`audio/letters/0${K.l[i][0].codePointAt(0).toString(16)}.mp3`).catch(() => {}); }
}
let voice = null;
const voices = () => { try { const v = speechSynthesis.getVoices().filter(v => /^ar/i.test(v.lang)); voice = v.find(x => /ar[-_]SA/i.test(x.lang)) || v[0] || null; } catch {} };
voices(); try { speechSynthesis.addEventListener('voiceschanged', voices); } catch {}
const say = t => new Promise(r => { // whole words are spoken by the phone's own Arabic voice
  if (!voice) return r();
  const u = new SpeechSynthesisUtterance(t); u.voice = voice; u.lang = voice.lang; u.rate = .7; u.onend = u.onerror = r; setTimeout(r, 5000); speechSynthesis.speak(u);
});
const word = async i => { stop(); const mine = ++run; await wait(60); if (mine === run) await say(K.l[i][1]); };
const tone = (F, d = .13) => { const R = 22050, x = new Float32Array(R * (F.length * d + .35)); F.forEach((f, k) => { for (let i = 0, o = Math.round(k * d * R); i < R * .4 && o + i < x.length; i++) x[o + i] += Math.sin(2 * Math.PI * f * i / R) * Math.exp(-i / R * 9) * Math.min(1, i / 60) * .3; }); return wav(x, R); };
let T = null; const chime = k => { T ||= { ok: tone([659, 880]), no: tone([220, 196], .16), win: tone([523, 659, 784, 1047]), tick: tone([988], .05) }; ++run; stop(); return start(T[k]).catch(() => {}); };

// --- the path -----------------------------------------------------------
export async function render(k, i, step) {
  const v = $('#v-kids'); pause(); leave(); v.onpointerdown = v.onclick = unlock;
  try { K ||= await load('kids'); } catch { v.innerHTML = '<div class="wrap pg"><p>The lessons could not load. Check your connection and try again.</p></div>'; return; }
  if (UNITS[k] && +i >= 0 && +i < count(k)) return lesson(k, +i);
  const A = all(), nx = A.find(([a, b]) => !stars(a, b)) || A[0], sum = A.reduce((n, [a, b]) => n + stars(a, b), 0), c = nx[0] === 'l' ? K.l[nx[1]][0] : UNITS[nx[0]][0];
  v.innerHTML = `<div class="wrap kmap"><a class="kgo" href="#kids/${nx.join('/')}" style="--h:${HUE[1]}"><span class="kl" ${AR}>${nx[0] === 'l' ? c : form(nx[0] === 'w' ? 'h' : nx[0], nx[0] === 'w' ? 1 : groups(nx[0])[nx[1]][0], 0)}</span><span><b class="kt" ${AR}>مُعَلِّمُ القِرَاءَةِ وَالكِتَابَةِ</b><b>${sum ? 'Continue learning' : 'Start learning'}</b><small>${star(1)} <span class="num">${sum}</span></small></span><i>${PLAY}</i></a>
    ${Object.entries(UNITS).map(([k, [a, t, d]]) => `<section><h2><span ${AR}>${a}</span> <span>${t}</span></h2><p class="fine">${d}</p><div class="kgrid ${k === 'l' ? '' : 'big'}" dir="rtl">${Array.from({ length: count(k) }, (_, i) => `<a href="#kids/${k}/${i}" style="--h:${HUE[i % 7]}"${k === nx[0] && i === nx[1] ? ' class="nx1"' : ''} aria-label="${t} ${i + 1}"><b lang="ar">${k === 'l' ? K.l[i][0] : k === 'w' ? groups(k)[i].map(j => K.l[j][2]).join(' ') : groups(k)[i].map(j => form(k, j, 0)).join(' ')}</b><small>${[1, 2, 3].map(n => star(stars(k, i) >= n)).join('')}</small></a>`).join('')}</div></section>`).join('')}
    <p class="fine kby">Letters and vowels are read by Muhammad Farouq Al-Ra‘i, from the Qaida Nooraniyah on archive.org. Sounds are kept on this device after they are first heard.</p></div>`;
}
const star = on => `<svg class="st${on ? ' on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.500 2.900 6.200 6.700.8-5 4.600 1.300 6.700-5.900-3.300-5.900 3.300 1.300-6.700-5-4.600 6.700-.8z"/></svg>`;
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>', EAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
export const hush = () => { run++; stop(); }; // the azan is sounding
export function leave() { run++; at = null; stop(); document.body.classList.remove('kfull'); }

// --- a lesson -----------------------------------------------------------
function lesson(k, i) {
  const L = at = { k, i, n: 0, miss: 0 };
  L.steps = k === 'l' ? [meet, shapes, write, hearGame, pictureGame] : k === 'w' ? groups(k)[i].map(j => box => build(box, j)) : [...groups(k)[i].map(j => box => vowels(box, j)), vowelGame];
  document.body.classList.add('kfull');
  $('#v-kids').innerHTML = `<div class="kles" style="--h:${HUE[i % 7]}"><header><a class="kx" href="#kids" aria-label="Close">✕</a><div class="kbar">${L.steps.map(() => '<i></i>').join('')}</div></header><div class="kbox"></div><footer><button class="knext" aria-label="Next"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button></footer></div>`;
  $('.knext').onclick = () => { L.n++; go(); }; go();
}
function go() {
  const L = at, b = $('.kbox'); run++; stop(); if (L.n >= L.steps.length) return finish();
  $$('.kbar i').forEach((x, j) => x.className = j < L.n ? 'on' : j === L.n ? 'now' : '');
  $('.knext').classList.remove('go'); b.innerHTML = ''; b.className = 'kbox'; scrollTo(0, 0); L.steps[L.n](b);
}
const done = () => $('.knext')?.classList.add('go');
const here = L => at === L; // still on the same lesson after a wait
const speak = (html = '') => `<button class="kear" aria-label="Hear it">${EAR}</button>${html}`;

function meet(b) {
  const L = at, n = L.n, [c, w, p, en] = K.l[L.i];
  b.innerHTML = `<button class="kbig" ${AR}>${c}</button><button class="kword"><span class="pi">${p}</span><span class="kw" ${AR}>${w}</span><small>${en}</small></button>`;
  const hear = async () => { pop($('.kbig')); await name(L.i); }, w1 = async () => { pop($('.kword')); await word(L.i); };
  $('.kbig').onclick = hear; $('.kword').onclick = w1;
  (async () => { await hear(); const mine = run; await wait(500); if (!here(L) || L.n !== n || run !== mine) return; await w1(); if (here(L) && L.n === n) done(); })(); setTimeout(() => here(L) && L.n === n && done(), 6000);
}
const pop = e => { if (!e) return; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); };
const ALONE = 'ادذرزو';
function shapes(b) { // the letter at the start, middle and end of a word
  const L = at, c = K.l[L.i][0], z = '\u0640', no = ALONE.includes(c);
  const F = [[no ? c : c + z, 'Beginning'], [no ? z + c : z + c + z, 'Middle'], [z + c, 'End']];
  b.innerHTML = `<div class="kone" ${AR}>${c}</div><div class="kthree" dir="rtl">${F.map(([t, n]) => `<button class="kc"><b lang="ar">${t}</b><small>${n}</small></button>`).join('')}</div>`;
  $$('.kc').forEach(x => x.onclick = () => { pop(x); name(L.i); }); $('.kone').onclick = () => name(L.i);
  (async () => { for (const x of $$('.kc')) { await wait(450); if (!here(L) || !x.isConnected) return; pop(x); } await name(L.i); if (here(L) && b.contains($('.kc'))) done(); })();
}
function write(b) {
  const L = at, [c, , , , P, D, [fs, x, y]] = K.l[L.i]; let round = 0, s = 0, idx = 0, dots = 0, down = false, demo = 0;
  b.innerHTML = `<div class="kpad"><svg viewBox="0 0 300 300" ${AR}><defs><mask id="km" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="300"><text class="kg" font-size="${fs}" x="${x}" y="${y}" direction="ltr" fill="#fff" stroke="#fff" stroke-width="3">${c}</text></mask></defs>
    <text class="kg gh" font-size="${fs}" x="${x}" y="${y}" direction="ltr">${c}</text><g mask="url(#km)">${P.map(d => `<path class="ink" d="${d}"/>`).join('')}</g>${P.map(d => `<path class="gd" d="${d}"/>`).join('')}
    ${D.map(([a, z]) => `<circle class="dt" cx="${a}" cy="${z}" r="${D.length > 1 ? 12 : 16}"/>`).join('')}<circle class="sd" r="13"/><text class="pen" font-size="34">✏️</text></svg></div><div class="krow"><button class="kear" aria-label="Hear it">${EAR}</button><button class="kear" id="k-show" aria-label="Show me how">✏️</button></div>`;
  const svg = $('.kpad svg'), ink = $$('.ink', svg), gd = $$('.gd', svg), dt = $$('.dt', svg), sd = $('.sd', svg), pen = $('.pen', svg);
  const pts = ink.map(p => { const n = p.getTotalLength(), m = Math.ceil(n / 4), a = []; for (let j = 0; j <= m; j++) { const q = p.getPointAtLength(n * j / m); a.push([q.x, q.y]); } p.style.strokeDasharray = `${n} ${n + 40}`; p.dataset.n = n; return a; });
  const fill = (j, f) => { ink[j].style.strokeDashoffset = ink[j].dataset.n * (1 - f); ink[j].style.opacity = f ? 1 : 0; };
  const mark = () => {
    gd.forEach((g, j) => g.classList.toggle('on', j === s && round === 0)); dt.forEach((d, j) => { d.classList.toggle('on', j < dots); d.classList.toggle('call', s >= P.length && j === dots); });
    const q = s < P.length && pts[s][idx]; sd.style.display = q ? '' : 'none'; if (q) { sd.setAttribute('cx', q[0]); sd.setAttribute('cy', q[1]); }
  };
  const reset = () => { s = idx = dots = 0; P.forEach((_, j) => fill(j, 0)); mark(); };
  const show = async () => { // the pencil writes the letter once
    const mine = ++demo; reset(); pen.style.display = ''; const put = q => { pen.setAttribute('x', q[0] - 4); pen.setAttribute('y', q[1] + 2); };
    for (let j = 0; j < P.length; j++) { for (let t = 0; t < pts[j].length; t++) { if (mine !== demo || !svg.isConnected) return; put(pts[j][t]); fill(j, (t + 1) / pts[j].length); await wait(14); } await wait(200); }
    for (let j = 0; j < D.length; j++) { if (mine !== demo) return; put(D[j]); dots = j + 1; mark(); await wait(350); }
    await wait(600); if (mine === demo && svg.isConnected) { pen.style.display = 'none'; demo++; reset(); }
  };
  const end = () => { pen.style.display = 'none'; reset(); };
  const pos = e => { const m = svg.getScreenCTM(), q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return [q.x, q.y]; }, far = (a, q) => Math.hypot(a[0] - q[0], a[1] - q[1]);
  const move = q => {
    if (s >= P.length) return; const a = pts[s]; let best = -1;
    for (let j = idx; j < Math.min(a.length, idx + 14); j++) if (far(a[j], q) < 27 && (best < 0 || far(a[j], q) <= far(a[best], q) + 1)) best = j;
    if (best > idx) idx = best;
    if (idx >= a.length - 4) { fill(s, 1); s++; idx = 0; down = false; chime('tick'); if (s >= P.length && !D.length) win(); } else fill(s, idx / (a.length - 1));
    mark();
  };
  const win = async () => {
    svg.classList.add('won'); await chime('ok'); if (!here(L) || !svg.isConnected) return; await name(L.i); if (!here(L) || !svg.isConnected) return;
    if (round++) { done(); return; } done(); await wait(500); if (svg.isConnected) { svg.classList.remove('won'); reset(); }
  };
  svg.onpointerdown = e => {
    e.preventDefault(); if (pen.style.display !== 'none') { demo++; end(); } if (svg.classList.contains('won')) return; const q = pos(e);
    if (s >= P.length) { if (dots < D.length) { const j = D.findIndex((d, j) => !dt[j].classList.contains('on') && far(d, q) < 34); if (j >= 0) { dots++; mark(); if (dots === D.length) win(); else chime('tick'); } } return; }
    if (far(pts[s][idx], q) < 45) { down = true; try { svg.setPointerCapture(e.pointerId); } catch {} move(q); } else pop(sd);
  };
  svg.onpointermove = e => { if (down) for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) if (down) move(pos(x)); };
  svg.onpointerup = svg.onpointercancel = () => { down = false; };
  $('.kear').onclick = () => name(L.i); $('#k-show').onclick = () => { svg.classList.remove('won'); show(); }; show();
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
// One question after another: hear it, tap the answer. A wrong tap only asks again.
async function quiz(b, Q, cls = '') {
  const L = at, n = L.n;
  for (const q of Q) {
    b.innerHTML = `${q.top || speak()}<div class="kopts ${cls} o${q.o.length}" dir="rtl">${q.o.map((o, j) => `<button data-j="${j}" lang="ar">${o}</button>`).join('')}</div>`;
    const ask = () => { pop($('.kear') || $('.kask')); return q.ask(); }; if ($('.kear')) $('.kear').onclick = ask; if ($('.kask')) $('.kask').onclick = ask; ask();
    await new Promise(r => $$('.kopts button').forEach(x => x.onclick = async () => {
      if (+x.dataset.j === q.a) { $$('.kopts button').forEach(y => y.disabled = true); x.classList.add('yes'); await chime('ok'); if (here(L)) await q.right?.(); await wait(250); return r(); }
      L.miss++; x.classList.add('no'); x.disabled = true; await chime('no'); if (here(L) && x.isConnected && !$('.yes')) ask();
    }));
    if (!here(L) || L.n !== n) return;
  }
  L.n++; go();
}
const ALIKE = ['بتثني', 'جحخ', 'دذ', 'رزو', 'سش', 'صض', 'طظ', 'عغ', 'فقو', 'كل', 'مه', 'ال'];
function others(i, n) { // letters met so far, those that look alike first
  const c = K.l[i][0], near = ALIKE.filter(g => g.includes(c)).join(''), pool = K.l.map((_, j) => j).filter(j => j !== i && j <= Math.max(i, 4));
  return shuffle(pool).sort((x, y) => near.includes(K.l[y][0]) - near.includes(K.l[x][0])).slice(0, n);
}
function hearGame(b) {
  const L = at, Q = [L.i, ...shuffle(K.l.map((_, j) => j).filter(j => j < L.i)).slice(0, 2), L.i];
  while (Q.length < 4) Q.splice(1, 0, L.i);
  quiz(b, Q.map((i, t) => { const o = shuffle([i, ...others(i, t < 2 ? 2 : 3)]); return { o: o.map(j => K.l[j][0]), a: o.indexOf(i), ask: () => name(i) }; }));
}
function pictureGame(b) { // which picture begins with this letter?
  const L = at, i = L.i, o = shuffle([i, ...shuffle(K.l.map((_, j) => j).filter(j => j !== i)).slice(0, 2)]);
  quiz(b, [{ top: `<button class="kask" ${AR}>${K.l[i][0]}</button>`, o: o.map(j => `<span class="pi">${K.l[j][2]}</span>`), a: o.indexOf(i), ask: () => name(i), right: async () => { $('.yes')?.insertAdjacentHTML('beforeend', `<span class="kw">${K.l[i][1]}</span>`); await word(i); await wait(500); } }], 'pics');
}
function vowels(b, i) {
  const L = at, n = L.n, k = L.k, C = K.c[k][i];
  b.innerHTML = `<div class="kthree tall" dir="rtl">${[0, 1, 2].map(j => `<button class="kc"><b lang="ar">${form(k, i, j)}</b><small>${NAMES[k][j]}</small></button>`).join('')}</div>${speak()}`;
  const X = $$('.kc'), every = async () => { // all three, each card lighting up as it is said
    const mine = ++run; stop(); try { const u = await sound(C[0]); if (mine !== run) return; const p = start(u); let t = 0; X.forEach((x, j) => { setTimeout(() => mine === run && pop(x), t * 1000); t += C[j + 1][4]; }); await p; } catch { if (mine === run) await play(C[0], mine); }
  };
  X.forEach((x, j) => x.onclick = () => { pop(x); play(C[j + 1]); }); $('.kear').onclick = every;
  (async () => { await wait(250); if (!here(L) || L.n !== n) return; await every(); if (here(L) && L.n === n) done(); })();
}
function vowelGame(b) {
  const L = at, k = L.k, g = groups(k)[L.i], Q = [];
  for (const i of shuffle([...g, ...g]).slice(0, 6)) { let j; do j = Math.random() * 3 | 0; while (Q.at(-1)?.key === i + '-' + j); Q.push({ key: i + '-' + j, o: [0, 1, 2].map(z => form(k, i, z)), a: j, ask: () => play(K.c[k][i][j + 1]) }); }
  quiz(b, Q, 'vow');
}
// A word is split into its sounds; a letter that lengthens the vowel before it stays with it.
export function sounds(w) {
  const t = w.match(/[^\u064b-\u0652][\u064b-\u0652]*/g), o = [];
  for (const x of t) { const p = o.at(-1), v = p && p.at(-1); if (p && !/\u0651|[اوي]$/.test(p) && ((x === 'ا' && v === 'َ') || (x === 'و' && v === 'ُ') || (x === 'ي' && v === 'ِ'))) o[o.length - 1] += x; else if (p && /\u0651/.test(p) && x === 'ا') o[o.length - 1] += x; else o.push(x); }
  return o;
}
function clipOf(x) { // the teacher's recording of one sound
  const c = x[0].replace(/[أإآئؤء]/, 'ا'), i = K.l.findIndex(l => l[0] === c); if (i < 0) return null;
  if (/[اوي]$/.test(x) && x.length > 1) return K.c.m[i][{ ا: 1, و: 2, ي: 3 }[x.at(-1)]];
  const j = ['َ', 'ِ', 'ُ'].findIndex(m => x.includes(m)); return j < 0 ? null : K.c.h[i][j + 1];
}
function build(b, i) {
  const L = at, n = L.n, [, w, p, en] = K.l[i], P = sounds(w); let k = 0;
  let mix = shuffle(P); if (P.length > 1 && mix.join() === P.join()) mix = [...mix.slice(1), mix[0]];
  b.innerHTML = `<button class="kword top"><span class="pi">${p}</span><small>${en}</small></button><div class="kline" ${AR}><b class="kw"></b><i class="kw">${w}</i></div><div class="kopts tiles" dir="rtl">${mix.map((x, j) => `<button data-j="${j}" lang="ar">${x}</button>`).join('')}</div>`;
  $('.kword').onclick = () => { pop($('.kword')); word(i); };
  $$('.tiles button').forEach(x => x.onclick = async () => {
    if (mix[+x.dataset.j] !== P[k]) { L.miss++; pop(x); x.classList.add('no'); setTimeout(() => x.classList.remove('no'), 500); return chime('no'); }
    k++; x.disabled = true; x.classList.add('used'); $('.kline b').textContent = P.slice(0, k).join('') + (k < P.length && !/[اأإآؤءةدذرزو][\u064b-\u0652]*$/.test(P[k - 1]) ? '\u200d' : ''); const c = clipOf(P[k - 1]);
    if (k < P.length) return c ? play(c) : chime('tick');
    $('.kline').classList.add('won'); if (c) await play(c); if (!here(L) || L.n !== n) return; await chime('ok'); if (!here(L) || L.n !== n) return; await word(i); if (here(L) && L.n === n) done();
  });
  (async () => { await wait(250); if (here(L) && L.n === n && !k) word(i); })();
}
function finish() {
  const { k, i, miss } = at, n = miss < 2 ? 3 : miss < 5 ? 2 : 1, A = all(), j = A.findIndex(x => x[0] === k && x[1] === i), nx = A[j + 1];
  (S.kids ||= {})[k + i] = Math.max(n, stars(k, i)); save();
  $$('.kbar i').forEach(x => x.className = 'on');
  $('.kbox').className = 'kbox end'; $('.kbox').innerHTML = `<div class="conf" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<i style="--x:${Math.random() * 100}%;--d:${(Math.random() * .8).toFixed(2)}s;--r:${Math.random() * 360 | 0}deg;background:${HUE[i % 7]}"></i>`).join('')}</div><div class="kst">${[1, 2, 3].map(x => star(x <= n)).join('')}</div><b class="kw" ${AR}>مُمْتَاز!</b><p>Well done!</p><button class="kear" id="k-again" aria-label="Again">↻</button>`;
  $('#k-again').onclick = () => lesson(k, i); const b = $('.knext'); b.classList.add('go'); b.onclick = () => { location.hash = nx ? `kids/${nx.join('/')}` : 'kids'; };
  const L = at; (async () => { await chime('win'); if (here(L)) await say('ممتاز'); })();
}
