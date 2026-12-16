/* Guarda la app en el celular para que abra rápido. Los datos (Supabase) siempre van a la red.
   Al publicar cambios, sube VERSION para que los celulares descarguen lo nuevo. */
const VERSION = 'cr-v1';
const ARCHIVOS = ['./', 'index.html', 'app.css', 'app.js', 'datos.js', 'config.js', 'manifest.webmanifest', 'favicon.png',
  'iconos/icono-192.png', 'iconos/icono-512.png', 'iconos/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;   // Supabase y fuentes: directo a la red
  // Red primero (para recibir cambios); sin señal, la copia guardada.
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copia = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copia)); } return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
