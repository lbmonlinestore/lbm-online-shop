const CACHE_NAME = "lbm-online-store-v9-dept-rotator-20261209";

const APP_FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
  "./theme.css",
  "./bank-transfer.js",
  "./features.js",
  "./category-storefront.js",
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

  // Always fetch dynamic scripts fresh when online; do not intercept admin
  if (
    url.origin === self.location.origin &&
    (
      url.pathname.endsWith("/script.js") ||
      url.pathname.endsWith("/bank-transfer.js") ||
      url.pathname.endsWith("/features.js") ||
      url.pathname.endsWith("/lbm-website-analytics.js") ||
      url.pathname.endsWith("/lbm-customer-behaviour-analytics.js") ||
      url.pathname.endsWith("/admin.html")
    )
  ) {
    return;
  }

  event.respondWith(
    fetch(request)
      .then(response => {
        if (response && (response.status === 200 || response.type === "opaque")) {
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
