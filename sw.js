// Site Hub phone page: keeps the page on the phone so it opens with no internet. Only the page itself, never the data.
const CACHE = 'sitehub-phone-0.41.30';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sitehub-phone-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  // v0.41.28: a visit file shared to Site Hub (WhatsApp: hold the file → Share → Site Hub): kept for the page, then the page opens
  if (r.method === 'POST' && new URL(r.url).pathname.endsWith('/share')) {
    e.respondWith((async () => {
      try {
        const fd = await r.formData(), f = fd.get('file');
        if (f && typeof f !== 'string') {
          const c = await caches.open('sitehub-share');
          await c.put('./shared-file', new Response(f, { headers: { 'Content-Type': 'text/plain', 'X-Name': encodeURIComponent(f.name || 'visit.txt') } }));
        }
      } catch (err) { }
      return Response.redirect(new URL('./?share=1', r.url).href, 303);
    })());
    return;
  }
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  // the page: the newest when there is internet, the kept one when there is none
  e.respondWith(fetch(r).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('./index.html'))));
});
