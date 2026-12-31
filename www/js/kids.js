// Arabic for children, in the order of the Baghdadi primer: each letter is heard, seen in a word, written with a
// finger and found in a game; then every mark from fatha to the sun lam, with words, and last sentences. Nothing needs reading: sound and movement lead.
import { $, $$, S, save, load, icon, toast, EMBED, NATIVE, DROID, SILENCE } from './core.js';
import { pause } from './quran.js';
let K = null, at = null, run = 0; // run: a new screen or sound cancels what the last one was still doing
const AR = 'lang="ar" dir="rtl"', wait = ms => new Promise(r => setTimeout(r, ms));
const HUE = ['#e2574c', '#f08a24', '#d6a128', '#3a9d5d', '#1f8fd0', '#6a63c9', '#c4549a'];
const FA = 'َ', KA = 'ِ', DA = 'ُ', hz = (i, k) => i ? K.l[i][0] : k ? 'إ' : 'أ', H = i => K.c.h[i], T3 = i => K.c.t[i], M3 = i => K.c.m[i];
// kind one: a card for each letter; many: a few cards for one letter; words; lam. snd gives clips, or text for the phone's voice.
const one = (k, f, snd, other) => ({ kind: 'one', form: f, snd, other, k });
const UNITS = {
  l: { a: 'الحُرُوف', t: 'Letters', d: 'Hear, write and find each letter' },
  fa: { a: 'الفَتْحَة', t: 'Fatha', ...one(0, i => hz(i) + FA, i => [H(i)[1]], i => hz(i, 1) + KA), w: 'كَتَبَ✍️He wrote|أَكَلَ🍽️He ate|جَلَسَ🪑He sat|فَتَحَ🔓He opened|ذَهَبَ🚶He went|دَرَسَ📚He studied|سَجَدَ🕌He prostrated|خَرَجَ🚪He went out' },
  ka: { a: 'الكَسْرَة', t: 'Kasra', ...one(1, i => hz(i, 1) + KA, i => [H(i)[2]], i => hz(i) + FA), w: 'شَرِبَ🥤He drank|لَعِبَ⚽He played|ضَحِكَ😄He laughed|سَمِعَ👂He heard|حَفِظَ🧠He memorised|رَكِبَ🚲He rode|فَرِحَ😊He was happy|لَبِسَ👕He wore' },
  da: { a: 'الضَّمَّة', t: 'Damma', ...one(2, i => hz(i) + DA, i => [H(i)[3]], i => hz(i, 1) + KA), w: 'كُتِبَ📝It was written|فُتِحَ🔓It was opened|أُكِلَ🍽️It was eaten|خُلِقَ🌍It was created|وُلِدَ👶He was born|جُمِعَ🧺It was gathered|كَبُرَ🌳It grew|بَعُدَ🔭It was far' },
  ha: { a: 'الحَرَكَاتُ الثَّلَاث', t: 'The three vowels', kind: 'many', cards: i => [[hz(i) + FA, 'fatha', [H(i)[1]]], [hz(i, 1) + KA, 'kasra', [H(i)[2]]], [hz(i) + DA, 'damma', [H(i)[3]]]], all: i => H(i)[0] },
  tf: { a: 'تَنْوِينُ الفَتْح', t: 'Tanween with fatha', ...one(0, i => i ? hz(i) + 'ًا' : 'أً', i => [T3(i)[1]], i => hz(i, 1) + 'ٍ'), w: 'قَلَمًا✏️Pen|وَلَدًا👦Boy|جَمَلًا🐫Camel|قَمَرًا🌙Moon|أَسَدًا🦁Lion|لَبَنًا🥛Milk|عِنَبًا🍇Grapes|سَمَكًا🐟Fish' },
  tk: { a: 'تَنْوِينُ الكَسْر', t: 'Tanween with kasra', ...one(1, i => hz(i, 1) + 'ٍ', i => [T3(i)[2]], i => hz(i) + 'ٌ'), w: 'قَلَمٍ✏️Pen|وَلَدٍ👦Boy|جَمَلٍ🐫Camel|قَمَرٍ🌙Moon|أَسَدٍ🦁Lion|لَبَنٍ🥛Milk|عِنَبٍ🍇Grapes|سَمَكٍ🐟Fish' },
  td: { a: 'تَنْوِينُ الضَّمّ', t: 'Tanween with damma', ...one(2, i => hz(i) + 'ٌ', i => [T3(i)[3]], i => hz(i, 1) + 'ٍ'), w: 'قَلَمٌ✏️Pen|وَلَدٌ👦Boy|جَمَلٌ🐫Camel|قَمَرٌ🌙Moon|أَسَدٌ🦁Lion|لَبَنٌ🥛Milk|عِنَبٌ🍇Grapes|سَمَكٌ🐟Fish' },
  su: { a: 'السُّكُون', t: 'Sukoon', kind: 'many', from: 1, cards: i => [['أَ', 'fatha'], ['إِ', 'kasra'], ['أُ', 'damma']].map(([x, n], j) => { const t = x + K.l[i][0] + 'ْ'; return [t, n, [K.c.s[i] ? K.c.s[i][j + 1] : t]]; }), all: i => K.c.s[i] && K.c.s[i][0], w: 'شَمْسٌ☀️The sun|قَلْبٌ❤️Heart|بَحْرٌ🌊Sea|بِنْتٌ👧Girl|نَجْمٌ⭐Star|خُبْزٌ🍞Bread|تَمْرٌ🌴Dates|فَجْرٌ🌅Dawn' },
  ma: { a: 'المَدُّ بِالأَلِف', t: 'Long vowel with alif', ...one(0, i => i ? hz(i) + 'َا' : 'آ', i => [M3(i)[1]], i => i ? hz(i) + 'ِي' : 'إِي'), w: 'كِتَابٌ📖Book|بَابٌ🚪Door|نَارٌ🔥Fire|حِصَانٌ🐴Horse|غَزَالٌ🦌Gazelle|جِدَارٌ🧱Wall|قِطَارٌ🚂Train|سَلَامٌ🤝Peace' },
  mw: { a: 'المَدُّ بِالوَاو', t: 'Long vowel with waw', ...one(2, i => hz(i) + 'ُو', i => [M3(i)[2]], i => i ? hz(i) + 'َا' : 'آ'), w: 'حُوتٌ🐋Whale|نُورٌ💡A light|سُوقٌ🏪Market|خَرُوفٌ🐑Sheep|ثُومٌ🧄Garlic|صَابُونٌ🧼Soap|صَارُوخٌ🚀Rocket|عُيُونٌ👀Eyes' },
  my: { a: 'المَدُّ بِاليَاء', t: 'Long vowel with ya', ...one(1, i => hz(i, 1) + 'ِي', i => [M3(i)[3]], i => hz(i) + 'ُو'), w: 'فِيلٌ🐘Elephant|دِيكٌ🐓Rooster|حَلِيبٌ🥛Milk|طَرِيقٌ🛣️Road|قَمِيصٌ👕Shirt|سَرِيرٌ🛏️Bed|مَرِيضٌ🤒Ill|كَبِيرٌ🐘Big' },
  ln: { a: 'حَرْفَا اللِّين', t: 'Soft waw and ya', kind: 'many', cards: i => [[hz(i) + 'َوْ', 'with waw', [K.c.w[i][0]]], [hz(i) + 'َيْ', 'with ya', [K.c.w[i][1]]]], w: 'بَيْتٌ🏠House|عَيْنٌ👁️Eye|لَيْلٌ🌃Night|مَوْزٌ🍌Banana|خَوْخٌ🍑Peach|ثَوْبٌ👗Dress|صَيْفٌ🏖️Summer|خَيْلٌ🐎Horses' },
  ta: { a: 'التَّاءُ المَرْبُوطَة', t: 'Ta marbuta', d: 'the round ta at the end of a word', kind: 'words', w: 'سَمَكَةٌ🐟Fish|شَجَرَةٌ🌳Tree|وَرْدَةٌ🌹Rose|بَقَرَةٌ🐄Cow|نَحْلَةٌ🐝Bee|زَهْرَةٌ🌸Flower|زَرَافَةٌ🦒Giraffe|مَدْرَسَةٌ🏫School' },
  sh: { a: 'الشَّدَّة', t: 'Shadda', d: 'the letter is said twice', kind: 'many', from: 1, cards: i => [[FA, 'fatha'], [KA, 'kasra'], [DA, 'damma']].map(([m, n], j) => { const t = 'أَ' + K.l[i][0] + 'ّ' + m; return [t, n, K.c.s[i] ? [K.c.s[i][1], H(i)[j + 1]] : [t]]; }), w: 'بَطَّةٌ🦆Duck|قِطَّةٌ🐈Cat|تُفَّاحَةٌ🍎Apple|سَيَّارَةٌ🚗Car|دَرَّاجَةٌ🚲Bicycle|سُلَّمٌ🪜Ladder|جَدَّةٌ👵Grandmother|حَمَّامٌ🛁Bathroom' },
  st: { a: 'الشَّدَّةُ مَعَ التَّنْوِين', t: 'Shadda with tanween', kind: 'many', from: 1, cards: i => [['ًا', 'two fathas'], ['ٍ', 'two kasras'], ['ٌ', 'two dammas']].map(([m, n], j) => { const t = 'أَ' + K.l[i][0] + 'ّ' + m; return [t, n, K.c.s[i] ? [K.c.s[i][1], T3(i)[j + 1]] : [t]]; }), w: 'جَدٌّ👴Grandfather|أُمٌّ👩‍👦Mother|حُبٌّ❤️Love|دُبٌّ🐻Bear|خَطٌّ✒️Handwriting|ظِلٌّ⛱️Shade|عُشٌّ🪺Nest|حَجٌّ🕋Hajj' },
  qm: { a: 'اللَّامُ القَمَرِيَّة', t: 'Moon lam', d: 'the lam of al is heard', kind: 'lam', w: 'أَسَد🦁Lion|بَيْت🏠House|غَزَال🦌Gazelle|حِصَان🐴Horse|جَمَل🐫Camel|كِتَاب📖Book|وَرْدَة🌹Rose|خُبْز🍞Bread|فِيل🐘Elephant|عِنَب🍇Grapes|قَمَر🌙Moon|يَد✋Hand|مَسْجِد🕌Mosque|هَدِيَّة🎁Gift' },
  sm: { a: 'اللَّامُ الشَّمْسِيَّة', t: 'Sun lam', d: 'the lam is silent and the next letter is doubled', kind: 'lam', sun: 1, w: 'تُفَّاحَة🍎Apple|ثَعْلَب🦊Fox|دَجَاجَة🐔Hen|ذِئْب🐺Wolf|رَجُل👨Man|زَرَافَة🦒Giraffe|سَمَكَة🐟Fish|شَمْس☀️The sun|صَارُوخ🚀Rocket|ضِفْدَع🐸Frog|طَائِرَة✈️Aeroplane|ظَرْف✉️Envelope|لَيْمُون🍋Lemon|نَحْلَة🐝Bee' },
  jm: { a: 'الجُمَل', t: 'Sentences', d: 'Read whole sentences', kind: 'words', w: 'أَكَلَ الوَلَدُ التُّفَّاحَةَ👦🍎The boy ate the apple|شَرِبَ الجَمَلُ المَاءَ🐫💧The camel drank the water|القِطَّةُ فِي البَيْتِ🐈🏠The cat is in the house|السَّمَكَةُ فِي البَحْرِ🐟🌊The fish is in the sea|جَلَسَ الوَلَدُ فِي المَسْجِدِ👦🕌The boy sat in the mosque|كَتَبَ المُعَلِّمُ الدَّرْسَ👨‍🏫✍️The teacher wrote the lesson|القَمَرُ فِي السَّمَاءِ🌙✨The moon is in the sky|فَتَحَتِ البِنْتُ البَابَ👧🚪The girl opened the door' }
};
for (const u of Object.values(UNITS)) if (typeof u.w === 'string') u.w = u.w.split('|').map(x => /^([\u0600-\u06ff ]+)(\P{L}+)(.+)$/u.exec(x).slice(1));
const al = ([w], sun) => sun ? 'ال' + w[0] + 'ّ' + w.slice(1) + DA : 'الْ' + w + DA; // with the article
const cut = (a, n) => { const g = []; for (let i = 0; i < a.length; i += n) g.push(a.slice(i, i + n)); return g; };
const PARTS = {};
const parts = k => PARTS[k] ??= (() => { // the short lessons inside one lesson of the book
  const u = UNITS[k], L = Array.from({ length: 28 }, (_, i) => i).slice(u.from || 0); if (k === 'l') return L.map(i => ({ i }));
  const g = u.kind === 'one' ? cut(L, 7).map(g => ({ g })) : u.kind === 'many' ? cut(L, 4).map(g => ({ g })) : [];
  return u.kind === 'lam' ? [[0, 4], [4, 8], [8, 11], [11, 14]].map(([a, b]) => ({ m: u.w.slice(a, b) })) : [...g, ...(u.w ? cut(u.w, 4).map(w => ({ w })) : [])];
})();
const count = k => parts(k).length;
const face = (k, p) => p.w ? p.w.map(x => x[1]).slice(0, k === 'jm' ? 2 : 4).join(' ') : p.m ? p.m.map(x => x[1]).join(' ') : UNITS[k].kind === 'one' ? p.g.slice(0, 4).map(UNITS[k].form).join(' ') : p.g.map(i => UNITS[k].cards(i)[0][0]).slice(0, 3).join(' ');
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
const stop = () => { au.pause(); if (DROID) NATIVE.Phone.hush().catch(() => {}); try { speechSynthesis.cancel(); } catch {} };
async function start(url) { // resolves when it has finished
  au.src = url; await au.play();
  await new Promise(r => { au.onended = au.onerror = r; setTimeout(r, 7000); });
}
async function play(list, mine = ++run) {
  stop();
  try { for (const c of list) { if (mine !== run) return; if (typeof c === 'string') { await wait(60); await say(c); } else { const u = await sound(c); if (mine === run) await start(u); } } }
  catch (e) { if (mine === run && e.name !== 'NotAllowedError' && !told) { told = true; toast('Connect to the internet to hear the teacher'); setTimeout(() => told = false, 15e3); } }
}
async function name(i) { // the teacher when online, a recording kept in the app otherwise
  const mine = ++run; stop();
  try { const u = await sound(K.c.n[i]); if (mine === run) await start(u); }
  catch { if (mine === run) await start(`audio/letters/0${K.l[i][0].codePointAt(0).toString(16)}.mp3`).catch(() => {}); }
}
let voice = null, mute = false;
const voices = () => { try { const v = speechSynthesis.getVoices().filter(v => /^ar/i.test(v.lang)); voice = v.find(x => /ar[-_]SA/i.test(x.lang)) || v[0] || null; } catch {} };
voices(); try { speechSynthesis.addEventListener('voiceschanged', voices); } catch {}
const say = t => new Promise(r => { // whole words are spoken by the phone's own Arabic voice
  if (DROID) { setTimeout(r, 6000); return NATIVE.Phone.speak({ text: t, rate: .7 }).then(r, e => { if (e?.code === 'NOVOICE' && !mute) { mute = true; toast('To hear the words, add the Arabic voice in your phone’s text-to-speech settings'); } r(); }); }
  if (!voice) return r();
  const u = new SpeechSynthesisUtterance(t); u.voice = voice; u.lang = voice.lang; u.rate = .7; u.onend = u.onerror = r; setTimeout(r, 5000); speechSynthesis.speak(u);
});
const word = i => play([K.l[i][1]]);
const tone = (F, d = .13) => { const R = 22050, x = new Float32Array(R * (F.length * d + .35)); F.forEach((f, k) => { for (let i = 0, o = Math.round(k * d * R); i < R * .4 && o + i < x.length; i++) x[o + i] += Math.sin(2 * Math.PI * f * i / R) * Math.exp(-i / R * 9) * Math.min(1, i / 60) * .3; }); return wav(x, R); };
let T = null; const chime = k => { T ||= { ok: tone([659, 880]), no: tone([220, 196], .16), win: tone([523, 659, 784, 1047]), tick: tone([988], .05) }; ++run; stop(); return start(T[k]).catch(() => {}); };

