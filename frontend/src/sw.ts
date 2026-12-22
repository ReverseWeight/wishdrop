/// <reference lib="webworker" />
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { NetworkFirst } from 'workbox-strategies';

declare const self: ServiceWorkerGlobalScope;

// The app shell (HTML, JS, CSS, fonts) is cached at install time, so the app opens offline.
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), { denylist: [/^\/api/] }));

// The wishlist comes from the network, but the last copy is shown when offline.
registerRoute(({ url }) => url.pathname === '/api/wishlist', new NetworkFirst({ cacheName: 'api' }));
// The public home too, so the last offers seen are shown offline.
registerRoute(({ url }) => url.pathname === '/api/home', new NetworkFirst({ cacheName: 'home' }));

self.addEventListener('push', (event) => {
  const data = event.data?.json() ?? { title: 'WishDrop', body: 'Un gioco è sceso di prezzo', url: '/' };
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      data: { url: data.url },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data?.url ?? '/'));
});
