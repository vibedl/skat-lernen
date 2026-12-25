// Offline-Unterstützung: alle App-Dateien werden beim ersten Besuch gespeichert.
// Bei jeder Änderung an Dateien VERSION erhöhen – und die gleiche Nummer in index.html (?v=…) eintragen.
const VERSION = "skat-lernen-v9";
const DATEIEN = [
  "./", "index.html", "style.css", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png",
  "js/app.js", "js/ui.js", "js/engine.js", "js/deck.js", "js/skatregeln.js", "js/skatki.js",
  "js/aufgaben.js", "js/lernen.js", "js/glossar.js", "js/buehne.js", "js/spiel.js", "js/spass.js",
  "js/loeser.js", "js/blatt.js", "js/gewichte.js", "js/meister.js", "js/raetsel.js", "js/denker.js", "js/denker-aufgaben.js", "js/denker-worker.js",
];
const SCHRIFT = ["fonts.googleapis.com", "fonts.gstatic.com"], SCHRIFTLAGER = "skat-lernen-schrift";
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("skat-lernen") && k !== VERSION && k !== SCHRIFTLAGER).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  // Schrift: einmal laden, dann vom Gerät – auch ohne Netz
  if (SCHRIFT.includes(url.hostname)) {
    e.respondWith(caches.open(SCHRIFTLAGER).then(async (c) => (await c.match(e.request)) ?? fetch(e.request).then((a) => { if (a.ok || a.type === "opaque") c.put(e.request, a.clone()); return a; })));
    return;
  }
  if (url.origin !== location.origin) return;
  // Netz zuerst und immer beim Server nachfragen, damit nie alte und neue Dateien gemischt werden; Cache nur ohne Verbindung.
  e.respondWith(
    fetch(e.request.url, { cache: "no-cache", credentials: "same-origin" }).then((antwort) => {
      if (antwort.ok) { const kopie = antwort.clone(); caches.open(VERSION).then((c) => c.put(e.request, kopie)); }
      return antwort;
    }).catch(() => caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true }))),
  );
});