// --- the path -----------------------------------------------------------
export async function render(k, i, step) {
  const v = $('#v-kids'); pause(); leave(); v.onpointerdown = v.onclick = unlock;
  try { K ||= await load('kids'); } catch { v.innerHTML = '<div class="wrap pg"><p>The lessons could not load. Check your connection and try again.</p></div>'; return; }
  if (UNITS[k] && +i >= 0 && +i < count(k)) return lesson(k, +i);
  const A = all(), nx = A.find(([a, b]) => !stars(a, b)) || A[0], sum = A.reduce((n, [a, b]) => n + stars(a, b), 0), u = nx[0];
  v.innerHTML = `<div class="wrap kmap"><a class="kgo" href="#kids/${nx.join('/')}" style="--h:${HUE[1]}"><span class="kl" ${AR}>${u === 'l' ? K.l[nx[1]][0] : UNITS[u].kind === 'one' ? UNITS[u].form(1) : UNITS[u].kind === 'many' ? UNITS[u].cards(1)[0][0] : UNITS[u].w[0][1]}</span><span><b class="kt" ${AR}>القِرَاءَةُ العَرَبِيَّةُ بِالطَّرِيقَةِ البَغْدَادِيَّة</b><b>${sum ? 'Continue learning' : 'Start learning'}</b><small>${star(1)} <span class="num">${sum}</span></small></span><i>${PLAY}</i></a>
    ${Object.entries(UNITS).map(([k, { a, t, d }], n) => { const c = count(k), got = Array.from({ length: c }, (_, i) => stars(k, i)).filter(Boolean).length; return `<details data-u="${k}"${k === u ? ' open' : ''}><summary style="--h:${HUE[n % 7]}"><i class="num">${got === c ? '✓' : n + 1}</i><span><b ${AR}>${a}</b><small>${t}</small></span><small class="num">${got}/${c}</small></summary>${d ? `<p class="fine">${d}</p>` : ''}<div class="kgrid ${k === 'l' ? '' : 'big'}" dir="rtl">${parts(k).map((p, i) => `<a href="#kids/${k}/${i}" style="--h:${HUE[i % 7]}"${k === u && i === nx[1] ? ' class="nx1"' : ''} aria-label="${t} ${i + 1}"><b lang="ar">${k === 'l' ? K.l[i][0] : face(k, p)}</b><small>${[1, 2, 3].map(n => star(stars(k, i) >= n)).join('')}</small></a>`).join('')}</div></details>`; }).join('')}
    <p class="fine kby">Letters and vowels are read by Muhammad Farouq Al-Ra‘i, from the Qaida Nooraniyah on archive.org. Sounds are kept on this device after they are first heard.</p></div>`;
}
const star = on => `<svg class="st${on ? ' on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.500 2.900 6.200 6.700.8-5 4.600 1.300 6.700-5.900-3.300-5.900 3.300 1.300-6.700-5-4.600 6.700-.8z"/></svg>`;
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>', EAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
export const hush = () => { run++; stop(); }; // the azan is sounding
export function leave() { run++; at = null; stop(); document.body.classList.remove('kfull'); }

