/* Fitness4Me – service worker: makes the app work offline.
   You never need to edit this file. Upload a new index.html and the app
   notices the new version by itself and offers a "Reload" button. */
const CACHE = 'f4m-app-v1';
const SCOPE = self.registration.scope;
const APP_PAGE = new URL('index.html', SCOPE).href;
const CORE = ['index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png']
    .map(p => new URL(p, SCOPE).href);

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE)
            .then(cache => Promise.all(CORE.map(url => cache.add(new Request(url, { cache: 'reload' })).catch(() => null))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(k => k.startsWith('f4m-') && k !== CACHE).map(k => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('message', event => { if (event.data === 'skipWaiting') self.skipWaiting(); });

function isAppPage(request) {
    if (request.mode === 'navigate') return true;
    const url = new URL(request.url);
    return url.origin === self.location.origin && (url.href.split(/[?#]/)[0] === APP_PAGE || url.href.split(/[?#]/)[0] === SCOPE);
}

async function notifyUpdated() {
    const clients = await self.clients.matchAll({ type: 'window' });
    clients.forEach(c => c.postMessage({ type: 'f4m-updated' }));
}

// App page: open instantly from the cache, refresh the cache in the background,
// and tell the open app when a newer version was downloaded.
async function servePage(event) {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(APP_PAGE);
    const refresh = fetch(APP_PAGE, { cache: 'no-cache' }).then(async response => {
        if (response && response.ok) {
            const toStore = response.clone();
            if (cached) {
                const [oldText, newText] = await Promise.all([cached.clone().text(), response.clone().text()]);
                await cache.put(APP_PAGE, toStore);
                if (oldText !== newText) await notifyUpdated();
            } else {
                await cache.put(APP_PAGE, toStore);
            }
        }
        return response;
    }).catch(() => null);
    if (cached) { event.waitUntil(refresh); return cached; }
    const fresh = await refresh;
    return fresh || new Response('Fitness4Me is offline. Open it once while online so it can be saved on this device.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

// Other files (icons, manifest): cache first, fall back to the network.
async function serveAsset(request) {
    const cached = await caches.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response && response.ok) { const copy = response.clone(); caches.open(CACHE).then(c => c.put(request, copy)).catch(() => {}); }
    return response;
}

self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET') return;
    if (new URL(request.url).origin !== self.location.origin) return;
    event.respondWith(isAppPage(request) ? servePage(event) : serveAsset(request));
});
