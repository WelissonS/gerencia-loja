/* Gerência da Loja: guarda o aplicativo no aparelho para ele abrir mesmo sem internet.
   Com internet, sempre busca a versão mais nova do site (e atualiza a cópia guardada).
   Sem internet, usa a cópia guardada. Os dados da tabela não passam por aqui: ficam no aparelho. */
const CACHE = 'painel-loja-v1';
const ARQUIVOS = ['./', './index.html', './manifest.json', './icone-192.png', './icone-512.png', './icone-maskable-512.png'];

self.addEventListener('install', evento => {
  evento.waitUntil(
    caches.open(CACHE)
      .then(cache => Promise.all(ARQUIVOS.map(url => cache.add(url).catch(() => {})))) // um arquivo faltando não impede o resto
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', evento => {
  evento.waitUntil(
    caches.keys()
      .then(nomes => Promise.all(nomes.filter(n => n.startsWith('painel-loja-') && n !== CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', evento => {
  const pedido = evento.request;
  if (pedido.method !== 'GET' || new URL(pedido.url).origin !== self.location.origin) return;
  evento.respondWith(
    fetch(pedido)
      .then(resposta => {
        if (resposta.ok && resposta.type === 'basic') {
          const copia = resposta.clone();
          caches.open(CACHE).then(cache => cache.put(pedido, copia)).catch(() => {});
        }
        return resposta;
      })
      .catch(() =>
        caches.match(pedido, { ignoreSearch: true })
          .then(r => r || (pedido.mode === 'navigate' ? caches.match('./index.html').then(x => x || caches.match('./')) : undefined))
          .then(r => r || Response.error())
      )
  );
});
