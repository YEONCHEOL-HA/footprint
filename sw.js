/* 앱 화면은 저장해 둔 것을 먼저 쓴다. 새 버전은 큰 파일까지 다 받은 뒤에만 바뀐다 */
const VERSION = "footprint-cdbd45b025", BIG = "footprint-big", BIG_FILES = ["model.gpu.enc?v=fed842242b", "cpu-model.enc?v=871254a5d0", "cpu-wasm.gz?v=67619cf823"];
const SHELL = ["./", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png",
  "ort.wasm.min.js", "ort-wasm-simd-threaded.mjs"];
self.addEventListener("install", e => e.waitUntil((async () => {
  const c = await caches.open(VERSION);
  await c.addAll(SHELL.map(u => new Request(u, {cache: "reload"})));
  const big = await caches.open(BIG);
  const old = (await big.keys()).map(q => new URL(q.url).pathname);
  if (old.length)                                  // 쓰던 폰이면 새 모델도 미리 받는다. CPU용은 쓰던 폰만
    for (const [i, u] of BIG_FILES.entries())
      if ((i === 0 || old.includes(new URL(u, self.registration.scope).pathname)) && !(await big.match(u))) await big.add(new Request(u, {cache: "reload"}));
  await self.skipWaiting();
})()));
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("footprint-") && k !== VERSION && k !== BIG) await caches.delete(k);
  const big = await caches.open(BIG), keep = new Set(BIG_FILES.map(u => new URL(u, self.registration.scope).href));
  for (const q of await big.keys()) if (!keep.has(q.url)) await big.delete(q);
  await self.clients.claim();
})()));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    if (/icon-\d+\.png|manifest/.test(e.request.url)) {      // 아이콘은 인터넷이 되면 항상 새것을 쓴다
      try { const r = await fetch(e.request, {cache: "no-cache"}); if (r.ok) return r; } catch (x) {}
      return (await c.match(e.request, {ignoreSearch: true})) || Response.error();
    }
    const hit = e.request.mode === "navigate" ? await c.match("./") : await c.match(e.request);
    return hit || fetch(e.request);
  })());
});
