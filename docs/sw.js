// Opens from the saved copy, so it starts just as fast with no signal. Each release has its own complete copy:
// change CACHE and every file is fetched again, so old and new files never mix.
const CACHE = "dawnkeep-11";
const FILES = ["./", "app.js", "core.js", "ui.js", "help.js", "study.js", "lessons.js", "maths.js", "french.js", "languages.js", "routine.js", "next.js", "phone.js", "scenes.js", "audio.js", "recording.js", "style.css", "manifest.webmanifest", "icon-180.png"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("dawnkeep-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((saved) => saved ?? fetch(e.request)));
});
