// Offline support: the app shell is saved on install, Mushaf fonts and azan as they are used.
const V = 'wird-29', SHELL = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'vendor/adhan.umd.min.js', 'vendor/magvar.js', ...['app', 'core', 'prayer', 'quran', 'tasbih', 'azkar', 'qibla', 'home', 'settings', 'more', 'hijri', 'score', 'i18n', 'setup', 'kids'].map(x => `js/${x}.js`), ...['mushaf', 'surahs', 'juz', 'azkar', 'cities', 'ar', 'so', 'tafsir', 'kids', 'tv-dirir', 'tv-faruq', 't-sufi-hafs'].map(x => `data/${x}.json`), 'fonts/uthmanic-hafs.ttf', 'fonts/amiri-arabic-400-normal.woff2', 'fonts/readex-pro-latin-wght-normal.woff2', 'fonts/readex-pro-arabic-wght-normal.woff2', 'audio/adhan-makkah.mp3', 'audio/adhan-madinah.mp3', 'audio/adhan-fajr.mp3', ...'0627 0628 062a 062b 062c 062d 062e 062f 0630 0631 0632 0633 0634 0635 0636 0637 0638 0639 063a 0641 0642 0643 0644 0645 0646 0647 0648 064a'.split(' ').map(x => `audio/letters/${x}.mp3`), 'icons/wardi-192.png', 'icons/art.jpg', 'icons/art-dark.jpg', 'icons/mosque.jpg', 'icons/foot.jpg', 'icons/foot-dark.jpg'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V && x !== 'wird-fonts' && x !== 'wird-kids').map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(c => c[0] ? c[0].focus() : self.clients.openWindow(e.notification.tag === 'azkar' ? './#azkar' : './'))); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== 'GET') return; // recitation streams straight from its server
  e.respondWith((async () => {
    const big = u.pathname.includes('/fonts/mushaf/'), range = e.request.headers.get('range');
    let r = await caches.match(u.pathname.endsWith('/') ? './' : u.origin + u.pathname);
    if (!r) { r = await fetch(range ? u.href : e.request); if (r.ok && r.status === 200) { const c = await caches.open(big ? 'wird-fonts' : V); await c.put(u.origin + u.pathname, r.clone()).catch(() => {}); } }
    if (!range || r.status !== 200) return r;
    // Safari only plays audio from a server that answers byte ranges.
    const b = await r.arrayBuffer(), m = /bytes=(\d+)-(\d*)/.exec(range), s = m ? +m[1] : 0, end = m && m[2] ? Math.min(+m[2], b.byteLength - 1) : b.byteLength - 1;
    return new Response(b.slice(s, end + 1), { status: 206, headers: { 'Content-Type': r.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${s}-${end}/${b.byteLength}`, 'Content-Length': String(end - s + 1), 'Accept-Ranges': 'bytes' } });
  })());
});
