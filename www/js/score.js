// The Mu’min scorecard: a daily checklist with its own statistics.
import { $, $$, S, save, icon, today, addDay, toast, buzz, loc } from './core.js';
import { hij, fastStart } from './hijri.js';
import { timesFor, PRAYERS } from './prayer.js';
const ITEMS = [['pray', 'Five daily prayers on time and in jama‘ah'], ['sunan', 'Sunan after the prayers'], ['azkar', 'Morning and evening azkar'], ['duha', 'Salat al-Duha'], ['sadaqa', 'Sadaqah'], ['quran', 'Reading the Quran'], ['hadith', 'Read at least one hadith'], ['dhikr', 'Dhikr of Allah'], ['tawba', 'Repentance'], ['fast', 'Fasting'], ['witr', 'Shaf‘ and Witr'], ['night', 'End the day in khayr: ghusl and brush your teeth'], ['sleep', 'Azkar before sleep']];
// The day runs on until Fajr, so it can still be completed after midnight.
export const scoreDay = () => { const d = today(); return Date.now() < +timesFor(d).fajr ? addDay(d, -1) : d; };
export function fastReason(d) { // why this is a day to fast, or nothing when it is not one
  const h = hij(d), w = new Date(d + 'T12:00Z').getUTCDay(), f = fastStart(h);
  if (h.m === 9) return 'Ramadan';
  if ((h.m === 10 && h.d === 1) || (h.m === 12 && h.d >= 10 && h.d <= 13)) return '';
  if (h.m === 1 && h.d === 9) return 'Tasu‘a'; if (h.m === 1 && h.d === 10) return 'Ashura'; if (h.m === 12 && h.d === 9) return 'Day of Arafah';
  if (h.d >= f && h.d <= 15) return 'Ayyam al-Bid';
  return w === 1 ? 'Monday' : w === 4 ? 'Thursday' : '';
}
const auto = (d, id) => ({ azkar: () => S.azdone[d]?.m && S.azdone[d]?.e, sleep: () => S.azdone[d]?.s, quran: () => S.days[d] > 0, dhikr: () => S.tasbih.days[d] > 0 })[id]?.() ? 1 : 0;
export const value = (d, id) => id === 'pray' ? PRAYERS.filter(([k]) => S.score[d]?.['p-' + k]).length / 5 : S.score[d]?.[id] ?? auto(d, id);
export function scoreOf(d) {
  const L = ITEMS.filter(([id]) => id !== 'fast' || fastReason(d)), v = L.map(([id]) => value(d, id)), sum = v.reduce((a, b) => a + b, 0);
  return { L, done: v.filter(x => x === 1).length, total: L.length, pct: Math.round(sum / L.length * 100) };
}
let day = '';
export function render(keep) {
  const now = scoreDay(); if (keep !== true || !day) day = now;
  const r = scoreOf(day), g = (x, o) => new Date(x + 'T12:00Z').toLocaleDateString(loc(), { timeZone: 'UTC', ...o }), why = fastReason(day), sd = S.score[day] || {};
  const set = (k, v) => { (S.score[day] ??= {})[k] = v; for (const x of Object.keys(S.score).sort().slice(0, -400)) delete S.score[x]; save(); const was = r.pct; render(true); const n = scoreOf(day); buzz(n.pct === 100 && was < 100 ? [120, 60, 120] : 18); if (n.pct === 100 && was < 100) toast('All complete. May Allah accept it.'); };
  // statistics
  const first = Object.keys(S.score).sort()[0] || now, days = []; for (let x = now, i = 0; i < 30 && x >= first; i++, x = addDay(x, -1)) days.push(x);
  const past = days.length > 1 ? days.slice(1) : days, pct = past.map(x => scoreOf(x).pct), avg = Math.round(pct.reduce((a, b) => a + b, 0) / pct.length), full = days.filter(x => scoreOf(x).pct === 100).length;
  let streak = 0; for (let x = scoreOf(now).pct >= 80 ? now : addDay(now, -1); x >= first && scoreOf(x).pct >= 80; x = addDay(x, -1)) streak++;
  const wk = [...Array(7)].map((_, i) => addDay(now, i - 6)), W = wk.map(x => x < first && !S.score[x] ? 0 : scoreOf(x).pct);
  const habit = ITEMS.map(([id, l]) => { const D = past.filter(x => id !== 'fast' || fastReason(x)); return [l, D.length ? Math.round(D.reduce((a, x) => a + value(x, id), 0) / D.length * 100) : null]; }).filter(x => x[1] !== null).sort((a, b) => b[1] - a[1]);
  const any = ITEMS.some(([id]) => days.some(x => value(x, id))), stat = `<div class="sts"><p><b class="num">${avg}%</b><span>average, last 30 days</span></p><p><b class="num">${full}</b><span>complete days, last 30 days</span></p><p><b class="num">${streak}</b><span>days in a row at 80% or more</span></p></div>
    <h3>Last 7 days</h3><div class="wk" role="img" aria-label="Score, last 7 days: ${W.join(', ')}">${wk.map((x, i) => `<div title="${g(x, { day: 'numeric', month: 'short' })}: ${W[i]}%">${W[i] ? `<span class="num">${W[i]}</span><i style="height:${Math.max(3, W[i] * 1.350)}px"></i>` : ''}</div>`).join('')}</div><div class="wkd" aria-hidden="true">${wk.map(x => `<span${x === now ? ' class="t"' : ''}>${g(x, { weekday: 'short' })}</span>`).join('')}</div>
    <h3>Each deed, last 30 days</h3><ul class="hab">${habit.map(([l, v]) => `<li><span>${l}</span><b class="num">${v}%</b><div class="pbar"><i style="width:${v}%"></i></div></li>`).join('')}</ul>`;
  $('#v-score').innerHTML = `<div class="wrap pg score"><h2>Dear Mu’min, have you done your daily a‘mal?</h2>
    <div class="chd"><button class="icon" data-dv="-1" aria-label="Previous day"${day <= addDay(now, -30) ? ' disabled' : ''}>${icon('left')}</button><div><b>${g(day, { weekday: 'long' })}</b><p>${g(day, { day: 'numeric', month: 'long' })}</p></div><button class="icon" data-dv="1" aria-label="Next day"${day >= now ? ' disabled' : ''}>${icon('right')}</button></div>
    <div class="sch"><b class="num">${r.pct}%</b><span>${r.done} of ${r.total} complete</span><div class="pbar"><i style="width:${r.pct}%"></i></div></div>
    <ul class="scl">${r.L.map(([id, l]) => { const v = value(day, id), a = sd[id] === undefined && v === 1 && id !== 'pray'; return `<li><label><input type="checkbox" data-i="${id}"${v === 1 ? ' checked' : ''}><span>${l}${id === 'fast' ? `<small>${why}</small>` : a ? '<small>Counted by Wardi</small>' : ''}</span></label>${id === 'pray' ? `<div class="p5">${PRAYERS.map(([k, en]) => `<button data-p="${k}" aria-pressed="${!!sd['p-' + k]}">${en}</button>`).join('')}</div>` : ''}</li>`; }).join('')}</ul>
    <h2>Scorecard statistics</h2>${any ? stat : '<p>Tick your first deed and your statistics will grow here day by day.</p>'}
    <p class="fine">Averages count finished days, from the first day you used the scorecard. Your scorecard stays on this device.</p></div>`;
  $$('[data-dv]').forEach(b => b.onclick = () => { day = addDay(day, +b.dataset.dv); render(true); });
  $$('#v-score [data-i]').forEach(c => c.onchange = () => { const id = c.dataset.i; if (id === 'pray') { const o = S.score[day] ??= {}; PRAYERS.forEach(([k]) => o['p-' + k] = +c.checked); set('p-fajr', +c.checked); } else set(id, +c.checked); });
  $$('#v-score [data-p]').forEach(b => b.onclick = () => set('p-' + b.dataset.p, sd['p-' + b.dataset.p] ? 0 : 1));
}