// --- a lesson -----------------------------------------------------------
function lesson(k, i) {
  const L = at = { k, i, n: 0, miss: 0 };
  const p = parts(k)[i], u = UNITS[k]; L.p = p;
  L.steps = k === 'l' ? [meet, shapes, write, hearGame, pictureGame] : p.w ? p.w.map(w => b => build(b, w)) : p.m ? [...p.m.map(w => b => lamCard(b, w)), lamGame]
    : u.kind === 'one' ? [b => cards(b, p.g.slice(0, 4).map(i => [u.form(i), '', u.snd(i)])), ...(p.g.length > 4 ? [b => cards(b, p.g.slice(4).map(i => [u.form(i), '', u.snd(i)]))] : []), oneGame] : [...p.g.map(i => b => cards(b, u.cards(i), u.all && u.all(i))), manyGame];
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
function cards(b, C, whole) { // C: [text, label, sound]; whole: one recording that says them all
  const L = at, n = L.n;
  b.innerHTML = `<div class="kthree tall c${C.length}" dir="rtl">${C.map(([t, l]) => `<button class="kc"><b lang="ar">${t}</b>${l ? `<small>${l}</small>` : ''}</button>`).join('')}</div>${speak()}`;
  const X = $$('.kc'), every = async () => { // each card lights up as it is said
    const mine = ++run; stop();
    if (whole) try { const u = await sound(whole); if (mine !== run) return; let t = 0; C.forEach((c, j) => { setTimeout(() => mine === run && pop(X[j]), t * 1000); t += c[2][0][4]; }); return await start(u); } catch {}
    for (let j = 0; j < C.length; j++) { if (mine !== run || !X[j].isConnected) return; pop(X[j]); await play(C[j][2], mine); await wait(200); }
  };
  X.forEach((x, j) => x.onclick = () => { pop(x); play(C[j][2]); }); $('.kear').onclick = every;
  (async () => { await wait(250); if (!here(L) || L.n !== n) return; await every(); if (here(L) && L.n === n) done(); })(); setTimeout(() => here(L) && L.n === n && done(), 9000);
}
function oneGame(b) {
  const L = at, u = UNITS[L.k], g = L.p.g;
  quiz(b, shuffle(g).slice(0, 5).map((i, t) => { // other letters, and the same letter with another mark
    const o = shuffle([u.form(i), ...shuffle(g.filter(j => j !== i)).slice(0, t < 2 ? 2 : 1).map(j => u.form(j)), ...(t < 2 ? [] : [u.other(i)])]);
    return { o, a: o.indexOf(u.form(i)), ask: () => play(u.snd(i)) };
  }), 'vow');
}
function manyGame(b) {
  const L = at, u = UNITS[L.k], g = L.p.g, Q = [];
  for (const i of shuffle([...g, ...g]).slice(0, 6)) {
    const C = u.cards(i); let j; do j = Math.random() * C.length | 0; while (Q.at(-1)?.key === i + '-' + j);
    const X = C.length > 2 ? C : shuffle([...C, u.cards(g.find(z => z !== i))[j]]), o = X.map(c => c[0]);
    Q.push({ key: i + '-' + j, o, a: o.indexOf(C[j][0]), ask: () => play(C[j][2]) });
  }
  quiz(b, Q, 'vow');
}
function lamCard(b, w) { // al + word, then the two together
  const L = at, n = L.n, sun = UNITS[L.k].sun, t = al(w, sun);
  b.innerHTML = `<button class="kword"><span class="pi">${w[1]}</span><span class="kw big" ${AR}>${t}</span><small>${w[2]}</small></button><p class="klam" ${AR}><span>${sun ? '☀️' : '🌙'}</span> ${sun ? 'ال' : 'الْ'} + ${w[0]}</p>${speak()}`;
  const go1 = async () => { pop($('.kword')); await play([w[0], t]); }; $('.kword').onclick = $('.kear').onclick = go1;
  (async () => { await wait(250); if (!here(L) || L.n !== n) return; await go1(); if (here(L) && L.n === n) done(); })(); setTimeout(() => here(L) && L.n === n && done(), 6000);
}
function lamGame(b) { // moon or sun?
  const L = at, sun = UNITS[L.k].sun, mix = sun ? shuffle([...L.p.m.map(w => [w, 1]), ...shuffle(UNITS.qm.w).slice(0, 3).map(w => [w, 0])]) : L.p.m.map(w => [w, 0]);
  quiz(b, sun ? mix.map(([w, s]) => ({ top: `<button class="kask kw" ${AR}>${al(w, s)}</button>`, o: ['<span class="pi">🌙</span><span class="kw">قَمَرِيَّة</span>', '<span class="pi">☀️</span><span class="kw">شَمْسِيَّة</span>'], a: s, ask: () => play([al(w, s)]) }))
    : mix.map(([w]) => { const o = shuffle([w, ...shuffle(UNITS.qm.w.filter(x => x !== w)).slice(0, 2)]); return { top: `<button class="kask kw" ${AR}>${al(w)}</button>`, o: o.map(x => `<span class="pi">${x[1]}</span>`), a: o.indexOf(w), ask: () => play([al(w)]) }; }), 'pics');
}
// A word is split into its sounds; a letter that lengthens the vowel before it stays with it.
export function sounds(w) {
  if (w.includes(' ')) return w.split(' ');
  const o = [];
  for (const x of w.match(/[^\u064b-\u0652][\u064b-\u0652]*/g)) {
    const p = o.at(-1) || '', one = /^[^\u064b-\u0652][\u064b-\u0652]+$/.test(p), has = m => p.includes(m); // one: a letter with its own mark
    if (one && ((x === 'ا' && (has(FA) || has('ً'))) || (x === 'و' && has(DA)) || (x === 'ي' && has(KA)) || (/^[وي]ْ$/.test(x) && has(FA)))) o[o.length - 1] += x; else o.push(x);
  }
  return o;
}
function clipOf(x) { // the teacher's recording of one sound
  const c = x[0].replace(/[أإآئؤء]/, 'ا').replace('ة', 'ت'), i = K.l.findIndex(l => l[0] === c), pick = (m, a) => { const j = m.findIndex(y => x.includes(y)); return j < 0 ? null : a[j + 1]; }; if (i < 0 || x.includes(' ')) return null;
  return pick(['ً', 'ٍ', 'ٌ'], K.c.t[i]) || (/وْ$/.test(x) && x.length > 2 ? K.c.w[i][0] : /يْ$/.test(x) && x.length > 2 ? K.c.w[i][1] : /[اوي]$/.test(x) && x.length > 1 ? K.c.m[i][{ ا: 1, و: 2, ي: 3 }[x.at(-1)]] : pick([FA, KA, DA], K.c.h[i]));
}
function build(b, [w, p, en]) {
  const L = at, n = L.n, P = sounds(w), long = w.includes(' '), sp = long ? ' ' : ''; let k = 0;
  let mix = shuffle(P); if (P.length > 1 && mix.join() === P.join()) mix = [...mix.slice(1), mix[0]];
  b.innerHTML = `<button class="kword top"><span class="pi">${p}</span><small>${en}</small></button><div class="kline${long ? ' long' : ''}" ${AR}><b class="kw"></b><i class="kw">${w}</i></div><div class="kopts tiles${long ? ' long' : ''}" dir="rtl">${mix.map((x, j) => `<button data-j="${j}" lang="ar">${x}</button>`).join('')}</div>`;
  $('.kword').onclick = () => { pop($('.kword')); play([w]); };
  $$('.tiles button').forEach(x => x.onclick = async () => {
    if (mix[+x.dataset.j] !== P[k]) { L.miss++; pop(x); x.classList.add('no'); setTimeout(() => x.classList.remove('no'), 500); return chime('no'); }
    k++; x.disabled = true; x.classList.add('used'); $('.kline b').textContent = P.slice(0, k).join(sp) + (!long && k < P.length && !/[اأإآؤءةدذرزو][\u064b-\u0652]*$/.test(P[k - 1]) ? '\u200d' : ''); const c = long ? P[k - 1] : clipOf(P[k - 1]);
    if (k < P.length) return c ? play([c]) : chime('tick');
    $('.kline').classList.add('won'); if (c) await play([c]); if (!here(L) || L.n !== n) return; await chime('ok'); if (!here(L) || L.n !== n) return; await play([w]); if (here(L) && L.n === n) done();
  });
  (async () => { await wait(250); if (here(L) && L.n === n && !k) play([w]); })();
}
function finish() {
  const { k, i, miss } = at, n = miss < 2 ? 3 : miss < 5 ? 2 : 1, A = all(), j = A.findIndex(x => x[0] === k && x[1] === i), nx = A[j + 1];
  (S.kids ||= {})[k + i] = Math.max(n, stars(k, i)); save();
  $$('.kbar i').forEach(x => x.className = 'on');
  $('.kbox').className = 'kbox end'; $('.kbox').innerHTML = `<div class="conf" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<i style="--x:${Math.random() * 100}%;--d:${(Math.random() * .8).toFixed(2)}s;--r:${Math.random() * 360 | 0}deg;background:${HUE[i % 7]}"></i>`).join('')}</div><div class="kst">${[1, 2, 3].map(x => star(x <= n)).join('')}</div><b class="kw" ${AR}>مُمْتَاز!</b><p>Well done!</p><button class="kear" id="k-again" aria-label="Again">↻</button>`;
  $('#k-again').onclick = () => lesson(k, i); const b = $('.knext'); b.classList.add('go'); b.onclick = () => { location.hash = nx ? `kids/${nx.join('/')}` : 'kids'; };
  const L = at; (async () => { await chime('win'); if (here(L)) await say('ممتاز'); })();
}
