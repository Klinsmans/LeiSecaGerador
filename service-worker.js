/**
 * Service Worker — Lei Seca no Bolso (PWA Offline-First)
 * Faz pré-cache do App Shell e de todos os arquivos listados em dados/indice.json.
 */

const CACHE_NAME = 'leiseca-pwa-v6';

const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './dados/indice.json'
];

function extrairCaminhosDados(indiceData) {
  let lista = [];
  if (Array.isArray(indiceData)) {
    lista = indiceData;
  } else if (indiceData && typeof indiceData === 'object') {
    lista = indiceData.arquivos || indiceData.materias || [];
  }

  return lista
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item === 'object') {
        return String(item.arquivo || item.path || item.url || '').trim();
      }
      return '';
    })
    .filter(Boolean)
    .map((caminho) => {
      const limpo = caminho.replace(/^\.?\//, '');
      return limpo.startsWith('dados/') ? `./${limpo}` : `./dados/${limpo}`;
    });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await cache.addAll(APP_SHELL);

      // Pré-carrega também todos os JSONs de matérias listados no índice para uso 100% offline imediato
      try {
        const respIndice = await fetch('./dados/indice.json', { cache: 'no-cache' });
        if (respIndice.ok) {
          await cache.put('./dados/indice.json', respIndice.clone());
          const indiceJson = await respIndice.json();
          const arquivosMaterias = extrairCaminhosDados(indiceJson);
          await Promise.allSettled(
            arquivosMaterias.map((url) => cache.add(url))
          );
        }
      } catch (err) {
        // Caso instale com conexão instável, mantém o App Shell garantido
      }

      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const chaves = await caches.keys();
      await Promise.all(
        chaves
          .filter((chave) => chave !== CACHE_NAME)
          .map((chaveAntiga) => caches.delete(chaveAntiga))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const mesmaOrigem = url.origin === self.location.origin;

  // Para os JSONs da pasta /dados: Network-First com fallback para o Cache
  // (permite receber novos artigos quando online e garante leitura integral quando offline)
  if (mesmaOrigem && url.pathname.includes('/dados/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const respostaRede = await fetch(request);
          if (respostaRede && respostaRede.ok) {
            cache.put(request, respostaRede.clone());
          }
          return respostaRede;
        } catch (err) {
          const respostaCache = await cache.match(request);
          if (respostaCache) return respostaCache;
          throw err;
        }
      })()
    );
    return;
  }

  // Para App Shell e fontes: Stale-While-Revalidate (resposta imediata offline)
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const emCache = await cache.match(request);

      const buscaRede = fetch(request)
        .then((respostaRede) => {
          if (respostaRede && (respostaRede.ok || respostaRede.type === 'opaque')) {
            cache.put(request, respostaRede.clone());
          }
          return respostaRede;
        })
        .catch(() => null);

      if (emCache) {
        return emCache;
      }

      const resposta = await buscaRede;
      if (resposta) return resposta;

      // Fallback para navegação offline na raiz
      if (request.mode === 'navigate') {
        const indexCache = await cache.match('./index.html');
        if (indexCache) return indexCache;
      }

      return new Response('Offline', { status: 503, statusText: 'Offline' });
    })()
  );
});
