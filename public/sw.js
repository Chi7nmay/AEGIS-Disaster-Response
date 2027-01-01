const version="922285f8d20ef7adf7cb9ace84ddb64142b1c773111480eced0df0cf92ea472f", files=["index.html","training.html","supply.css","workspace.js","inter.woff2","manifest.webmanifest","icon.svg","THIRD-PARTY.txt","supply.js","supply-jsQR.js","supply-chunk.js","nashik/","portland/","research/"];
const root = self.registration.scope,
  prefix = "aegis-unified-" + root + "-",
  name = prefix + version;
self.oninstall = (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(name);
      await cache.addAll(
        files.map((f) => new Request(new URL(f, root), { cache: "reload" })),
      );
      await self.skipWaiting();
    })(),
  );
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== name) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
self.onfetch = (e) => {
  if (!e.request.url.startsWith(root) || e.request.method !== "GET") return;
  let path = e.request.url.slice(root.length).split("?")[0] || "index.html";
  if (path.endsWith("/index.html")) path = path.slice(0, -10);
  if (files.includes(path))
    e.respondWith(
      caches
        .open(name)
        .then(async (c) => (await c.match(root + path)) || fetch(e.request)),
    );
};
