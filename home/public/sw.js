// compu.tr is the landing page now; the IDE and the copy of its files kept for offline use moved to
// ide.compu.tr. A browser that kept the IDE here (the service worker the IDE had at compu.tr) is given
// this one on its next visit: it deletes the kept files, takes the open pages over, removes itself and
// reloads them, so that they come from the network (an old link then forwards to ide.compu.tr).
"use strict";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (ev) => ev.waitUntil((async () => {
  await self.clients.claim();
  for (const k of await caches.keys()) if (k.startsWith("computr-")) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: "window" })) c.navigate(c.url).catch(() => {});
})()));
