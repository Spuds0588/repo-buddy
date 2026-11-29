'use strict';

const LOG = '[RepoBuddy:SW]';
const CACHE = 'repobuddy-shell-v2';
const APP = './app.html';
const SHELL = [
  './',
  './index.html',
  './app.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/favicon-32.png',
  './icons/apple-touch-icon.png'
];
const SHARE_DB = 'repobuddy-share-db';
const SHARE_STORE = 'inbox';

/* ---------- lifecycle ---------- */

self.addEventListener('install', (event) => {
  console.log(LOG, 'install');
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .catch((err) => console.log(LOG, 'precache failed', err && err.message))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  console.log(LOG, 'activate');
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.indexOf('repobuddy-') === 0 && key !== CACHE)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

/* ---------- fetch ---------- */

self.addEventListener('fetch', (event) => {
  const request = event.request;
  let url;
  try { url = new URL(request.url); } catch { return; }

  const sharePath = new URL('./share-target', self.location.href).pathname;

  if (request.method === 'POST' && url.origin === self.location.origin && url.pathname === sharePath) {
    event.respondWith(handleShareTarget(request));
    return;
  }

  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(new URL('./', self.location.href).pathname) !== 0) return;

  event.respondWith(networkFirst(request));
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch (err) {
    const hit = await cache.match(request, { ignoreSearch: true });
    if (hit) return hit;
    if (request.mode === 'navigate') {
      const url = new URL(request.url);
      const wantsApp = /app\.html$/.test(url.pathname) || url.search.indexOf('shared') >= 0;
      const shell = await cache.match(wantsApp ? APP : './index.html');
      if (shell) return shell;
    }
    return new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
  }
}

/* ---------- web share target ---------- */

async function handleShareTarget(request) {
  try {
    const form = await request.formData();
    const files = form.getAll('files').filter((f) => f && typeof f === 'object' && typeof f.size === 'number' && f.size > 0);
    const payload = {
      title: String(form.get('title') || ''),
      text: String(form.get('text') || ''),
      url: String(form.get('url') || ''),
      files,
      ts: Date.now()
    };
    console.log(LOG, 'share target POST', {
      title: !!payload.title,
      hasText: !!payload.text,
      url: payload.url,
      files: files.map((f) => ({ name: f.name, size: f.size, type: f.type }))
    });
    await putPending(payload);
    return Response.redirect(new URL('./app.html?shared=1', self.location.href).href, 303);
  } catch (err) {
    console.log(LOG, 'share target failed', err && err.message);
    return Response.redirect(new URL('./app.html?shareerror=1', self.location.href).href, 303);
  }
}

/* ---------- indexeddb inbox ---------- */

function idbOpen() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(SHARE_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(SHARE_STORE)) db.createObjectStore(SHARE_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB unavailable'));
  });
}

async function putPending(payload) {
  const db = await idbOpen();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(SHARE_STORE, 'readwrite');
    tx.objectStore(SHARE_STORE).put(payload, 'pending');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('share write aborted'));
  });
  db.close();
}
