/* PET2: solo asset statici. HTML network-first; API, chat e dati personali mai in cache. */
const CACHE = "pet2-static-v1";
const scope = self.registration.scope;
const indexUrl = new URL("./index.html", scope).href;
const poseUrl = new URL("./pose.html", scope).href;
const precache = ["./", "./index.html", "./pose.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png"].map((path) => new URL(path, scope).href);

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(precache)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith("pet2-static-") && key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

function staticAsset(url) {
  return url.origin === self.location.origin && (
    url.pathname.includes("/assets/") || url.pathname.includes("/icons/") || url.pathname.endsWith("/manifest.webmanifest")
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const key = url.pathname.endsWith("/pose.html") ? poseUrl : indexUrl;
          const cache = await caches.open(CACHE);
          await cache.put(key, response.clone());
        }
        return response;
      } catch {
        const cached = await caches.match(url.pathname.endsWith("/pose.html") ? poseUrl : indexUrl);
        return cached || Response.error();
      }
    })());
    return;
  }

  if (!staticAsset(url)) return; // API, chat e richieste personali passano direttamente alla rete.
  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok && response.type === "basic") {
      const cache = await caches.open(CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
