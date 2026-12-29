// 인터넷이 되면 늘 새 내용을 받고, 안 되면 마지막에 받아 둔 내용을 연다
const BOX = 'dino-app';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(BOX).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url), mine = u.origin === location.origin;
  if (!mine && !/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return;
  e.respondWith((async () => {
    const c = await caches.open(BOX), key = r.mode === 'navigate' ? './' : r;
    if (!mine) { const hit = await c.match(r); if (hit) return hit; const n = await fetch(r); if (n.ok || n.type === 'opaque') c.put(r, n.clone()); return n; }
    const net = fetch(r.mode === 'navigate' ? new Request(r.url, { cache: 'no-cache' }) : r).then(async n => { if (n.ok) await c.put(key, n.clone()); return n; });
    e.waitUntil(net.catch(() => {}));
    // 인터넷이 아주 느리면 4초만 기다리고 받아 둔 내용을 먼저 연다
    const slow = new Promise(ok => setTimeout(ok, 4000)).then(() => c.match(key)).then(m => m || net);
    try { const n = await Promise.race([net, slow]); if (n.ok) return n; return (await c.match(key)) || n; }
    catch (x) { return (await c.match(key)) || Response.error(); }
  })());
});