// Saint Shields — Strumenti: funzionamento offline.
// Se aggiungi o togli file dal sito, aggiorna l'elenco FILES e aumenta VERSION.
const VERSION = 'v12';
const CACHE = 'saint-shields-' + VERSION;
const FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "apple-touch-icon.png",
  "favicon-32.png",
  "logo-320.jpg",
  "locandina-tappa.html",
  "locandina-gioco-libero.html",
  "locandina-gioco-libero-senza-box.html",
  "locandina-appuntamenti-mese.html",
  "locandina-torneo-3on3.html",
  "locandina-premi.html",
  "locandina-regole-custom.html",
  "classifica-lega.html",
  "locandina-reclutamento.html",
  "post-finalista-beyblade.html",
  "lega-beyblade-x.xlsx",
  "classifica-generale.xlsx",
  "senza-top-cut.xlsx",
  "senza-punti-match.xlsx",
  "essenziale.xlsx"
];
const SLOW_MS = 4000;   // con la rete lenta, dopo 4 secondi si usa la copia salvata

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // se un file manca o non si scarica, gli altri vengono salvati lo stesso
    await Promise.allSettled(FILES.map(u => cache.add(new Request(u, { cache: 'reload' }))));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if (k.startsWith('saint-shields-') && k !== CACHE) await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

// l'hub si apre da indirizzi diversi (/, /?source=pwa, /index.html): tutti usano la stessa copia salvata
const isHub = u => u.pathname.endsWith('/') || u.pathname.endsWith('/index.html');

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  // i caratteri di Google e tutto cio' che e' fuori dal sito: se ne occupa il browser
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(answer(e, req, req.mode === 'navigate' && isHub(url) ? 'index.html' : req));
});

// Prima la rete (cosi' gli aggiornamenti si vedono subito); se manca o e' lenta, la copia salvata.
async function answer(e, req, key) {
  const cache = await caches.open(CACHE);
  const net = fetch(req, { cache: 'no-cache' }).then(res => {
    if (res.ok) cache.put(key, res.clone()).catch(() => {});
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  try {
    return await Promise.race([net, new Promise((_, no) => setTimeout(no, SLOW_MS))]);
  } catch (err) {
    return (await cache.match(key)) || net;
  }
}
