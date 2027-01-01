const cache = "aegis-drill-1798735951047";
const root = self.registration.scope;
const routes = new Map([
  [root, "./"],
  [root + "index.html", "./"],
  [root + "research/", "./research/"],
  [root + "research/index.html", "./research/"],
]);
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const store = await caches.open(cache);
      for (const [path, title] of [
        ["./", "AEGIS · Flood response drill"],
        ["./research/", "AEGIS · The last crossing"],
      ]) {
        const r = await fetch(path, { cache: "reload" });
        if (!r.ok || !(await r.clone().text()).includes(title))
          throw Error("Incomplete drill download");
        await store.put(path, r);
      }
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith("aegis-drill-") && name !== cache)
          await caches.delete(name);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  const path = routes.get(url.origin + url.pathname);
  if (e.request.mode === "navigate" && path)
    e.respondWith(
      (async () =>
        (await (await caches.open(cache)).match(path)) || fetch(e.request))(),
    );
});
