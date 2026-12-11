/* Service worker da Corrida Futurista (rodada 8). Serve só para o jogo abrir sem internet depois de instalado.
   Estratégia "rede primeiro": com internet o jogo sempre vem atualizado do servidor; sem internet, entra a última cópia guardada.
   Só toca no que é desta pasta (o escopo é o da pasta do jogo); fontes do Google e outros sites não passam por aqui. */
var VERSAO = 'corrida-futurista-r8-2026-12-10';
var CASCA = ['./', './index.html', './style.css', './script.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSAO).then(function (c) { return c.addAll(CASCA); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('corrida-futurista-') === 0 && k !== VERSAO; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') { return; }
  var u = new URL(r.url);
  if (u.origin !== self.location.origin) { return; }
  e.respondWith(
    fetch(r).then(function (res) {
      if (res && res.ok) { var copia = res.clone(); caches.open(VERSAO).then(function (c) { c.put(r, copia); }); }
      return res;
    }).catch(function () {
      return caches.match(r).then(function (m) { return m || (r.mode === 'navigate' ? caches.match('./index.html') : Response.error()); });
    })
  );
});
