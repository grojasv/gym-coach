// Gym Coach service worker: makes the site installable and usable offline.
// Network-first for everything, so new routines are never hidden behind the cache; the cache is only the offline
// fallback. CACHE is named after the version (scripts/validate.mjs checks it), so every release changes this file and
// the browser installs the new worker, which takes over at once and deletes every older cache; app.js then reloads the
// page once (never during a workout).
// GitHub Pages sends max-age=600, so fetches use cache: 'no-cache' (revalidate with the ETag; a 304 is cheap) and a
// new release shows on the next open instead of up to 10 minutes later.
// The recorded voice clips are not in SHELL: kit/speech.js keeps them in its own cache, `gym-coach-speech`, across releases
// (their file names never change meaning), so this worker leaves that cache and those requests alone.
const CACHE = 'gym-coach-0.25.0';
const SHELL = ['./', 'index.html', 'style.css', 'boss.css', 'missions.css', 'boss.js', 'missions.js', 'app.js', 'kit/speech.js', 'player.js', 'mascot.js', 'detail.js', 'progress.js', 'fx.js', 'manifest.webmanifest', 'CHANGELOG.md', 'app.json',
  'kit/core.js', 'kit/turn.js', 'kit/i18n.js', 'kit/intro.js', 'kit/update.js', 'kit/install.js', 'kit/news.js', 'kit/footer.js', 'kit/backup.js', 'kit/season.js', 'kit/secrets.js', 'kit/sound.js', 'kit/share.js', 'kit/kit.css',
  'icons/icon.svg', 'icons/favicon-32.png', 'icons/icon-192.png', 'icons/apple-touch-icon.png',
  'data/exercises.json', 'data/routines.json', 'data/groups.json', 'data/lines.json', 'data/news.json', 'speech/manifest.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && !k.endsWith('-speech')).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (request.method !== 'GET' || (url.origin !== location.origin && !fonts)) return;
  if (/\/speech\/\w+\/[^/]+$/.test(url.pathname)) return; // a voice clip: kit/speech.js caches it itself
  e.respondWith(fetch(request, fonts ? {} : { cache: 'no-cache' })
    .then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(request, copy)); }
      return res;
    })
    .catch(() => caches.match(request, { ignoreSearch: true })
      .then((hit) => hit || (request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
