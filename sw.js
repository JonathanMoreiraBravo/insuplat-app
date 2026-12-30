// Insuplat: guarda la app en el equipo para que abra también sin internet; los datos siempre van a Supabase.
// Al publicar cambios: subir CACHE, la «publicacion» de index.html y los ?v= (deben ser los mismos de index.html). Todos los archivos se guardan juntos,
// así nunca se mezcla una pantalla nueva con un programa viejo.
const CACHE = 'insuplat-v60';
const ARCHIVOS = ['./', 'index.html', 'app.js?v=61', 'jspdf.umd.min.js?v=4.2.1', 'jspdf.autotable.min.js?v=5.0.9', 'navidad.js?v=4', 'config.js?v=4', 'manifest.webmanifest', 'icono-192.png?v=2', 'icono-512.png?v=2', 'favicon.png?v=2', 'logo-insuplat.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('insuplat-') && k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // Supabase y fuentes: directo a la red
  // Primero la red (para recibir siempre la última versión); sin conexión o con señal muy lenta (5 s), la copia guardada.
  e.respondWith((async () => {
    const copia = await caches.match(e.request) || (e.request.mode === 'navigate' ? await caches.match('index.html') : undefined);
    const red = fetch(e.request, { cache: 'no-cache' });
    if (!copia) return red;
    const lento = new Promise(ok => setTimeout(ok, 5000, copia));
    return Promise.race([red.then(r => r.ok ? r : copia, () => copia), lento]);
  })());
});
