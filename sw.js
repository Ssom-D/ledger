/* 오프라인용 서비스 워커: 앱 파일을 캐시합니다 */
var VERSION = 'ledger-v1';
var FILES = ['./', './index.html', './app.css', './manifest.webmanifest', './icon.svg', './js/util.js', './js/store.js', './js/model.js', './js/ui.js', './js/sheet-tx.js', './js/views-main.js', './js/views-settings.js', './js/main.js'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) { return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.origin !== location.origin) return; /* 폰트, 백업 서버는 네트워크로 */
  e.respondWith(
    fetch(e.request).then(function (res) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(e.request, copy); }); return res; })
      .catch(function () { return caches.match(e.request).then(function (r) { return r || caches.match('./index.html'); }); })
  );
});
