// Languages. The app is written in English; data/<lang>.json maps each English text to its translation.
// Text is swapped as it reaches the page, so screens stay simple and a missing term simply shows in English.
import { S, load } from './core.js';
export const LANGS = { en: 'English', ar: 'العربية', so: 'Soomaali' };
const DAYS = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' '), MON = 'January February March April May June July August September October November December'.split(' ');
const DATE = {}, WORD = [...DAYS, ...MON].flatMap(x => [x, x.slice(0, 3)]).concat('Sept').join('|'), isDate = new RegExp(`^(?:(?:${WORD})\\b|\\d+|[ ,])+$`);
let D = null, P = [], src = {}; const memo = new Map();
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function tr(s) {
  if (!D || !s || !/[A-Za-z]/.test(s)) return s;
  const [, a, k0, b] = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), k = k0.replace(/\s+/g, ' ');
  let r = D[k] ?? memo.get(k);
  if (r === undefined) {
    r = k; let m;
    if (S.lang !== 'ar' && isDate.test(k)) r = k.replace(/[A-Za-z]+/g, w => DATE[w] || w);
    else {
    const src0 = k.split(', '), parts = src0.map(x => x === k ? x : tr(x)); // lists such as "Riyadh, Saudi Arabia"
    const known = (x, i) => src0[i] in D || x !== src0[i] || !/[A-Za-z]{2}/.test(x);
    if (parts.length > 1 && (parts.every(known) || (parts.length === 2 && src0[1] in D && !/[.?]/.test(k)))) r = parts.join(S.lang === 'ar' ? '، ' : ', ');
    else if ((m = /^(\d+) (.+)$/.exec(k)) && D[m[2]]) r = `${m[1]} ${D[m[2]]}`; // 13 Rajab
    else if ((m = /^(.+) (\d+)$/.exec(k)) && D[m[1]]) r = `${D[m[1]]} ${m[2]}`; // Al-Baqarah 6
    else for (const [re, to] of P) { if (m = re.exec(k)) { r = to.replace(/\{(\d)\}/g, (_, i) => tr(m[+i + 1])); break; } }
    }
    if (memo.size > 2000) memo.clear(); memo.set(k, r);
  }
  return a + r + b;
}
export const source = (id, en) => src[id] ?? en;
const ATTR = ['aria-label', 'title', 'placeholder'];
const text = n => { if (n.parentElement?.closest('[data-raw],script,style,textarea')) return; const r = tr(n.data); if (r !== n.data) n.data = r; };
function walk(n) {
  if (n.nodeType === 3) return text(n);
  if (n.nodeType !== 1) return;
  const w = document.createTreeWalker(n, 5); let x = n;
  while (x) { if (x.nodeType === 3) text(x); else for (const a of ATTR) { const v = x.getAttribute(a); if (v) { const r = tr(v); if (r !== v) x.setAttribute(a, r); } } x = w.nextNode(); }
}
export async function initLang() {
  if (!LANGS[S.lang]) S.lang = 'en';
  const h = document.documentElement; h.lang = S.lang; h.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  if (S.lang === 'en') return;
  try {
    const [j, SUR] = await Promise.all([load(S.lang), load('surahs')]); D = j.t; src = j.src || {};
    if (S.lang === 'ar') for (const s of SUR) D[s[0]] = s[1];
  } catch { D = null; h.lang = 'en'; h.dir = 'ltr'; return; }
  for (const w of [...DAYS, ...MON]) { DATE[w] = D[w] || w; DATE[w.slice(0, 3)] = DATE[w].slice(0, 3); } DATE.Sept = DATE.Sep; if (D.May) DATE.May = D.May;
  P = Object.entries(D).filter(([k]) => /\{\d\}/.test(k)).sort((a, b) => b[0].replace(/\{\d\}/g, '').length - a[0].replace(/\{\d\}/g, '').length)
    .map(([k, v]) => [new RegExp('^' + k.split(/\{\d\}/).map(esc).join('([\\s\\S]+?)') + '$'), v]);
  walk(document.body);
  new MutationObserver(L => { for (const m of L) if (m.type === 'childList') m.addedNodes.forEach(walk); else if (m.type === 'characterData') text(m.target); else { const v = m.target.getAttribute(m.attributeName), r = v && tr(v); if (r && r !== v) m.target.setAttribute(m.attributeName, r); } })
    .observe(document.body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATTR });
}
