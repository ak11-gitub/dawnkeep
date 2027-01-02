// Fresh files when online, the saved copy when not.
const CACHE = "dawnkeep-10";
const FILES = ["./", "app.js", "core.js", "ui.js", "help.js", "study.js", "lessons.js", "maths.js", "french.js", "languages.js", "routine.js", "next.js", "phone.js", "scenes.js", "audio.js", "recording.js", "style.css", "manifest.webmanifest", "icon-180.png"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("dawnkeep-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(e.request.url, { cache: "no-cache", signal: AbortSignal.timeout(4000) });
      if (fresh.ok) e.waitUntil(cache.put(e.request, fresh.clone()));
      return fresh;
    } catch {
      return (await cache.match(e.request, { ignoreSearch: true })) ?? Response.error();
    }
  })());
});
