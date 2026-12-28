// Keeps a copy of the site in the visitor's browser, so that it works without a connection. Pages always
// come from the network first, so a visitor who is online never sees an old one. scripts/offline.js fills
// in the two values below and writes this file to build/sw.js.
//
// To turn this off for good, don't just delete the file: browsers that have it would keep using it.
// Publish one that says only: self.registration.unregister();
const CACHE = '__CACHE__'; // a new name for every version of the site
const FILES = __FILES__;
// GitHub Pages lets browsers reuse a page for 10 minutes without asking. This makes them ask.
const FRESH = { cache: 'no-cache' };
const PATIENCE = 4000; // how long to wait for a slow connection when there is a copy, in milliseconds

self.addEventListener('install', (event) => {
	event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, FRESH)))));
});

// Runs once no page is using the version before this one, so its files can go.
self.addEventListener('activate', (event) => {
	event.waitUntil(caches.keys()
		.then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))))
		.then(() => self.clients.claim()));
});

const copy = (request) => caches.match(request, { ignoreSearch: true, ignoreVary: true });

async function fromNetwork(request) {
	const response = await fetch(request, FRESH);
	if (response.status === 200 && !response.redirected) {
		const cache = await caches.open(CACHE);
		// Not waited for, and it doesn't matter if the visitor's disk is full.
		cache.put(request.url.split('?')[0], response.clone()).catch(() => {});
	}
	return response;
}

async function answer(request, fixed) {
	const saved = await copy(request);
	if (saved && fixed) return saved;
	const network = fromNetwork(request);
	if (!saved) return network;
	const slow = new Promise((resolve) => { setTimeout(resolve, PATIENCE, saved); });
	return Promise.race([network.catch(() => saved), slow]);
}

self.addEventListener('fetch', (event) => {
	const { request } = event;
	const url = new URL(request.url);
	if (request.method !== 'GET' || url.origin !== self.location.origin || request.headers.has('range')) return;
	// Files in /assets/ have a new name whenever they change, so a copy is as good as the original.
	event.respondWith(answer(request, url.pathname.startsWith('/assets/')));
});
