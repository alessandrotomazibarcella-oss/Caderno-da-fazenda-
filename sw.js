// Funcionamento sem internet: guarda o app no aparelho.
const V = 'cf-v2';
const APP = ['./', './index.html', './style.css', './app.js', './data.js', './config.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
const FB = ['firebase-app.js', 'firebase-firestore.js', 'firebase-auth.js'].map(f => `https://www.gstatic.com/firebasejs/10.12.2/${f}`);
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(APP).then(() => Promise.all(FB.map(u => c.add(u).catch(() => {}))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const own = u.origin === location.origin, lib = u.hostname === 'www.gstatic.com' || u.hostname.startsWith('fonts.');
  if (!own && !lib) return; // banco de dados e login passam direto
  if (lib) { // bibliotecas e fontes: do aparelho primeiro
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const cp = res.clone(); caches.open(V).then(c => c.put(e.request, cp)); return res; })));
    return;
  }
  // arquivos do app: internet primeiro (para pegar melhorias), aparelho se estiver sem sinal
  e.respondWith(fetch(e.request).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(e.request, cp)); } return res; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
});
