// Islamic dates by the Umm al-Qura calendar, moved by the person's own adjustment. Days are YYYY-MM-DD.
import { S, addDay } from './core.js';
export const MONTHS = ['Muharram', 'Safar', 'Rabi‘ al-Awwal', 'Rabi‘ al-Thani', 'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', 'Sha‘ban', 'Ramadan', 'Shawwal', 'Dhul Qa‘dah', 'Dhul Hijjah'];
export const MONTHS_AR = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
const F = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' }), memo = {};
export function hij(day) {
  const k = addDay(day, S.hijri); if (memo[k]) return memo[k];
  const p = Object.fromEntries(F.formatToParts(new Date(k + 'T12:00:00Z')).map(x => [x.type, parseInt(x.value)]));
  return memo[k] = { y: p.year || p.relatedYear, m: p.month, d: p.day };
}
export const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export function next(m, d, from) { for (let i = 0, x = from; i < 390; i++, x = addDay(x, 1)) { const h = hij(x); if (h.m === m && h.d === d) return x; } return null; }
// First of the white days that may be fasted: none in Ramadan, and the 13th of Dhul Hijjah is a day of Tashriq.
export const fastStart = h => h.m === 9 ? 0 : h.m === 12 ? 14 : 13;
export const EVENTS = [[1, 1, 'Islamic new year'], [1, 9, 'Tasu‘a, a recommended fast'], [1, 10, 'Ashura, a recommended fast'], [9, 1, 'Ramadan begins'], [9, 21, 'Last ten nights of Ramadan, from the evening before'], [10, 1, 'Eid al-Fitr'], [12, 1, 'First ten days of Dhul Hijjah'], [12, 9, 'Day of Arafah, a recommended fast'], [12, 10, 'Eid al-Adha'], [12, 11, 'Days of Tashriq, no fasting until the 14th']];
