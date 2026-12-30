const CACHE_NAME = 'mahasharyat-v12-release';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './mahasharyat-logo.png',
  './studio/DecoderSolution-light.svg',
  './studio/DecoderSolution.svg',
  './studio/DecoderSolution.png',
  './icon-192.png',
  './icon-512.png',
  './maskable.png',
  './models/farmer.glb',
  './models/khillar_bull_race_rival.glb',
  './models/marwari_horse_race_rival.glb',
  './models/chhakda_cart_race_rival.glb',
  './models/khillar_bull_rival.glb',
  './models/marwari_horse_rival.glb',
  './models/chhakda_cart_rival.glb',
  './models/khillar_bull.glb',
  './models/marwari_horse.glb',
  './models/chhakda_cart.glb',
  './models/start_gate.glb',
  './models/finish_arch.glb',
  './models/spectator_mandap.glb',
  './models/trackside_crowd.glb',
  './models/trackside_crowd_distant.glb',
  './models/marathi_band_distant.glb',
  './models/spectator_mandap_distant.glb',
  './models/trackside_crowd_far.glb',
  './models/marathi_band_far.glb',
  './models/spectator_mandap_far.glb',
  './models/marathi_band.glb',
  './models/village_temple.glb',
  './models/banyan_tree.glb',
  './models/coconut_palm.glb',
  './models/floodlight_tower.glb',
  './models/fort_bastion.glb',
  './audio/dialogues/01_shivaji_jay.wav',
  './audio/dialogues/02_naad_ekach.wav',
  './audio/dialogues/03_ved_laglay.wav',
  './audio/dialogues/04_mahasangram.wav',
  './audio/dialogues/05_gaadya_sutlya.wav',
  './audio/dialogues/06_sutla_sangram.wav',
  './audio/dialogues/07_ran_sangram.wav',
  './audio/dialogues/08_ladhat_ladhat.wav',
  './audio/dialogues/09_dolyancha_parana.wav',
  './audio/dialogues/10_black_ghoda.wav',
  './audio/dialogues/11_dj_aawaz.wav',
  './audio/dialogues/12_taalya_shitti.wav',
  './audio/dialogues/13_ek_number_vijay.wav',
  './audio/dialogues/14_pahila_gulal.wav',
  './audio/dialogues/15_khel_sopa_nahi.wav',
  './audio/dialogues/16_shevatchya_kshani.wav',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.protocol !== 'http:' && reqUrl.protocol !== 'https:') return;

  const isHtmlNav =
    event.request.mode === 'navigate' ||
    (event.request.headers.get('accept') || '').includes('text/html');

  if (isHtmlNav) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => caches.match(event.request).then((c) => c || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
