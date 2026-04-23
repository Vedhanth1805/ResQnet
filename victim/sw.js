/* ResQNet Service Worker v8 — Network-first for assets, offline-queue for SOS */

const CACHE_NAME = "resqnet-v8";

// ── Install — skip waiting immediately so new SW takes over right away ────────
self.addEventListener("install", () => self.skipWaiting());

// ── Activate — delete all old caches, take control ───────────────────────────
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// ── Fetch — NETWORK-FIRST for HTML/CSS/JS so code changes deploy instantly ───
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // SOS POST: try network, queue offline if fails
  if ((url.pathname === "/api/sos" || url.pathname === "/api/sos/") && event.request.method === "POST") {
    event.respondWith(networkOrQueue(event.request));
    return;
  }

  // API calls: always network (never cache API responses)
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(fetch(event.request).catch(() =>
      new Response(JSON.stringify({ error: "offline" }), {
        status: 503, headers: { "Content-Type": "application/json" }
      })
    ));
    return;
  }

  // Static assets (HTML, CSS, JS): NETWORK-FIRST with cache fallback
  // This ensures code fixes always deploy immediately
  if (event.request.method === "GET") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // Cache the fresh response
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return response;
        })
        .catch(() =>
          // Offline: fall back to cache
          caches.match(event.request).then((cached) => cached || caches.match("/"))
        )
    );
    return;
  }
});

// ── SOS Offline Queue ─────────────────────────────────────────────────────────
async function networkOrQueue(request) {
  try {
    const response = await fetch(request.clone());
    if (response.ok) return response;
    throw new Error("not ok");
  } catch {
    const body = await request.clone().json().catch(() => ({}));
    const timestamp = Date.now();
    const cache = await caches.open(CACHE_NAME);
    await cache.put(
      `/__sos_queue/${timestamp}`,
      new Response(JSON.stringify({ ...body, queued_at: timestamp }))
    );
    const clients = await self.clients.matchAll();
    clients.forEach((c) => c.postMessage({ type: "SOS_QUEUED", payload: body }));
    return new Response(
      JSON.stringify({ queued: true, message: "SOS queued — will send when reconnected" }),
      { status: 202, headers: { "Content-Type": "application/json" } }
    );
  }
}

// ── Background Sync — flush queued SOS on reconnect ──────────────────────────
self.addEventListener("sync", (event) => {
  if (event.tag === "sync-sos") event.waitUntil(flushQueue());
});

async function flushQueue() {
  const cache = await caches.open(CACHE_NAME);
  const keys = (await cache.keys()).filter((k) => k.url.includes("/__sos_queue/"));
  const origin = self.location.origin;
  for (const key of keys) {
    try {
      const payload = await (await cache.match(key)).json();
      const res = await fetch(`${origin}/api/sos/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        await cache.delete(key);
        const clients = await self.clients.matchAll();
        clients.forEach((c) => c.postMessage({ type: "SOS_SYNCED", payload }));
      }
    } catch {}
  }
}
