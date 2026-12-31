// First-run permissions, one tap each because iPhone only asks after a tap, and the language picker.
import { $, $$, S, save, icon, openDialog, closeDialog, NATIVE, EMBED } from './core.js';
import { LANGS } from './i18n.js';
import { locate, askAlerts, alertsState, denied, toSettings, STEPS } from './prayer.js';
import { askCompass, needsCompass } from './qibla.js';
const FLAG = {
  en: '<path fill="#012169" d="M0 0h30v20H0z"/><path d="m0 0 30 20M30 0 0 20" stroke="#fff" stroke-width="4"/><path d="m0 0 30 20M30 0 0 20" stroke="#c8102e" stroke-width="1.600"/><path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="6.500"/><path d="M15 0v20M0 10h30" stroke="#c8102e" stroke-width="3.800"/>',
  ar: '<path fill="#0b7a3e" d="M0 0h30v20H0z"/><text x="15" y="14" fill="#fff" font-size="15" font-family="Amiri,serif" font-weight="700" text-anchor="middle">ع</text>',
  so: '<path fill="#4189dd" d="M0 0h30v20H0z"/><path fill="#fff" d="m15 4 1.400 4.200h4.400l-3.500 2.600 1.300 4.200-3.600-2.600-3.600 2.600 1.300-4.200-3.500-2.600h4.400z"/>' };
export const flag = k => `<svg class="flag" viewBox="0 0 30 20" aria-hidden="true">${FLAG[k]}</svg>`;
export function setLang(k) { if (S.lang === k) return closeDialog(); S.lang = k; save(); sessionStorage.nosplash = 1; location.reload(); }
export function langDialog() {
  const d = openDialog('Language', `<ul class="pick langs">${Object.entries(LANGS).map(([k, l]) => `<li><button data-l="${k}"${S.lang === k ? ' aria-current="true"' : ''}>${flag(k)}<b data-raw lang="${k}">${l}</b>${S.lang === k ? icon('check') : ''}</button></li>`).join('')}</ul>`);
  $$('[data-l]', d).forEach(b => b.onclick = () => setLang(b.dataset.l));
}
export function setup(then) {
  const first = !S.setup, st = { loc: S.place.src === 'gps' ? 1 : 0, com: S.compass ? 1 : 0, al: alertsState() }, msg = {}, off = {};
  const d = openDialog(first ? 'Welcome to Wardi' : 'Permissions', '<div id="su"></div>');
  const row = (k, ic, t, sub) => `<li><span class="si">${icon(ic)}</span><div><b>${t}</b><small>${sub}</small></div>${st[k] === 1 ? `<span class="ok">${icon('check')}Allowed</span>` : off[k] && toSettings(k) || `<button class="primary" data-ask="${k}">Allow</button>`}${msg[k] ? `<p class="fine">${msg[k]}</p>` : ''}</li>`;
  const draw = () => {
    $('#su').innerHTML = `<p>Three quick permissions, then Wardi works by itself.</p><ul class="sul">${row('loc', 'pin', 'Location', 'For prayer times where you are')}${needsCompass() ? row('com', 'qibla', 'Compass', 'To point to the qibla') : ''}${row('al', 'bell', 'Azan alerts', 'The azan is already on')}</ul><button class="wide" data-close>Continue</button>`;
    $$('[data-ask]', d).forEach(b => b.onclick = async () => {
      const k = b.dataset.ask; b.disabled = true; delete msg[k];
      if (k === 'loc') { const e = await locate(true); st.loc = e ? 0 : 1; if (e) msg.loc = e; }
      if (k === 'com') { st.com = await askCompass() ? 1 : 0; if (!st.com) msg.com = 'Close Wardi fully, open it again and tap Allow when iPhone asks about motion.'; }
      if (k === 'al') { const e = await askAlerts(); st.al = e ? 0 : 1; if (e) msg.al = e; }
      if (!st[k]) await check(k); if ($('#su')) draw();
    });
  };
  // Where iPhone has already said no, the button leads to Settings instead.
  const check = async k => { if (k === 'com') return; off[k] = await denied(k); if (off[k]) { st[k] = 0; msg[k] = STEPS[k]; } else if (msg[k] === STEPS[k]) { if (k === 'loc') off[k] = true; } };
  const back = async e => { if (!$('#su')) return; const k = e.detail; delete msg[k]; const m = k === 'loc' ? await locate(true) : await askAlerts(); st[k] = m ? 0 : 1; off[k] = false; if (m) { msg[k] = m; await check(k); } if ($('#su')) draw(); };
  addEventListener('from-settings', back);
  draw(); Promise.all([check('loc'), check('al')]).then(() => { if ($('#su') && (off.loc || off.al)) draw(); });
  d.addEventListener('close', () => { removeEventListener('from-settings', back); S.setup = 1; save(); then?.(); }, { once: true });
}
