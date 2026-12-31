import { $, S, save, icon, esc, buzz, EMBED } from './core.js';
import { placeDialog } from './prayer.js';
let live = false, head = null, got = false, was = false, bearing, dec;
const calc = () => {
  bearing = adhan.Qibla(new adhan.Coordinates(S.place.lat, S.place.lng));
  try { dec = magvar.magvar(S.place.lat, S.place.lng, 0); } catch { dec = 0; }
  if (!Number.isFinite(dec)) dec = 0;
};
const dirName = b => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(b / 45) % 8];
export function render() {
  calc(); const r = Math.PI / 180, { lat, lng } = S.place, h = Math.sin((21.4225 - lat) * r / 2) ** 2 + Math.cos(lat * r) * Math.cos(21.4225 * r) * Math.sin((39.8262 - lng) * r / 2) ** 2;
  const km = Math.round(12742 * Math.asin(Math.sqrt(h))); let tk = '';
  for (let a = 0; a < 360; a += 5) tk += `<path d="M200 ${a % 30 ? 34 : 28}V44" transform="rotate(${a} 200 200)" class="${a % 90 ? '' : 'maj'}"/>`;
  $('#v-qibla').innerHTML = `<div class="qib"><div class="wrap qg"><div class="qt"><h1>Qibla<span lang="ar">القبلة</span></h1><p class="deg num">${Math.round(bearing)}°</p><p>${km < 3 ? 'You are in Makkah.' : `Face ${dirName(bearing)}, ${Math.round(bearing)}° clockwise from true north. Makkah is ${km.toLocaleString()} km away.`}</p>
    <button class="ghost" id="q-place">${icon('pin')}<span>${esc(S.place.name)}</span></button><p id="q-msg" role="status"></p>${live && got ? '' : '<button class="primary" id="q-go">Use phone compass</button>'}</div>
  <svg id="dial" viewBox="0 0 400 400" role="img" aria-label="Compass dial with the qibla at ${Math.round(bearing)} degrees"><circle cx="200" cy="200" r="190" class="d1"/><circle cx="200" cy="200" r="150" class="d2"/><g id="rose"><g class="tk">${tk}</g>${['N', 'E', 'S', 'W'].map((c, i) => `<text x="200" y="76" transform="rotate(${i * 90} 200 200)" class="${i ? '' : 'n'}">${c}</text>`).join('')}
    <g transform="rotate(${bearing} 200 200)"><path d="M200 200V112" class="ln"/><g class="kaaba"><path d="M176 62h48v50h-48z"/><path d="M176 74h48v8h-48z" class="gold"/><path d="M204 92h11v20h-11z" class="gold"/></g></g></g><circle cx="200" cy="200" r="9" class="hub"/><path d="M200 2l11 22h-22z" class="top"/></svg></div></div>
  <div class="wrap"><p class="fine">Hold the phone flat and away from metal or magnets. If the dial drifts, move the phone in a figure of eight. The compass is corrected for magnetic north here (${Math.abs(dec).toFixed(1)}° ${dec < 0 ? 'west' : 'east'}).</p></div>`;
  $('#q-place').onclick = placeDialog; $('#q-go')?.addEventListener('click', start); paint();
  if (!live) askCompass(); // starts by itself where it is already allowed; otherwise the button asks
}
function paint() {
  const g = $('#rose'); if (!g) return;
  g.setAttribute('transform', `rotate(${head == null ? 0 : -head} 200 200)`);
  if (head == null) return;
  const d = ((bearing - head) % 360 + 540) % 360 - 180, on = Math.abs(d) < 4;
  $('#dial').classList.toggle('hit', on); $('#q-msg').textContent = on ? 'You are facing the qibla' : `Turn ${Math.round(Math.abs(d))}° ${d > 0 ? 'right' : 'left'}`;
  if (on && !was) buzz([60, 40, 60]); was = on;
}
// iPhone sometimes stops sending compass readings after the app has been in the background, or repeats one
// reading while the phone turns. So: listen afresh on every return, watch for silence, and between two
// compass readings follow the phone's own turning.
let seenAt = 0, ref = null, refA = 0, frame = 0, watch = 0, tries = 0;
const gap = (a, b) => ((a - b) % 360 + 540) % 360 - 180;
function onO(e) {
  let h = null; const ios = typeof e.webkitCompassHeading === 'number';
  if (ios) { if (e.webkitCompassHeading >= 0 && !(e.webkitCompassAccuracy < 0)) h = e.webkitCompassHeading; }
  else if (e.absolute && e.alpha != null) h = 360 - e.alpha;
  if (h == null) { if (ios && got) weak(); return; }
  if (ios && e.alpha != null && Math.abs(e.beta || 0) < 60) {
    if (h !== ref) { ref = h; refA = e.alpha; } else { const d = gap(refA, e.alpha); if (Math.abs(d) > 3) h = ref + d; }
  }
  seenAt = Date.now(); tries = 0; h = (h + (screen.orientation?.angle ?? window.orientation ?? 0) + dec + 720) % 360;
  if (!got) { got = true; $('#q-go')?.remove(); }
  head = head == null ? h : (head + gap(h, head) * .3 + 360) % 360;
  frame ||= requestAnimationFrame(() => { frame = 0; paint(); });
}
const say = t => { const m = $('#q-msg'); if (m && m.textContent !== t) m.textContent = t; };
const weak = () => say('The compass is unsure. Move the phone in a figure of eight, away from metal.');
const DOE = window.DeviceOrientationEvent, KINDS = ['deviceorientationabsolute', 'deviceorientation'];
export const needsCompass = () => !!DOE?.requestPermission;
const off = () => { for (const k of KINDS) removeEventListener(k, onO); };
function listen() { off(); for (const k of KINDS) addEventListener(k, onO); live = true; ref = null; seenAt = Date.now(); clearInterval(watch); watch = setInterval(check, 1000); }
export function stop() { if (!live) return; off(); clearInterval(watch); live = false; head = ref = null; }
function check() {
  if (document.hidden || !got || Date.now() - seenAt < 2500) return;
  if (tries++ < 3) { off(); for (const k of KINDS) addEventListener(k, onO); seenAt = Date.now(); return; }
  say('The compass has paused.'); if (!$('#q-go')) { const b = document.createElement('button'); b.className = 'primary'; b.id = 'q-go'; b.textContent = 'Start the compass again'; b.onclick = start; $('#q-msg')?.after(b); }
  got = false;
}
const again = () => { if (!document.hidden && live) { tries = 0; listen(); } };
document.addEventListener('visibilitychange', again); addEventListener('pageshow', again); addEventListener('focus', again);
export async function askCompass() { // iPhone only asks after a tap
  try {
    if (EMBED) await (await window.claude?.use?.('permissions'))?.request?.(['motion']);
    if (needsCompass() && await DOE.requestPermission() !== 'granted') throw 0;
  } catch { return false; }
  S.compass = 1; save(); listen(); return true;
}
async function start() {
  const m = $('#q-msg'); m.textContent = 'Reading the compass…';
  if (!await askCompass()) { m.textContent = 'Close Wardi fully, open it again and tap Allow when iPhone asks about motion.'; return; }
  tries = 0; setTimeout(() => { if (!got && $('#q-msg')) $('#q-msg').textContent = `No compass on this device. Face ${Math.round(bearing)}° from north using any compass.`; }, 2500);
}
