// Insuplat: guarda la app para que abra rápido; los datos siempre van a Supabase.
const CACHE = 'insuplat-v21';
const ARCHIVOS = ['./', 'index.html', 'app.js', 'config.js', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png', 'favicon.png', 'logo-insuplat.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // Supabase y fuentes: directo a la red
  // Primero la red (para recibir siempre la última versión); sin conexión, la copia guardada.
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
