/// <reference lib="webworker" />
import { clientsClaim } from "workbox-core";
import { cleanupOutdatedCaches, precacheAndRoute } from "workbox-precaching";
import { registerRoute, setCatchHandler } from "workbox-routing";
import { CacheFirst, NetworkOnly, StaleWhileRevalidate } from "workbox-strategies";
import { ExpirationPlugin } from "workbox-expiration";

declare let self: ServiceWorkerGlobalScope;

self.skipWaiting();
clientsClaim();

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

const SENSITIVE_API_PREFIXES = [
  "/api/",
  "/socket.io/",
];

registerRoute(
  ({ url, request }) =>
    request.method !== "GET" ||
    SENSITIVE_API_PREFIXES.some((prefix) => url.pathname.startsWith(prefix)) ||
    url.origin !== self.location.origin,
  new NetworkOnly()
);

registerRoute(
  ({ request }) => request.destination === "font",
  new CacheFirst({
    cacheName: "briosolve-fonts-v1",
    plugins: [
      new ExpirationPlugin({
        maxEntries: 30,
        maxAgeSeconds: 60 * 60 * 24 * 365,
      }),
    ],
  })
);

registerRoute(
  ({ request, url }) =>
    request.destination === "image" && url.origin === self.location.origin,
  new CacheFirst({
    cacheName: "briosolve-images-v1",
    plugins: [
      new ExpirationPlugin({
        maxEntries: 100,
        maxAgeSeconds: 60 * 60 * 24 * 30,
      }),
    ],
  })
);

registerRoute(
  ({ request, url }) =>
    (request.destination === "script" || request.destination === "style") &&
    url.origin === self.location.origin,
  new StaleWhileRevalidate({
    cacheName: "briosolve-static-assets-v1",
  })
);

registerRoute(
  ({ request }) => request.mode === "navigate",
  new NetworkOnly()
);

setCatchHandler(async ({ request }) => {
  if (request.mode === "navigate") {
    const offlinePage = await caches.match("/offline.html");
    if (offlinePage) {
      return offlinePage;
    }
  }
  return Response.error();
});

self.addEventListener("push", (event) => {
  let data: { title?: string; body?: string; data?: Record<string, unknown> } = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch {
      data = { title: "New Notification", body: event.data.text() };
    }
  }

  const title = data.title || "New Notification";
  const options: NotificationOptions = {
    body: data.body || "You have a new update.",
    icon: "/favicon.svg",
    badge: "/favicon.svg",
    data: data.data || {},
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if ("focus" in client) {
            return client.focus();
          }
        }
        return self.clients.openWindow("/");
      })
  );
});
