/* BanglaKids — ফল ও সবজি (Fruits and Vegetables · Trip to the Bazaar) */
window.FRUITS_VEGETABLES = {
    titleBn: "ফল ও সবজি",
    doneMessage: "You shopped the whole Bangla bazaar!",
    items: [
        // ফল (Fruits)
        { id: "aam",    category: "fruit",  bangla: "আম",     english: "Mango",      translit: "Aam",    emoji: "🥭" },
        { id: "kola",   category: "fruit",  bangla: "কলা",    english: "Banana",     translit: "Kola",   emoji: "🍌" },
        { id: "apel",   category: "fruit",  bangla: "আপেল",   english: "Apple",      translit: "Apel",   emoji: "🍎" },
        { id: "angur",  category: "fruit",  bangla: "আঙুর",   english: "Grapes",     translit: "Angur",  emoji: "🍇" },
        { id: "tormuj", category: "fruit",  bangla: "তরমুজ",  english: "Watermelon", translit: "Tormuj", emoji: "🍉" },
        { id: "komola", category: "fruit",  bangla: "কমলা",   english: "Orange",     translit: "Komola", emoji: "🍊" },

        // সবজি (Vegetables)
        { id: "alu",    category: "veggie", bangla: "আলু",    english: "Potato",     translit: "Alu",    emoji: "🥔" },
        { id: "tomato", category: "veggie", bangla: "টমেটো",  english: "Tomato",     translit: "Tomato", emoji: "🍅" },
        { id: "gajor",  category: "veggie", bangla: "গাজর",   english: "Carrot",     translit: "Gajor",  emoji: "🥕" },
        { id: "begun",  category: "veggie", bangla: "বেগুন",  english: "Eggplant",   translit: "Begun",  emoji: "🍆" },
        { id: "peyaj",  category: "veggie", bangla: "পেঁয়াজ", english: "Onion",      translit: "Peyaj",  emoji: "🧅" },
        { id: "shosha", category: "veggie", bangla: "শসা",    english: "Cucumber",   translit: "Shosha", emoji: "🥒" },
    ],
    trips: [
        {
            id: "fruits",
            titleBn: "ফলের দোকান",
            titleEn: "Fruit Stall",
            category: "fruit",
            shelfCount: 6,
            listCount: 3,
            quantities: false,
            showTranslit: true,
            awningColor: "#43a047",
            bagTheme: "jute",
            prompt: "Pick the 3 fruits on your list!",
            promptBn: "চলো ফলের দোকানে! ফর্দ দেখে তিনটি ফল থলিতে ভরো।",
            doneText: "Fruit bag is full! Ready for the Vegetable Stall?"
        },
        {
            id: "veggies",
            titleBn: "সবজির দোকান",
            titleEn: "Vegetable Stall",
            category: "veggie",
            shelfCount: 6,
            listCount: 3,
            quantities: false,
            showTranslit: true,
            awningColor: "#ef5350",
            bagTheme: "terracotta",
            prompt: "Pick the 3 veggies on your list!",
            promptBn: "এবার সবজির দোকান! ফর্দ দেখে তিনটি সবজি থলিতে ভরো।",
            doneText: "Veggies packed! Ready for the Big Bazaar?"
        },
        {
            id: "mixed",
            titleBn: "বড় বাজার",
            titleEn: "Big Bazaar",
            category: "mixed",
            shelfCount: 8,
            listCount: 4,
            quantities: true,
            showTranslit: false,
            awningColor: "#fb8c00",
            bagTheme: "green",
            prompt: "Count & pick! Tap twice when it says ২.",
            promptBn: "এবার বড় বাজার! গুনে গুনে ফর্দের ফল আর সবজি থলিতে ভরো।",
            doneText: "You finished the big bazaar trip!"
        }
    ]
};
