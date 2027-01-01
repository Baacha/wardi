import { $, $$, S, save, esc, icon, toast, buzz, overlay, openDialog, closeDialog, today } from './core.js';
import { dhikr } from './reward.js';
const AFTER = [['سُبْحَانَ اللَّهِ', 'SubhanAllah', 33], ['الْحَمْدُ لِلَّهِ', 'Alhamdulillah', 33], ['اللَّهُ أَكْبَرُ', 'Allahu akbar', 33], ['لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ', 'La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu, wa huwa ala kulli shay’in qadir', 1, 'La ilaha illallah']];
const MILES = [33, 66, 99, 100];
const mile = n => MILES.includes(n) || (n > 0 && n % 1000 === 0);
export const SETS = { after: ['After prayer', AFTER], subhan: ['SubhanAllah', [[...AFTER[0].slice(0, 2), 100]]], bihamd: ['Wa bihamdihi', [['سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', 'SubhanAllahi wa bihamdihi', 100]]], istighfar: ['Istighfar', [['أَسْتَغْفِرُ اللَّهَ', 'Astaghfirullah', 100]]], tahlil: ['Tahlil', [['لَا إِلَهَ إِلَّا اللَّهُ', 'La ilaha illallah', 100]]], salawat: ['Salawat', [['اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ', 'Allahumma salli ala Muhammad', 100]]], hawqala: ['Hawqala', [['لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', 'La hawla wa la quwwata illa billah', 100]]] };
const t = () => S.tasbih;
const steps = () => (t().set === 'after' ? AFTER : SETS[t().set]?.[1].map(([a, e]) => [a, e, t().goal])) || (t().custom[+t().set.slice(1)] ? [t().custom[+t().set.slice(1)]] : (t().set = 'after', AFTER));
function beads(n, goal) {
  const c = 33, on = goal && n >= goal ? 33 : n % 33 || (n ? 33 : 0); let s = '<circle cx="200" cy="190" r="160" class="cord"/>';
  for (let i = 0; i < c; i++) { const a = Math.PI / 2 + (i + 1) / (c + 1) * 2 * Math.PI; const big = i === 10 || i === 21; s += `<circle cx="${200 + 160 * Math.cos(a)}" cy="${190 + 160 * Math.sin(a)}" r="${big ? 9 : 13}" class="bead${i < on ? ' on' : ''}${i === on - 1 ? ' cur' : ''}"/>`; }
  return `<svg viewBox="0 0 400 420" aria-hidden="true">${s}<path d="M200 350v18" class="cord"/><rect x="191" y="340" width="18" height="30" rx="8" class="head"/><path d="M200 370l-12 42M200 370l-4 44M200 370l4 44M200 370l12 42" class="cord"/></svg>`;
}
export function render() {
  const st = steps(), x = t(); if (x.step >= st.length) x.step = 0;
  const [ar, en, goal] = st[x.step], day = x.days[today()] || 0;
  $('#v-tasbih').innerHTML = `<div class="wrap tas"><div class="scroll chips" role="tablist">${Object.entries(SETS).map(([k, v]) => `<button role="tab" data-set="${k}" aria-selected="${x.set === k}">${v[0]}</button>`).join('')}${x.custom.map((c, i) => `<button role="tab" data-set="c${i}" aria-selected="${x.set === 'c' + i}"><span data-raw>${esc(c[1] || c[0])}</span></button>`).join('')}<button id="t-add">Add your own</button></div>
  <div class="tgrid"><div class="twho"><h1 class="ar${ar.length > 50 ? ' long' : ''}" lang="ar" dir="rtl">${esc(ar)}</h1><p class="tl">${esc(en)}</p>
    ${st.length === 1 && x.set[0] !== 'c' ? `<div class="goals" role="group" aria-label="Count to">${[33, 100, 1000].map(g => `<button data-goal="${g}" aria-pressed="${goal === g}">${g.toLocaleString()}</button>`).join('')}</div>` : ''}
    ${st.length > 1 ? `<ol class="steps">${st.map((s, i) => `<li class="${i < x.step ? 'done' : i === x.step ? 'cur' : ''}">${s[3] || s[1]}<b>${s[2]}</b></li>`).join('')}</ol>` : ''}</div>
  <div class="hp"><button id="t-tap" aria-label="Count one">${beads(x.n, goal)}<span class="big num" id="t-n">${x.n}</span><span class="of">${goal ? `of ${goal}` : 'no limit'}</span></button></div>
  <div class="tside"><p class="tot"><b class="num" id="t-day">${day}</b> counted today</p><div class="row"><button id="t-undo">${icon('undo')}Undo</button><button id="t-reset">Start again</button>${x.set[0] === 'c' && /\d/.test(x.set) ? '<button id="t-del">Delete this one</button>' : ''}</div><a class="btn quiet" href="#settings/tasbih">${icon('settings')}Tasbih settings</a></div></div></div>`;
  $('#t-tap').onclick = count; overlay($('#t-tap'), S.buzz || (x.mv && marks()));
  $('#t-undo').onclick = undo;
  $('#t-reset').onclick = () => { x.n = x.step = 0; save(); render(); };
  $$('[data-goal]').forEach(b => b.onclick = () => { x.goal = +b.dataset.goal; if (x.n >= x.goal) x.n = 0; save(); render(); });
  $('#t-add').onclick = add;
  $('#t-del')?.addEventListener('click', () => { x.custom.splice(+x.set.slice(1), 1); x.set = 'after'; x.n = x.step = 0; save(); render(); });
  $$('[data-set]').forEach(b => b.onclick = () => { if (x.set === b.dataset.set) return; x.set = b.dataset.set; x.n = x.step = 0; save(); render(); });
  $('.chips [aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function marks() { // whether the next press completes a set or reaches a milestone
  const st = steps(), x = t(); let { n, step } = x;
  if (st[step][2] && n >= st[step][2]) { n = 0; step = (step + 1) % st.length; }
  n++; return !!mile(st.slice(0, step).reduce((a, c) => a + c[2], 0) + n) || (st[step][2] !== 0 && n >= st[step][2]);
}
export function count() {
  const st = steps(), x = t(), g = st[x.step][2];
  if (g && x.n >= g) { x.n = 0; x.step = (x.step + 1) % st.length; }
  x.n++; const d = today(); x.days[d] = (x.days[d] || 0) + 1; dhikr(st[x.step][0]);
  for (const k of Object.keys(x.days).sort().slice(0, -60)) delete x.days[k];
  const done = g !== 0 && x.n >= st[x.step][2], total = st.slice(0, x.step).reduce((a, c) => a + c[2], 0) + x.n, hit = mile(total);
  if (hit || done) { if (x.mv) buzz([120, 60, 120], true); else buzz(18); if (x.ms) bell(total === 100 || total % 1000 === 0 || (done && x.step === st.length - 1)); } else buzz(18);
  if (done && x.step === st.length - 1) toast(st.length > 1 ? 'All 100 complete' : 'Complete. Tap to begin again.');
  if (done && x.step < st.length - 1) { x.step++; x.n = 0; }
  save(); const f = document.activeElement?.id === 't-tap', sc = $('.chips')?.scrollLeft; render(); if (sc != null) $('.chips').scrollLeft = sc; if (f) $('#t-tap').focus({ preventScroll: true });
  if (hit || done) $('#t-tap').classList.add('mile');
}
function undo() {
  const x = t(), st = steps(), d = today();
  if (!x.n && x.step) { x.step--; x.n = st[x.step][2]; }
  if (!x.n) return; x.n--; if (x.days[d]) { x.days[d]--; dhikr(st[x.step][0], -1); } save(); render();
}
export function add(after) {
  const d = openDialog('Add your own dhikr', `<form id="t-form"><label for="t-a">Words</label><input id="t-a" dir="auto" required maxlength="120"><label for="t-g">Count to (0 for no limit)</label><input id="t-g" type="number" inputmode="numeric" min="0" max="100000" value="100"><button class="primary wide">Add</button></form>`);
  $('#t-form', d).onsubmit = e => { e.preventDefault(); const w = $('#t-a').value.trim(); if (!w) return; t().custom.push([w, '', Math.max(0, parseInt($('#t-g').value) || 0)]); t().set = 'c' + (t().custom.length - 1); t().n = t().step = 0; save(); closeDialog(); render(); if (typeof after === 'function') after(); };
}

// A short bell at 33, 66 and 99; a longer rising one when the hundred or the thousand is complete.
let ctx;
export function bell(full) {
  try {
    const A = navigator.audioSession; if (A && t().loud) { A.type = 'playback'; setTimeout(() => { A.type = 'auto'; }, 2200); }
    ctx ??= new (window.AudioContext || webkitAudioContext)(); ctx.resume();
    (full ? [523, 659, 784, 1047] : [784, 1047]).forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + .02 + i * .16; o.frequency.value = f; o.connect(g).connect(ctx.destination); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.3, at + .015); g.gain.exponentialRampToValueAtTime(.001, at + .9); o.start(at); o.stop(at + 1); });
  } catch {}
}
