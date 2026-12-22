// Service worker: precaches the app shell so BanglaKids works fully offline.
// Bump CACHE_VERSION whenever any precached file changes so installed copies update.
// (scripts/check.py verifies this list matches the files on disk.)
const CACHE_VERSION = "v14";
const CACHE_NAME = "banglakids-" + CACHE_VERSION;

const PRECACHE = [
  "./",
  "index.html",
  "manifest.json",
  "data/book.js",
  "data/consonants.js",
  "data/daily-words-2.js",
  "data/daily-words-3.js",
  "data/daily-words-4.js",
  "data/daily-words.js",
  "data/days-of-week.js",
  "data/group1.js",
  "data/group2.js",
  "data/group3.js",
  "data/group4.js",
  "data/group5.js",
  "data/group6.js",
  "data/numbers.js",
  "data/printables-images.js",
  "data/printables.js",
  "data/story-kolkata.js",
  "data/story-monkey-emoji.js",
  "data/vowels.js",
  "shared/book-engine.js",
  "shared/daily-word-engine.js",
  "shared/game-engine.js",
  "shared/match-game-engine.js",
  "shared/printables-engine.js",
  "shared/registry.js",
  "shared/router.js",
  "shared/story-engine.js",
  "shared/voice-toggle.js",
  "shared/voice.js",
  "shared/word-game-engine.js",
  "shared/word-quiz-engine.js",
  "shared/styles.css",
  "images/kolkata/skyline.jpg",
  "images/kolkata/bridge.jpg",
  "images/kolkata/ferry.jpg",
  "images/kolkata/tram.jpg",
  "images/kolkata/metro.jpg",
  "images/kolkata/victoria.jpg",
  "images/kolkata/zoo.jpg",
  "images/kolkata/tagore.jpg",
  "images/kolkata/sweets.jpg",
  "images/kolkata/puja.jpg",
  "audio/words/আট.mp3",
  "audio/words/এক.mp3",
  "audio/words/চার.mp3",
  "audio/words/ছয়.mp3",
  "audio/words/তিন.mp3",
  "audio/words/দশ.mp3",
  "audio/words/দুই.mp3",
  "audio/words/নয়.mp3",
  "audio/words/পাঁচ.mp3",
  "audio/words/বুধবার.mp3",
  "audio/words/বৃহস্পতিবার.mp3",
  "audio/words/মঙ্গলবার.mp3",
  "audio/words/রবিবার.mp3",
  "audio/words/শনিবার.mp3",
  "audio/words/শুক্রবার.mp3",
  "audio/words/সাত.mp3",
  "audio/words/সোমবার.mp3",
  "images/a.png",
  "images/aa.png",
  "images/ae.png",
  "images/aw.png",
  "images/ee.png",
  "images/eee.png",
  "images/ko.svg",
  "images/o.png",
  "images/oi.png",
  "images/ou.png",
  "images/ri.png",
  "images/uu.png",
  "images/uuu.png",
  "images/ক_trace.png",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: "reload" }))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys.filter((k) => k.startsWith("banglakids-") && k !== CACHE_NAME)
                    .map((k) => caches.delete(k))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", (event) => {
    const req = event.request;
    if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

    // Cache-first; anything not precached (e.g. audio/*.mp3 voice files) is cached on first use.
    event.respondWith(
        caches.match(req, { ignoreSearch: true }).then((hit) => {
            if (hit) return hit;
            return fetch(req).then((res) => {
                if (res.ok && res.status === 200) {
                    const copy = res.clone();
                    caches.open(CACHE_NAME).then((c) => c.put(req, copy));
                }
                return res;
            }).catch(() => (req.mode === "navigate" ? caches.match("index.html") : Response.error()));
        })
    );
});
