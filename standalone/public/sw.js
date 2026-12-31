const cache = "aegis-drill-1798209636873";
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const r = await fetch("./", { cache: "reload" });
      if (
        !r.ok ||
        !(await r.clone().text()).includes("AEGIS · Flood response drill")
      )
        throw Error("Could not cache drill");
      await (await caches.open(cache)).put("./", r);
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
  if (
    e.request.mode === "navigate" &&
    [self.registration.scope, self.registration.scope + "index.html"].includes(
      url.origin + url.pathname,
    )
  )
    e.respondWith(
      (async () =>
        (await (await caches.open(cache)).match("./")) || fetch(e.request))(),
    );
});
