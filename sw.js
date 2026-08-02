// Service Worker - 缓存核心资源使PWA可安装+离线可用
const CACHE = "bank-wool-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./app.js",
  "./styles.css",
  "./offers.json",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./activate.js"
];

// 安装：预缓存核心资源
self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(ASSETS).catch(()=>{}))
  );
  self.skipWaiting();
});

// 激活：清理旧缓存
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

// 拦截请求：网络优先，失败回退缓存（offers.json 始终走网络保证最新）
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  // offers.json 始终走网络（保证数据最新），网络失败才用缓存
  if (url.pathname.endsWith("offers.json")) {
    e.respondWith(
      fetch(e.request).then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return r;
      }).catch(() => caches.match(e.request))
    );
    return;
  }
  // 其他资源：缓存优先，回退网络
  e.respondWith(
    caches.match(e.request).then(cached => {
      return cached || fetch(e.request).then(r => {
        // 缓存新资源
        if (r.ok && url.origin === location.origin){
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return r;
      }).catch(() => cached);
    })
  );
});
