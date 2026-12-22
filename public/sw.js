// compu.tr service worker: keeps the site's files in the browser, so a visit after the first one
// starts from local copies and the site also opens offline.
//
// sw-manifest.json (scripts/build-site.py) lists every served file with a hash of its bytes. On
// each visit to a page the worker asks the network for the manifest once (one small request) and
// then answers every listed file from its cache when the cached copy has that hash; a changed or
// missing file comes from the network and is kept. Without a network the cached manifest is used.
// Once a workspace's compiler is ready the page asks for the "core" files of that workspace (the
// pages' modules, the compiler, the editor), so it works offline from then on. Files that are not listed
// (tests, the Cloudflare beacon) and requests that are not plain GETs pass through untouched.
"use strict";

const CACHE = "computr-files-v1";
const MANIFEST = "/sw-manifest.json";
const HASH = "x-computr-hash";
const MANIFEST_WAIT = 2500;      // ms to wait for a fresh manifest before using the cached one

let manifest = null;             // { version, files: { path: hash }, core: [path] }
let manifestP = null;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (ev) => ev.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("computr-") && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

// the path a file is kept under: "/" and "/embed/" are their index.html
function keyOf(url) {
  const p = url.pathname;
  return p.endsWith("/") ? p + "index.html" : p;
}
// the address a kept file is fetched from: the server answers /x/index.html with a redirect to /x/,
// and /x.html with a redirect to /x
function urlOf(key) {
  if (key.endsWith("/index.html")) return key.slice(0, -"index.html".length);
  return key.endsWith(".html") ? key.slice(0, -".html".length) : key;
}

async function cachedManifest() {
  const r = await (await caches.open(CACHE)).match(MANIFEST);
  return r ? r.json() : null;
}

// a fresh manifest from the network (kept for offline use); on failure or after MANIFEST_WAIT the
// cached one, and the fresh one replaces it when it arrives
function refreshManifest() {
  const net = fetch(MANIFEST, { cache: "no-cache" }).then(async (r) => {
    if (!r.ok) throw new Error(r.status);
    const m = await r.clone().json();
    await (await caches.open(CACHE)).put(MANIFEST, r);
    manifest = m;
    return m;
  });
  const fallback = new Promise((res) => setTimeout(res, MANIFEST_WAIT)).then(cachedManifest);
  manifestP = Promise.race([net, fallback.then((m) => m || net)]).catch(cachedManifest).then((m) => (manifest = m || manifest));
  return manifestP;
}

function currentManifest() {
  if (manifest) return Promise.resolve(manifest);
  return manifestP || (manifestP = cachedManifest().then((m) => m || refreshManifest()).then((m) => (manifest = m)));
}

async function hashOf(buf) {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", buf));
  let s = "";
  for (let i = 0; i < 8; i++) s += d[i].toString(16).padStart(2, "0");
  return s;
}

// fetches a file and keeps a copy, labelled with the hash of what actually came (so a copy that does
// not match the manifest, fetched while a new release was going out, is fetched again next time).
// The answer goes back at once (a WebAssembly module compiles while it downloads); the copy is
// kept as it arrives, under keep (a promise the caller hands to waitUntil).
async function fetchAndKeep(key, request) {
  const res = await fetch(request || urlOf(key), request ? undefined : { cache: "no-cache" });
  if (res.status !== 200 || res.redirected || res.type !== "basic") return { res, keep: Promise.resolve() };
  const copy = res.clone();
  const keep = (async () => {
    const body = await copy.arrayBuffer();
    const headers = new Headers(copy.headers);
    headers.delete("content-encoding");    // the body is already decoded
    headers.delete("content-length");
    headers.set(HASH, await hashOf(body));
    await (await caches.open(CACHE)).put(key, new Response(body, { status: 200, statusText: copy.statusText, headers }));
  })().catch(() => {});
  return { res, keep };
}

async function answer(event, key, navigation) {
  const m = navigation ? await refreshManifest() : await currentManifest();
  if (m && !m.files[key] && m.files[key + ".html"]) key += ".html";     // /embed/terminal
  const want = m && m.files[key];
  if (!want) return fetch(event.request);
  const cache = await caches.open(CACHE);
  const hit = await cache.match(key);
  if (hit && hit.headers.get(HASH) === want) return hit;
  try {
    const { res, keep } = await fetchAndKeep(key, event.request);
    event.waitUntil(keep);
    return res;
  } catch (e) {
    if (hit) return hit;     // offline: an older copy is better than none
    throw e;
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || req.headers.has("range")) return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname === MANIFEST || url.pathname === "/sw.js") return;
  if (url.pathname.startsWith("/__tests/") || url.pathname.startsWith("/cdn-cgi/")) return;
  event.respondWith(answer(event, keyOf(url), req.mode === "navigate"));
});

// the page asks for the core files once it has started (so they do not compete with its own loading)
let precaching = null;
async function precache(groups) {
  const m = await currentManifest();
  if (!m) return;
  const cache = await caches.open(CACHE);
  const todo = [];
  const keys = new Set(groups.flatMap((g) => m.core[g] || []));
  for (const key of keys) {
    const want = m.files[key];
    if (!want) continue;
    const hit = await cache.match(key);
    if (!hit || hit.headers.get(HASH) !== want) todo.push(key);
  }
  // a few at a time, so the network stays free for what the user does
  for (let i = 0; i < todo.length; i += 4) await Promise.all(todo.slice(i, i + 4).map((k) => fetchAndKeep(k).then((f) => f.keep, () => {})));
  // files the current release no longer has
  for (const req of await cache.keys()) {
    const key = new URL(req.url).pathname;
    if (key !== MANIFEST && !m.files[key]) await cache.delete(req);
  }
}
// message: { precache: ["common", "java"] }
self.addEventListener("message", (ev) => {
  const groups = ev.data && ev.data.precache;
  if (!Array.isArray(groups)) return;
  ev.waitUntil(precaching = (precaching || Promise.resolve()).then(() => precache(groups)).catch(() => {}));
});
