// Reported reward: only what the Quran and the hadith give a number for. Every rule is shown, with its source, on the Statistics page.
import { S, save, today } from './core.js';
// Letters on each of the 604 pages of the Madinah Mushaf, counted from the Uthmani text without the vowel marks and small letters.
export const LETTERS = [139,180,561,564,499,590,601,547,540,556,574,517,539,509,509,513,515,544,609,552,543,555,547,562,570,545,592,500,538,673,468,511,605,525,563,624,632,571,491,491,478,574,524,547,523,464,550,547,551,550,512,532,559,589,546,530,540,563,570,528,531,567,587,531,555,560,520,568,438,585,552,589,592,505,562,496,648,558,426,521,440,493,486,503,577,595,620,505,546,650,557,600,472,645,543,521,496,512,544,599,572,567,612,539,544,545,605,527,487,435,566,534,506,507,508,586,673,649,558,592,474,559,573,569,618,544,610,534,514,642,612,569,564,529,578,520,525,533,596,568,542,546,552,507,466,497,518,520,541,600,490,621,591,612,582,616,547,534,514,501,470,594,524,523,547,542,523,525,573,517,476,570,554,591,560,535,494,541,538,545,498,533,526,548,545,593,539,507,572,509,475,497,498,530,478,537,495,514,543,591,531,528,563,532,499,542,460,534,548,513,599,581,598,580,557,498,599,585,551,567,514,520,556,560,574,552,530,607,531,570,526,529,537,543,494,539,538,508,587,529,569,571,544,515,522,512,552,531,502,530,635,631,584,569,436,513,508,530,543,533,513,488,541,512,530,568,463,485,525,568,546,574,579,597,517,518,520,525,465,517,535,494,604,555,585,635,558,548,547,546,548,569,551,545,541,541,590,584,578,560,570,572,614,638,422,515,549,569,607,557,529,481,526,578,555,604,557,526,551,518,584,475,565,535,488,534,518,519,466,441,447,487,573,530,502,577,531,543,479,532,497,501,586,600,585,568,531,518,520,627,603,607,565,610,596,609,585,490,515,527,520,562,527,543,542,483,556,554,596,543,579,567,546,579,548,515,590,562,570,624,507,512,551,576,490,502,582,517,523,504,538,552,575,547,564,494,561,530,503,492,491,516,580,490,555,512,526,578,586,549,501,550,569,531,513,553,491,531,597,609,558,520,598,546,545,573,606,491,571,553,535,579,584,517,607,545,543,536,609,474,544,541,559,521,492,562,575,548,573,515,533,538,563,599,593,568,590,494,577,606,562,493,526,540,509,535,496,526,529,534,493,519,488,481,520,541,521,597,598,527,573,533,521,549,521,588,614,537,463,538,575,538,526,525,558,471,566,435,599,558,653,535,609,611,590,547,642,646,531,585,519,579,585,564,541,630,601,510,602,486,579,603,486,560,542,550,584,483,589,586,472,579,564,437,556,564,493,618,622,572,574,534,644,631,520,590,552,506,641,668,517,693,528,541,510,602,486,557,642,550,541,560,590,501,637,543,624,505,613,532,593,542,572,538,578,613,537,534,665,497,568,506,543,535,536,479,453,586,490,522,439,483,497,473,451,422,442,476,436,425,357,288,313,255];
export const letters = s => (s.match(/[\u0621-\u063a\u0641-\u064a\u0671]/g) || []).length;
const TAHLIL = /^لا (إله|اله) إلا الله،? وحده/;
const plain = s => s.replace(/[\u064b-\u0652\u0670\u0640]/g, '');
// q: letters of Quran, z: dhikr said, h: "La ilaha illallahu wahdahu..." said, iq and iz: the Quran or the azkar were opened
export const note = (k, n = 1) => { const d = today(), r = S.rew[d] ??= {}; r[k] = k[0] === 'i' ? 1 : Math.max(0, (r[k] || 0) + n); for (const x of Object.keys(S.rew).sort().slice(0, -400)) delete S.rew[x]; };
export const dhikr = (ar, n = 1) => note(TAHLIL.test(plain(ar)) ? 'h' : 'z', n);

const PRAY = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'], DEEDS = ['sunan', 'duha', 'sadaqa', 'hadith', 'tawba', 'witr', 'night'];
export function rewardOf(d) { // the counts of one day
  const r = S.rew[d] || {}, s = S.score[d] || {};
  return { q: Math.floor(r.q || 0), z: r.z || 0, h: r.h || 0, p: PRAY.filter(k => s['p-' + k]).length, g: DEEDS.filter(k => s[k] === 1).length, i: (r.iq && !(r.q >= 1) ? 1 : 0) + (r.iz && !r.z && !r.h && !(r.qa) ? 1 : 0), fast: s.fast === 1 ? 1 : 0 };
}
export const total = r => (r.q + r.z + r.p + r.g) * 10 + r.h + r.i;
export const rewardSum = ds => ds.map(rewardOf).reduce((a, r) => { for (const k in r) a[k] = (a[k] || 0) + r[k]; return a; }, {});

// Reading: a page's letters are counted all at once, when it has been open for as long as it takes to read.
// People read a page of the Mushaf in one to two minutes, so a usual page (540 letters) needs one minute and a shorter one less.
// The short surahs at the end, from Abasa (80) on page 585 to An-Nas (114) on page 604, need 30 seconds a page.
// Nothing is counted while the sheikh is reciting. With two pages on the screen, they are counted one after the other.
const PACE = 9, need = p => p >= 585 ? 30 : LETTERS[p - 1] / PACE; let at = '', secs = 0, done = 0;
export function reading(ps, on) { // called once a second
  const k = ps.join(); if (k !== at) { at = k; secs = done = 0; }
  if (!on || done >= ps.length) return; secs++;
  const n = LETTERS[ps[done] - 1]; if (secs < need(ps[done])) return;
  secs = 0; done++; note('q', n); save();
}
