const CACHE = "shell-1";
const SHELL = "/";

function isComplete(response) {
  return response.status === 200 && !response.redirected;
}

async function download(url, init) {
  const response = await fetch(url, init);
  if (!isComplete(response)) throw new Error(`${url} answered ${response.status}`);
  return response;
}

function lookup(cache, key) {
  return cache.match(key, { ignoreVary: true });
}

function filesIn(html) {
  return new Set([...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map((match) => match[1]));
}

async function store(cache, url) {
  await cache.put(url, await download(url));
}

async function prune(cache, keep) {
  const stale = (await cache.keys()).filter(({ url }) => !keep.has(new URL(url).pathname));
  await Promise.all(stale.map((request) => cache.delete(request)));
}

async function announceUpdate() {
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  for (const client of windows) client.postMessage({ type: "updated" });
}

async function updateShell() {
  const cache = await caches.open(CACHE);
  const fresh = await download(SHELL, { cache: "no-cache" });
  const html = await fresh.clone().text();
  const cached = await lookup(cache, SHELL);
  if (cached && (await cached.text()) === html) return;

  const files = filesIn(html);
  await Promise.all([...files].map((url) => store(cache, url)));
  await cache.put(SHELL, fresh);
  await prune(cache, new Set([SHELL, ...files]));
  if (cached) await announceUpdate();
}

let updating;

function updateOnce() {
  updating ??= updateShell().finally(() => {
    updating = undefined;
  });
  return updating;
}

function checkQuietly() {
  return updateOnce().catch((error) => console.warn("Work Track update check failed:", error));
}

async function dropOtherCaches() {
  const names = (await caches.keys()).filter((name) => name !== CACHE);
  await Promise.all(names.map((name) => caches.delete(name)));
}

async function answerNavigation(request) {
  return (await lookup(await caches.open(CACHE), SHELL)) ?? fetch(request);
}

async function answerFile(event) {
  const cache = await caches.open(CACHE);
  const cached = await lookup(cache, event.request);
  if (cached) return cached;
  const response = await fetch(event.request);
  if (isComplete(response)) event.waitUntil(cache.put(event.request, response.clone()));
  return response;
}

self.addEventListener("install", (event) => {
  event.waitUntil(updateOnce().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(dropOtherCaches().then(() => self.clients.claim()));
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "check") event.waitUntil(checkQuietly());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (request.mode !== "navigate") {
    event.respondWith(answerFile(event));
    return;
  }
  const answer = answerNavigation(request);
  event.respondWith(answer);
  event.waitUntil(answer.then(checkQuietly, checkQuietly));
});
