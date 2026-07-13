self.addEventListener('install', (e) => {
    console.log('[Service Worker] Install');
});

self.addEventListener('fetch', (e) => {
    // Basic network-first strategy for WebSockets/dynamic content compatibility
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});