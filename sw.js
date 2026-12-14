var CACHE_VERSION = "kanukai-v2";
var ASET_INTI = [
  "./",
  "index.html",
  "customer.html",
  "pengrajin.html",
  "admin.html",
  "pembuatan.html",
  "perawatan.html",
  "style.css",
  "js/supabase-config.js",
  "js/auth.js",
  "js/index.js",
  "js/customer.js",
  "js/pengrajin.js",
  "js/admin.js",
  "js/pembuatan.js",
  "js/perawatan.js",
  "images/logo.png",
  "images/hero.jpg",
  "images/pembuatan.jpg",
  "images/perawatan.jpg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(function (cache) {
      return Promise.all(
        ASET_INTI.map(function (url) {
          return cache.add(new Request(url, { cache: "reload" })).catch(function () {
            return null;
          });
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== CACHE_VERSION) {
            return caches.delete(key);
          }
          return null;
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;

  var url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }

  // Jangan intercept API eksternal (Supabase, CDN, Google Fonts)
  if (url.origin !== self.location.origin) return;

  var isGambar = /\.(png|jpg|jpeg|webp|gif|svg|ico)$/i.test(url.pathname);

  if (isGambar) {
    event.respondWith(
      caches.match(req).then(function (cached) {
        var fetchPromise = fetch(req).then(function (res) {
          if (res && res.status === 200) {
            var copy = res.clone();
            caches.open(CACHE_VERSION).then(function (cache) {
              cache.put(req, copy);
            });
          }
          return res;
        }).catch(function () {
          return cached;
        });
        return cached || fetchPromise;
      })
    );
    return;
  }

  // Network-first untuk HTML, CSS, JS agar pembaruan langsung aktif tanpa hard reload
  event.respondWith(
    fetch(req, { cache: "no-cache" }).then(function (res) {
      if (res && res.status === 200) {
        var copy = res.clone();
        caches.open(CACHE_VERSION).then(function (cache) {
          cache.put(req, copy);
        });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (cached) {
        if (cached) return cached;
        if (req.mode === "navigate") {
          return caches.match("index.html");
        }
        return Response.error();
      });
    })
  );
});

self.addEventListener("push", function (event) {
  var data = {
    title: "KanuKai — Notifikasi Baru",
    body: "Ada pembaruan pada pesanan atau akunmu.",
    url: "index.html",
    icon: "images/logo.png",
    tag: "kanukai-push-" + Date.now()
  };

  if (event.data) {
    try {
      var parsed = event.data.json();
      if (parsed.title) data.title = parsed.title;
      if (parsed.body) data.body = parsed.body;
      if (parsed.url) data.url = parsed.url;
      if (parsed.icon) data.icon = parsed.icon;
      if (parsed.tag) data.tag = parsed.tag;
    } catch (e) {
      data.body = event.data.text() || data.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: data.icon,
      badge: "images/logo.png",
      tag: data.tag,
      data: { url: data.url }
    })
  );
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  var targetUrl = (event.notification.data && event.notification.data.url) ? event.notification.data.url : "index.html";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (clientList) {
      for (var i = 0; i < clientList.length; i++) {
        var client = clientList[i];
        if (client.url.indexOf(targetUrl) !== -1 && "focus" in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
