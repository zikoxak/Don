/* DonHood: viser beskeder på låseskærmen. Ligger ved siden af index.html og gemmer ikke selve spillet */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

/* databasen kender kun navnet. Spillet har gemt, hvem der kaldes Donna */
const ret = (h, d) => h
  .replace(/^Don (.+?) (?=har |prøvede |presser |samler )/, (m, n) => (d[n] ? 'Donna ' + n + ' ' : m))
  .replace('haft en mand ude at snage', 'haft folk ude at snage').replace('lånt dig en mand', 'lånt dig en af sine folk');

async function hent() {
  const c = await caches.open('donhood-sw'), r = await c.match('./__k');
  if (!r) return [];
  const k = await r.json(), a = new AbortController(), t = setTimeout(() => a.abort(), 9000);
  try {
    const s = await fetch(k.u + '/rest/v1/rpc/dh', { method: 'POST', signal: a.signal, headers: { apikey: k.k, 'Content-Type': 'application/json' }, body: JSON.stringify({ a: { o: 'nyt', p: k.p, s: k.s } }) });
    const j = await s.json();
    return (Array.isArray(j.l) ? j.l : []).map(x => ({ ...x, h: ret(String(x.h), k.d || {}) }));
  } finally { clearTimeout(t); }
}

/* telefonen skal altid vise noget, når den bliver vækket, også hvis teksten ikke kan hentes */
async function vis() {
  let l = [];
  try { l = await hent(); } catch (e) {}
  if (!l.length) l = [{ i: 0, k: 'p', h: 'Der er sket noget i byen', b: 'Kig ind, når du har tid' }];
  const ny = l.slice(-3), rest = l.length - ny.length;
  for (const [n, x] of ny.entries())
    await self.registration.showNotification(String(x.h), { body: String(x.b || '') + (rest && n === ny.length - 1 ? (x.b ? '. ' : '') + 'Og ' + rest + ' ting mere' : ''), tag: 'dh' + x.i, icon: 'icon.png', lang: 'da', data: { k: x.k } });
  try { if (self.navigator.setAppBadge) await self.navigator.setAppBadge(l.length); } catch (e) {}
}
self.addEventListener('push', e => e.waitUntil(vis()));

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const k = (e.notification.data || {}).k || 'p';
  e.waitUntil((async () => {
    const l = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (l.length) { l[0].postMessage({ dh: k }); try { return await l[0].focus(); } catch (x) {} }
    return self.clients.openWindow('./');
  })());
});
