// Service worker: precaches the app shell so BanglaKids works fully offline.
// Bump CACHE_VERSION whenever any precached file changes so installed copies update.
// (scripts/check.py verifies this list matches the files on disk.)
const CACHE_VERSION = "v24";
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
  "data/fruits-vegetables.js",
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
  "data/story-thakurmar-jhuli.js",
  "data/vowels.js",
  "shared/bazaar-game-engine.js",
  "shared/book-engine.js",
  "shared/daily-word-engine.js",
  "shared/game-engine.js",
  "shared/match-game-engine.js",
  "shared/printables-engine.js",
  "shared/registry.js",
  "shared/router.js",
  "shared/speech-input.js",
  "shared/story-engine.js",
  "shared/voice-quiz-engine.js",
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
  "images/tuntuni/page1.jpg",
  "images/tuntuni/page2.jpg",
  "images/tuntuni/page3.jpg",
  "images/tuntuni/page4.jpg",
  "images/tuntuni/page5.jpg",
  "images/tuntuni/page6.jpg",
  "images/tuntuni/page7.jpg",
  "images/tuntuni/page8.jpg",
  "audio/letters/অ.mp3",
  "audio/letters/আ.mp3",
  "audio/letters/ই.mp3",
  "audio/letters/ঈ.mp3",
  "audio/letters/উ.mp3",
  "audio/letters/ঊ.mp3",
  "audio/letters/ঋ.mp3",
  "audio/letters/এ.mp3",
  "audio/letters/ঐ.mp3",
  "audio/letters/ও.mp3",
  "audio/letters/ঔ.mp3",
  "audio/letters/ক.mp3",
  "audio/letters/খ.mp3",
  "audio/letters/গ.mp3",
  "audio/letters/ঘ.mp3",
  "audio/letters/ঙ.mp3",
  "audio/letters/চ.mp3",
  "audio/letters/ছ.mp3",
  "audio/letters/জ.mp3",
  "audio/letters/ঝ.mp3",
  "audio/letters/ট.mp3",
  "audio/letters/ঠ.mp3",
  "audio/letters/ড.mp3",
  "audio/letters/ঢ.mp3",
  "audio/letters/ণ.mp3",
  "audio/letters/ত.mp3",
  "audio/letters/থ.mp3",
  "audio/letters/দ.mp3",
  "audio/letters/ধ.mp3",
  "audio/letters/ন.mp3",
  "audio/letters/প.mp3",
  "audio/letters/ফ.mp3",
  "audio/letters/ব.mp3",
  "audio/letters/ভ.mp3",
  "audio/letters/ম.mp3",
  "audio/letters/য.mp3",
  "audio/letters/র.mp3",
  "audio/letters/ল.mp3",
  "audio/letters/শ.mp3",
  "audio/letters/স.mp3",
  "audio/letters/হ.mp3",
  "audio/letters/ঞ.mp3",
  "audio/letters/ষ.mp3",
  "audio/words/জল.mp3",
  "audio/words/খাবার.mp3",
  "audio/words/ঘুম.mp3",
  "audio/words/বাড়ি.mp3",
  "audio/words/মা.mp3",
  "audio/words/বাবা.mp3",
  "audio/words/মাছ.mp3",
  "audio/words/বই.mp3",
  "audio/words/আলো.mp3",
  "audio/words/রাত.mp3",
  "audio/words/নাক.mp3",
  "audio/words/চোখ.mp3",
  "audio/words/হাত.mp3",
  "audio/words/পা.mp3",
  "audio/words/দুধ.mp3",
  "audio/words/ফুল.mp3",
  "audio/words/পাখি.mp3",
  "audio/words/গান.mp3",
  "audio/words/গাছ.mp3",
  "audio/words/নদী.mp3",
  "audio/words/বিড়াল.mp3",
  "audio/words/কুকুর.mp3",
  "audio/words/গরু.mp3",
  "audio/words/বাঘ.mp3",
  "audio/words/হাতি.mp3",
  "audio/words/সাপ.mp3",
  "audio/words/ব্যাঙ.mp3",
  "audio/words/খরগোশ.mp3",
  "audio/words/ভালুক.mp3",
  "audio/words/ঘোড়া.mp3",
  "audio/words/কান.mp3",
  "audio/words/মুখ.mp3",
  "audio/words/দাঁত.mp3",
  "audio/words/মাথা.mp3",
  "audio/words/আঙুল.mp3",
  "audio/words/চুল.mp3",
  "audio/words/রবিবার.mp3",
  "audio/words/সোমবার.mp3",
  "audio/words/মঙ্গলবার.mp3",
  "audio/words/বুধবার.mp3",
  "audio/words/বৃহস্পতিবার.mp3",
  "audio/words/শুক্রবার.mp3",
  "audio/words/শনিবার.mp3",
  "audio/words/এক.mp3",
  "audio/words/দুই.mp3",
  "audio/words/তিন.mp3",
  "audio/words/চার.mp3",
  "audio/words/পাঁচ.mp3",
  "audio/words/ছয়.mp3",
  "audio/words/সাত.mp3",
  "audio/words/আট.mp3",
  "audio/words/নয়.mp3",
  "audio/words/দশ.mp3",
  "audio/words/আম.mp3",
  "audio/words/কলা.mp3",
  "audio/words/আপেল.mp3",
  "audio/words/আঙুর.mp3",
  "audio/words/তরমুজ.mp3",
  "audio/words/কমলা.mp3",
  "audio/words/আলু.mp3",
  "audio/words/টমেটো.mp3",
  "audio/words/গাজর.mp3",
  "audio/words/বেগুন.mp3",
  "audio/words/পেঁয়াজ.mp3",
  "audio/words/শসা.mp3",
  "audio/words/চলো ফলের দোকানে! ফর্দ দেখে তিনটি ফল থলিতে ভরো।.mp3",
  "audio/words/এবার সবজির দোকান! ফর্দ দেখে তিনটি সবজি থলিতে ভরো।.mp3",
  "audio/words/এবার বড় বাজার! গুনে গুনে ফর্দের ফল আর সবজি থলিতে ভরো।.mp3",
  "audio/words/আবার চেষ্টা করো.mp3",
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

    // Cache-first; anything not precached (e.g. story narration) is cached on first use.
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
