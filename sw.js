/* Service worker: permite instalar o app e guarda no celular a página e o rito, para abrir sem internet.
   Ao mudar index.html ou rito.html, aumente o número em CACHE. */
const CACHE = 'ministros-v3';
const ARQUIVOS = ['./', './index.html', './rito.html', './manifest.webmanifest', './icone-192.png', './icone-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // o app do Google não passa por aqui
  if (u.searchParams.has('rede')) return;                                   // teste de sinal: sempre pela internet
  e.respondWith(responder(e));
});
/* tenta a versão nova primeiro; sem resposta em 4 segundos, usa a que está guardada */
async function responder(e) {
  const guardada = await caches.match(e.request, { ignoreSearch: true });
  const rede = fetch(e.request).then(async r => {
    if (r.ok) { const c = await caches.open(CACHE); await c.put(e.request, r.clone()); }
    return r;
  });
  e.waitUntil(rede.catch(() => {}));
  if (!guardada) return rede;
  const demora = new Promise(ok => setTimeout(() => ok(guardada), 4000));
  return Promise.race([rede.catch(() => guardada), demora]);
}
