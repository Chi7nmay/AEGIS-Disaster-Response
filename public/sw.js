const prefix = "nashik-" + self.registration.scope + "-",
  cache = prefix + "33f44cf460568d";
self.oninstall = (e) =>
  e.waitUntil(
    (async () => {
      const r = await fetch("./index.html", { cache: "reload" });
      if (!r.ok || !(await r.clone().text()).includes("Nashik training desk"))
        throw Error();
      await (await caches.open(cache)).put("./index.html", r);
      await self.skipWaiting();
    })(),
  );
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith(prefix) && k !== cache) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
self.onfetch = (e) => {
  if (
    e.request.mode === "navigate" &&
    ["", "index.html"].some(
      (x) =>
        new URL(x, self.registration.scope).pathname ===
        new URL(e.request.url).pathname,
    )
  )
    e.respondWith(
      (async () =>
        (await (await caches.open(cache)).match("./index.html")) ||
        fetch(e.request))(),
    );
};
