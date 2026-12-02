
const CACHE_NAME = "lbm-online-store-v7-checkout-images-20261202";

const APP_FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
  "./theme.css",
  "./bank-transfer.js",
  "./features.js",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_FILES))
  );

  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key.startsWith("lbm-online-store-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );

  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  // Always fetch the product gallery script fresh; do not serve an old cached copy.
  if (
    url.pathname.endsWith("/script.js") ||
    url.pathname.endsWith("/bank-transfer.js") ||
    url.pathname.endsWith("/features.js") ||
    url.pathname.endsWith("/lbm-website-analytics.js") ||
    url.pathname.endsWith("/lbm-customer-behaviour-analytics.js")
  ) return;

  // Do not intercept navigation to admin pages
  if (url.pathname.endsWith("/admin.html")) return;

  event.respondWith(
    fetch(request)
      .then(response => {
        if (response && response.status === 200) {
          const copy = response.clone();

          caches.open(CACHE_NAME).then(cache => {
            cache.put(request, copy);
          });
        }

        return response;
      })
      .catch(() => caches.match(request))
  );
});
