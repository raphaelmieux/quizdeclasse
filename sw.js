// Guarda o app no aparelho para funcionar sem internet.
// Entrega a cópia guardada na hora e busca a versão nova para a próxima visita.
const CACHE = 'quizdeclasse-v34';
const ARQUIVOS = ['./', 'privacidade.html', 'termos.html', 'css/app.css', 'css/arte.css', 'css/largo.css', 'js/sprites.js', 'img/arte.png', 'img/inicio.png', 'img/capa.png', 'img/ilhas.png', 'img/logo.png', 'img/drive.png', 'img/fogueira-acesa.png', 'img/fogueira-brasa.png', 'js/app.js', 'js/config.js', 'js/motor.js', 'js/arte.js', 'js/simbolos.js', 'js/som.js', 'js/voz.js', 'js/certificado.js', 'js/qr.js', 'js/backup.js',
  'data/amigo.json', 'data/amigo-da-natureza.json',
  'data/companheiro.json', 'data/companheiro-de-excursionismo.json', 'data/pesquisador.json', 'data/pesquisador-de-campo-e-bosque.json', 'data/pioneiro.json', 'data/pioneiro-de-novas-fronteiras.json', 'data/excursionista.json', 'data/excursionista-na-mata.json', 'data/guia.json', 'data/guia-de-exploracao.json', 'audio/certo.mp3', 'audio/errado.mp3', 'audio/fim.mp3', 'audio/festa.mp3', 'audio/combo.mp3', 'audio/tique.mp3', 'fonts/jersey.woff2', 'fonts/pressstart.woff2',
  'manifest.webmanifest', 'icons/icone-192.png', 'icons/favicon.png'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' }))).then(() => { for (const n of ['trilha', 'trilha-2', 'trilha-3']) c.add(`audio/${n}.mp3`).catch(() => {}); })).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((ks) => Promise.all(ks.filter((k) => k.startsWith('quizdeclasse-') && k !== CACHE).map((k) => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const guardada = await c.match(e.request, { ignoreSearch: true });
    const rede = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (guardada) { e.waitUntil(rede.catch(() => {})); return guardada; }
    return rede;
  }));
});
