// Service Worker - 缓存核心资源使PWA可安装+离线可用
const CACHE = "bank-wool-v8";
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

// 拦截请求：HTML/JS/CSS 始终网络优先（保证用户永远看到最新版）
// offers.json 也走网络，失败回退缓存
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  // 只处理同源 GET 请求
  if (url.origin !== location.origin || e.request.method !== "GET") return;

  // 静态资源（html/js/css）：网络优先，失败才用缓存
  if (/\.(html|js|css)$/.test(url.pathname)) {
    e.respondWith(
      fetch(e.request).then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return r;
      }).catch(() => caches.match(e.request))
    );
    return;
  }

  // 其他（图片/json）：缓存优先，回退网络
  e.respondWith(
    caches.match(e.request).then(cached => {
      return cached || fetch(e.request).then(r => {
        if (r.ok){
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return r;
      }).catch(() => cached);
    })
  );
});
