/**
 * Offline worker for Atlas of Eras. Every path is relative to the scope, so the same file
 * works at `/atlas-of-eras/` on GitHub Pages and at `/` elsewhere.
 *
 * To drop everything that older releases stored, change VERSION.
 */
const PREFIX = 'atlas-of-eras-';
const VERSION = `${PREFIX}v5-1`;
const IMAGE_CACHE = `${VERSION}-images`;
const IMAGE_LIMIT = 120;
/** One build has about 25 files, so this keeps the last few releases. */
const ASSET_LIMIT = 150;

const SCOPE = new URL(self.registration.scope);
const SHELL_URL = SCOPE.href;
const ASSET_PATH = `${SCOPE.pathname}assets/`;
/** Wikimedia photos, CARTO images, and Esri satellite tiles. */
const IMAGE_HOSTS = /(^|\.)(wikimedia\.org|cartocdn\.com|arcgisonline\.com|arcgis\.com)$/;
/** The globe can't start without its CARTO style, so the style must not share a cache with tiles. */
const isMapStyle = ({ hostname, pathname }) =>
  hostname.endsWith('.cartocdn.com') && pathname.endsWith('.json');

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(fetch(SHELL_URL, { cache: 'no-cache' }).then(saveShell));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Other sites can share this origin on GitHub Pages, so leave their caches alone.
      const stale = (await caches.keys()).filter(
        (name) => name.startsWith(PREFIX) && name !== VERSION && name !== IMAGE_CACHE
      );
      await Promise.all(stale.map((name) => caches.delete(name)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);

  if (url.origin === SCOPE.origin) {
    if (request.mode === 'navigate') event.respondWith(networkFirst(event));
    else if (url.pathname.startsWith(ASSET_PATH)) event.respondWith(cacheFirst(event));
    else if (isPublicFile(url)) event.respondWith(staleWhileRevalidate(event, VERSION, ASSET_LIMIT));
    // The browser handles the rest, such as `/@vite` and `/src/` on a development server.
  } else if (url.protocol !== 'https:') {
    return;
  } else if (isMapStyle(url)) {
    event.respondWith(staleWhileRevalidate(event, VERSION, ASSET_LIMIT));
  } else if (IMAGE_HOSTS.test(url.hostname) && isImage(request, url)) {
    event.respondWith(staleWhileRevalidate(event, IMAGE_CACHE, IMAGE_LIMIT));
  }
});

/** Icons, the manifest, and files in `images/`. */
function isPublicFile({ pathname }) {
  if (!pathname.startsWith(SCOPE.pathname)) return false;
  return /^(images\/.+|icon-\d+\.svg|manifest\.webmanifest)$/.test(pathname.slice(SCOPE.pathname.length));
}

/** The map library loads tiles with `fetch`, so a tile has no image destination. */
function isImage(request, url) {
  return (
    request.destination === 'image' ||
    /\.(png|jpe?g|webp|gif|svg)$/i.test(url.pathname) ||
    /\/MapServer\/tile\//.test(url.pathname)
  );
}

/** A host that answers every path with `index.html` must not fill the cache with it. */
function isCacheable(response) {
  if (response.type === 'opaque') return true;
  return response.status === 200 && !/text\/html/.test(response.headers.get('content-type') ?? '');
}

async function networkFirst(event) {
  try {
    const response = await fetch(event.request);
    const { pathname } = new URL(event.request.url);
    const isShell = pathname === SCOPE.pathname || pathname === `${SCOPE.pathname}index.html`;
    if (isShell && response.status === 200) {
      event.waitUntil(saveShell(response.clone()).catch(() => undefined));
    }
    return response;
  } catch (error) {
    const shell = await (await caches.open(VERSION)).match(SHELL_URL);
    if (shell) return shell;
    throw error;
  }
}

async function cacheFirst(event) {
  const cached = await (await caches.open(VERSION)).match(event.request, { ignoreVary: true });
  if (cached) return cached;
  const response = await fetch(event.request);
  if (isCacheable(response)) event.waitUntil(put(VERSION, event.request, response.clone(), ASSET_LIMIT));
  return response;
}

async function staleWhileRevalidate(event, cacheName, limit) {
  const { request } = event;
  const match = await (await caches.open(cacheName)).match(request);
  // A script can't read an opaque copy that an `<img>` stored, so get a fresh one for it.
  const cached = match?.type === 'opaque' && request.mode === 'cors' ? undefined : match;
  const fresh = fetch(request).then((response) => {
    if (isCacheable(response)) event.waitUntil(put(cacheName, request, response.clone(), limit));
    return response;
  });
  if (!cached) return fresh;
  event.waitUntil(fresh.catch(() => undefined));
  return cached;
}

/** Stores a response and never rejects, because a full disk must not break the page. */
async function put(cacheName, key, response, limit) {
  try {
    const cache = await caches.open(cacheName);
    await cache.put(key, response);
    if (limit) await trim(cacheName, limit);
  } catch {
    // The page already has its response.
  }
}

const trimming = new Set();
/** Removes the oldest entries. A stored entry moves to the end each time it is refreshed. */
async function trim(cacheName, limit) {
  if (trimming.has(cacheName)) return;
  trimming.add(cacheName);
  try {
    const cache = await caches.open(cacheName);
    // More files can arrive during a pass, so look again before finishing.
    for (let pass = 0; pass < 3; pass++) {
      const keys = (await cache.keys()).filter((request) => request.url !== SHELL_URL);
      if (keys.length <= limit) return;
      await Promise.all(keys.slice(0, keys.length - limit).map((key) => cache.delete(key)));
    }
  } finally {
    trimming.delete(cacheName);
  }
}

/**
 * Stores a new release: first its files, then the page, so a stored page never points to files
 * that are missing. The names inside the scripts lead to the panels that load on demand, such
 * as the labs, so they also open offline.
 */
async function saveShell(response) {
  if (response.status !== 200) throw new Error(`The page returned ${response.status}`);
  const html = await response.clone().text();
  const cache = await caches.open(VERSION);
  const saved = await cache.match(SHELL_URL);
  if (saved && (await saved.text()) === html) return;

  const seen = new Set();
  const store = async (href) => {
    if (seen.has(href)) return;
    seen.add(href);
    let file = await cache.match(href, { ignoreVary: true });
    if (!file) {
      file = await fetch(href);
      if (!isCacheable(file)) return;
      await cache.put(href, file.clone());
    }
    // The page's own files are enough for visitors who ask their browser to save data.
    if (!href.endsWith('.js') || navigator.connection?.saveData) return;
    const names = (await file.text()).matchAll(/["'`]\.\/([\w.-]+-[\w-]{8}\.(?:js|css))["'`]/g);
    await Promise.allSettled([...names].map(([, name]) => store(new URL(name, href).href)));
  };
  const files = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)];
  await Promise.allSettled(files.map(([, path]) => store(new URL(path, SHELL_URL).href)));

  // One key for every chapter link, because the query string only sets the start view.
  await cache.put(SHELL_URL, response);
  await trim(VERSION, ASSET_LIMIT);
}
