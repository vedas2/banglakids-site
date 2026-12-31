/* =============================================
   BanglaKids — Bazaar Shopping Game Engine
   mountBazaarGame(container, data, subtitle) → unmount()
   Learn fruit & vegetable stalls, then shop from a Bangla list!
   ============================================= */

function mountBazaarGame(container, data, subtitle) {
    const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    const toBn = n => String(n).split('').map(d => BN_DIGITS[+d] || d).join('');

    const items = data.items || [];
    const trips = data.trips || [];
    const byId = Object.fromEntries(items.map(it => [it.id, it]));
    const uid = 'bz' + Math.random().toString(36).slice(2, 7);

    const timers = new Set();
    const activeFlyers = new Set();
    let mounted = true;

    function schedule(fn, ms) {
        const id = setTimeout(() => {
            timers.delete(id);
            if (mounted) fn();
        }, ms);
        timers.add(id);
        return id;
    }

    function clearPending() {
        timers.forEach(id => clearTimeout(id));
        timers.clear();
        activeFlyers.forEach(el => el.remove());
        activeFlyers.clear();
    }

    function shuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    function awningSVG(color, suffix) {
        const pid = `${uid}-aw-${suffix}`;
        return `
            <div class="bz-awning" aria-hidden="true">
                <svg viewBox="0 0 400 28" preserveAspectRatio="none">
                    <defs>
                        <pattern id="${pid}" width="40" height="28" patternUnits="userSpaceOnUse">
                            <rect width="20" height="28" fill="${color}"/>
                            <rect x="20" width="20" height="28" fill="#fff8e1"/>
                        </pattern>
                    </defs>
                    <path d="M0,0 H400 V18 Q390,28 380,18 Q370,28 360,18 Q350,28 340,18 Q330,28 320,18 Q310,28 300,18 Q290,28 280,18 Q270,28 260,18 Q250,28 240,18 Q230,28 220,18 Q210,28 200,18 Q190,28 180,18 Q170,28 160,18 Q150,28 140,18 Q130,28 120,18 Q110,28 100,18 Q90,28 80,18 Q70,28 60,18 Q50,28 40,18 Q30,28 20,18 Q10,28 0,18 Z" fill="url(#${pid})"/>
                </svg>
            </div>
        `;
    }

    function bagSVG(theme) {
        const palettes = {
            jute:       { handle: '#8d6e63', body: '#d7a86e', stroke: '#8d6e63', weave: '#c08d50', rim: '#b98349' },
            terracotta: { handle: '#795548', body: '#ef9a9a', stroke: '#c62828', weave: '#e57373', rim: '#e53935' },
            green:      { handle: '#6d4c41', body: '#81c784', stroke: '#388e3c', weave: '#66bb6a', rim: '#4caf50' }
        };
        const p = palettes[theme] || palettes.jute;
        return `
            <svg class="bz-bag-svg" viewBox="0 0 200 100" aria-hidden="true">
                <path d="M62,22 C62,2 138,2 138,22" fill="none" stroke="${p.handle}" stroke-width="7" stroke-linecap="round"/>
                <path d="M24,22 L176,22 L164,92 Q162,98 154,98 L46,98 Q38,98 36,92 Z" fill="${p.body}" stroke="${p.stroke}" stroke-width="3"/>
                <path d="M35,36 L165,36 M32,54 L168,54 M34,72 L166,72" stroke="${p.weave}" stroke-width="2" stroke-dasharray="6,6"/>
                <rect x="20" y="18" width="160" height="12" rx="6" fill="${p.rim}" stroke="${p.stroke}" stroke-width="2"/>
            </svg>
        `;
    }

    function buildTripState(trip) {
        const fruits  = items.filter(it => it.category === 'fruit');
        const veggies = items.filter(it => it.category === 'veggie');
        let shelfItems = [];
        let targetItems = [];

        if (trip.category === 'fruit') {
            shelfItems  = shuffle(fruits).slice(0, trip.shelfCount);
            targetItems = shuffle(shelfItems).slice(0, trip.listCount);
        } else if (trip.category === 'veggie') {
            shelfItems  = shuffle(veggies).slice(0, trip.shelfCount);
            targetItems = shuffle(shelfItems).slice(0, trip.listCount);
        } else {
            const pickedFruits  = shuffle(fruits).slice(0, 4);
            const pickedVeggies = shuffle(veggies).slice(0, 4);
            targetItems = shuffle([pickedFruits[0], pickedFruits[1], pickedVeggies[0], pickedVeggies[1]]);
            shelfItems  = shuffle([...pickedFruits, ...pickedVeggies]);
        }

        let plan;
        if (trip.quantities) {
            const qtyOrder = shuffle([2, 2, 1, 1]);
            plan = targetItems.map((it, idx) => ({ id: it.id, need: qtyOrder[idx] || 1 }));
        } else {
            plan = targetItems.map(it => ({ id: it.id, need: 1 }));
        }

        const totalNeed = plan.reduce((sum, p) => sum + p.need, 0);
        return {
            trip,
            shelfItems,
            plan,
            totalNeed,
            counts: {},
            pickedEmojis: [],
            wrongCount: 0,
            hintOn: false,
            completed: false
        };
    }

    let learnTab = 'fruit';
    let currentTripIdx = 0;
    let tripState = null;

    container.innerHTML = `
        <div class="game-container bz-container" id="gameBox">
            <a href="#home" class="btn-back" aria-label="Back to Home">✖</a>
            <button class="bz-hint-btn" id="bzHintBtn" style="display:none;" type="button">💡 Hint</button>
            <div class="progress-bar"><div class="progress-fill bz-progress-fill" id="progressFill"></div></div>
            <div class="level-indicator bz-level-indicator" id="levelIndicator">${subtitle || data.titleBn || 'ফল ও সবজি'}</div>
            <div id="gameContent" class="bz-body"></div>
        </div>
    `;

    const gameBox      = container.querySelector('#gameBox');
    const progressFill = container.querySelector('#progressFill');
    const levelInd     = container.querySelector('#levelIndicator');
    const gameContent  = container.querySelector('#gameContent');
    const hintBtn      = container.querySelector('#bzHintBtn');

    hintBtn.addEventListener('click', () => {
        if (!tripState || tripState.completed) return;
        tripState.hintOn = !tripState.hintOn;
        hintBtn.classList.remove('bz-hint-pulse');
        hintBtn.textContent = tripState.hintOn ? '💡 Hide' : '💡 Hint';
        renderShoppingList();
    });

    /* ---------- PHASE 1: LEARN STALLS ---------- */
    function renderLearn() {
        clearPending();
        Voice.stop();
        hintBtn.style.display = 'none';
        progressFill.style.width = '10%';
        levelInd.textContent = `${data.titleBn || 'ফল ও সবজি'} · Learn`;

        const visible = items.filter(it => it.category === learnTab);
        const awningColor = learnTab === 'fruit' ? '#ef5350' : '#43a047';

        gameContent.innerHTML = `
            ${awningSVG(awningColor, 'learn')}
            <div class="bz-stall-tabs">
                <button type="button" class="bz-stall-tab ${learnTab === 'fruit' ? 'active' : ''}" data-tab="fruit">🥭 ফল (Fruits)</button>
                <button type="button" class="bz-stall-tab ${learnTab === 'veggie' ? 'active' : ''}" data-tab="veggie">🥕 সবজি (Veggies)</button>
            </div>
            <div class="bz-tap-hint" id="bzLearnHint">Tap any crate to hear the Bangla word! 🔊</div>
            <div class="bz-learn-grid">
                ${visible.map(it => `
                    <button type="button" class="bz-learn-crate" data-id="${it.id}">
                        <span class="bz-crate-spk" aria-hidden="true">🔊</span>
                        <span class="bz-learn-emoji">${it.emoji}</span>
                        <span class="bz-learn-bn">${it.bangla}</span>
                        <span class="bz-learn-sub">${it.translit} · ${it.english}</span>
                    </button>
                `).join('')}
            </div>
            <button type="button" class="btn-main bz-go-btn" id="bzStartShopBtn">বাজারে চলো! Go Shopping ➜</button>
        `;

        gameContent.querySelectorAll('.bz-stall-tab').forEach(btn => {
            btn.addEventListener('click', () => {
                learnTab = btn.dataset.tab;
                renderLearn();
            });
        });

        const learnHint = gameContent.querySelector('#bzLearnHint');
        gameContent.querySelectorAll('.bz-learn-crate').forEach(card => {
            card.addEventListener('click', () => {
                const it = byId[card.dataset.id];
                if (!it) return;
                Voice.bangla(it.bangla);
                card.classList.remove('bz-speaking');
                void card.offsetWidth;
                card.classList.add('bz-speaking');
                learnHint.textContent = `🔊 ${it.bangla} (${it.translit}) — ${it.english}`;
                schedule(() => card.classList.remove('bz-speaking'), 550);
            });
        });

        gameContent.querySelector('#bzStartShopBtn').addEventListener('click', () => {
            currentTripIdx = 0;
            startTrip(0);
        });
    }

    /* ---------- PHASE 2: SHOPPING TRIPS ---------- */
    function startTrip(idx) {
        clearPending();
        Voice.stop();
        currentTripIdx = idx;
        tripState = buildTripState(trips[idx]);

        hintBtn.style.display = 'block';
        hintBtn.textContent = '💡 Hint';
        hintBtn.classList.remove('bz-hint-pulse');

        updateTripProgress();
        levelInd.textContent = `Trip ${idx + 1} of ${trips.length} · ${tripState.trip.titleBn}`;

        const listGridClass = tripState.plan.length === 3 ? 'bz-list-items bz-cols-3' : 'bz-list-items';
        const isNextLast = idx >= trips.length - 1;

        gameContent.innerHTML = `
            ${awningSVG(tripState.trip.awningColor, 'trip' + idx)}
            <div class="bz-list-wrap">
                <div class="bz-notepad">
                    <div class="bz-pin" aria-hidden="true"></div>
                    <div class="bz-notepad-title">
                        <span>📝 বাজারের ফর্দ (List)</span>
                        <span>Tap word 🔊</span>
                    </div>
                    <div class="${listGridClass}" id="bzList"></div>
                </div>
            </div>
            <div class="bz-feedback-bar">
                ${tripState.trip.promptBn ? `<button type="button" class="bz-prompt-spk" id="bzPromptSpk" aria-label="Hear instructions">🔊</button>` : ''}
                <div class="bz-feedback-pill bz-fb-info bz-show" id="bzFeedback">${tripState.trip.prompt}</div>
            </div>
            <div class="bz-shelves" id="bzShelves"></div>
            <div class="bz-bag-zone">
                <div class="bz-bag-wrap" id="bzBagWrap">
                    <div class="bz-bag-peeking" id="bzBagPeek"></div>
                    ${bagSVG(tripState.trip.bagTheme)}
                    <div class="bz-bag-counter" id="bzBagCounter">🛍️ ০ / ${toBn(tripState.totalNeed)}</div>
                </div>
            </div>
            <div class="bz-trip-overlay" id="bzTripOverlay">
                <div class="bz-overlay-icons">🎉🛍️⭐</div>
                <div class="bz-overlay-title">শাবাশ!</div>
                <div class="bz-overlay-sub">${tripState.trip.doneText}</div>
                <button type="button" class="btn-main bz-overlay-btn" id="bzNextTripBtn">
                    ${isNextLast ? 'See Reward ➜' : 'Next Stall ➜'}
                </button>
            </div>
        `;

        gameContent.querySelector('#bzNextTripBtn').addEventListener('click', () => {
            if (currentTripIdx + 1 < trips.length) {
                startTrip(currentTripIdx + 1);
            } else {
                renderReward();
            }
        });

        renderShoppingList();
        renderShelves();
        updateBag();

        const promptSpk = gameContent.querySelector('#bzPromptSpk');
        function playTripPrompt() {
            if (!tripState || !tripState.trip.promptBn) return;
            Voice.bangla(tripState.trip.promptBn);
            if (promptSpk) {
                promptSpk.classList.remove('bz-spk-pop');
                void promptSpk.offsetWidth;
                promptSpk.classList.add('bz-spk-pop');
                schedule(() => promptSpk.classList.remove('bz-spk-pop'), 700);
            }
        }
        if (promptSpk) {
            promptSpk.addEventListener('click', () => {
                setFeedback('info', tripState.trip.prompt);
                playTripPrompt();
            });
        }
        playTripPrompt();
    }

    function updateTripProgress() {
        const base = 15 + (currentTripIdx / trips.length) * 80;
        const frac = tripState ? (tripState.pickedEmojis.length / tripState.totalNeed) : 0;
        const pct  = base + frac * (80 / trips.length);
        progressFill.style.width = Math.min(98, pct) + '%';
    }

    function setFeedback(type, text) {
        const el = gameContent.querySelector('#bzFeedback');
        if (!el) return;
        el.className = `bz-feedback-pill bz-fb-${type} bz-show`;
        el.textContent = text;
    }

    function renderShoppingList() {
        const listEl = gameContent.querySelector('#bzList');
        if (!listEl || !tripState) return;
        const { trip, plan, counts, hintOn } = tripState;

        listEl.innerHTML = plan.map(entry => {
            const it   = byId[entry.id];
            const have = counts[entry.id] || 0;
            const done = have >= entry.need;
            const wordLabel = trip.quantities ? `${toBn(entry.need)} ${it.bangla}` : it.bangla;
            let subLabel = '';
            if (hintOn) {
                subLabel = trip.quantities ? `${entry.need} ${it.english}` : it.english;
            } else if (trip.showTranslit) {
                subLabel = trip.quantities ? `${entry.need} ${it.translit}` : it.translit;
            }
            const rightBadge = trip.quantities
                ? `<span class="bz-chip-qty">${toBn(have)}/${toBn(entry.need)}</span>`
                : `<span class="bz-chip-spk" aria-hidden="true">🔊</span>`;

            return `
                <button type="button" class="bz-list-chip ${done ? 'bz-done' : ''}" data-id="${it.id}" aria-label="${it.bangla} (${it.english})">
                    <span class="bz-chip-left">
                        <span class="bz-chip-check">${done ? '✅' : '☐'}</span>
                        <span class="bz-chip-text">
                            <span class="bz-chip-word">${wordLabel}</span>
                            ${subLabel ? `<span class="bz-chip-sub">${subLabel}</span>` : ''}
                        </span>
                    </span>
                    ${rightBadge}
                </button>
            `;
        }).join('');

        listEl.querySelectorAll('.bz-list-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                const it = byId[chip.dataset.id];
                if (!it) return;
                Voice.bangla(it.bangla);
                chip.classList.remove('bz-chip-pop');
                void chip.offsetWidth;
                chip.classList.add('bz-chip-pop');
                schedule(() => chip.classList.remove('bz-chip-pop'), 350);
            });
        });
    }

    function renderShelves() {
        const shelvesEl = gameContent.querySelector('#bzShelves');
        if (!shelvesEl || !tripState) return;
        const { shelfItems, plan, counts } = tripState;
        const perRow = shelfItems.length > 6 ? 4 : 3;
        const rows = [shelfItems.slice(0, perRow), shelfItems.slice(perRow)];
        const colsClass = perRow === 4 ? 'bz-shelf-crates bz-cols-4' : 'bz-shelf-crates';

        shelvesEl.innerHTML = rows.map(row => `
            <div class="bz-shelf-row">
                <div class="${colsClass}">
                    ${row.map(it => {
                        const entry = plan.find(p => p.id === it.id);
                        const done  = Boolean(entry && (counts[it.id] || 0) >= entry.need);
                        return `
                            <button type="button" class="bz-crate-btn ${done ? 'bz-picked' : ''}" data-id="${it.id}" aria-label="${it.english}" ${done ? 'disabled' : ''}>
                                <span class="bz-produce-emoji">${it.emoji}</span>
                            </button>
                        `;
                    }).join('')}
                </div>
                <div class="bz-shelf-plank" aria-hidden="true"></div>
            </div>
        `).join('');

        shelvesEl.querySelectorAll('.bz-crate-btn').forEach(btn => {
            btn.addEventListener('click', () => onCrateTap(btn, btn.dataset.id));
        });
    }

    function flyToBag(sourceEl, emoji, onLand) {
        const bagWrap = gameContent.querySelector('#bzBagWrap');
        if (!bagWrap) {
            onLand();
            return;
        }
        const s = sourceEl.getBoundingClientRect();
        const b = bagWrap.getBoundingClientRect();

        const flyer = document.createElement('div');
        flyer.className = 'bz-flying-item';
        flyer.textContent = emoji;
        flyer.style.left = (s.left + s.width / 2 - 22) + 'px';
        flyer.style.top  = (s.top + s.height / 2 - 22) + 'px';
        document.body.appendChild(flyer);
        activeFlyers.add(flyer);

        const dx = (b.left + b.width / 2) - (s.left + s.width / 2);
        const dy = (b.top + 16) - (s.top + s.height / 2);

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                flyer.style.transform = `translate(${dx}px, ${dy}px) scale(0.72) rotate(14deg)`;
                flyer.style.opacity = '0.9';
            });
        });

        schedule(() => {
            flyer.remove();
            activeFlyers.delete(flyer);
            const liveBag = gameContent.querySelector('#bzBagWrap');
            if (liveBag) {
                liveBag.classList.remove('bz-bag-bounce');
                void liveBag.offsetWidth;
                liveBag.classList.add('bz-bag-bounce');
            }
            onLand();
        }, 460);
    }

    function onCrateTap(btn, id) {
        if (!tripState || tripState.completed) return;
        const it = byId[id];
        if (!it) return;

        const entry = tripState.plan.find(p => p.id === id);
        const have  = tripState.counts[id] || 0;

        if (entry && have < entry.need) {
            tripState.counts[id] = have + 1;
            const nowHave = tripState.counts[id];
            const left = entry.need - nowHave;

            if (left === 0) {
                btn.classList.add('bz-picked');
                btn.disabled = true;
            }

            Voice.correct();
            Voice.bangla(it.bangla);

            setFeedback(
                'good',
                left > 0
                    ? `✅ ${it.bangla}! Pick ${left} more!`
                    : `✅ বাহ! ${it.bangla} (${it.english}) in the bag!`
            );

            renderShoppingList();

            flyToBag(btn, it.emoji, () => {
                tripState.pickedEmojis.push(it.emoji);
                updateBag();
                updateTripProgress();

                if (tripState.pickedEmojis.length >= tripState.totalNeed && !tripState.completed) {
                    tripState.completed = true;
                    schedule(() => {
                        const overlay = gameContent.querySelector('#bzTripOverlay');
                        if (overlay) overlay.classList.add('bz-show');
                        hintBtn.style.display = 'none';
                        createConfetti(gameBox);
                        Voice.confetti();
                    }, 350);
                }
            });
        } else {
            tripState.wrongCount++;
            btn.classList.remove('bz-shake');
            void btn.offsetWidth;
            btn.classList.add('bz-shake');
            Voice.tryAgain();
            setFeedback('oops', `ওটা ${it.bangla} (${it.english})! আবার চেষ্টা করো`);
            if (tripState.wrongCount >= 2 && !tripState.hintOn) {
                hintBtn.classList.add('bz-hint-pulse');
            }
            schedule(() => btn.classList.remove('bz-shake'), 450);
        }
    }

    function updateBag() {
        const peekEl    = gameContent.querySelector('#bzBagPeek');
        const counterEl = gameContent.querySelector('#bzBagCounter');
        if (!peekEl || !counterEl || !tripState) return;
        peekEl.innerHTML = tripState.pickedEmojis.slice(-6).map(e => `<span>${e}</span>`).join('');
        counterEl.textContent = `🛍️ ${toBn(tripState.pickedEmojis.length)} / ${toBn(tripState.totalNeed)}`;
    }

    /* ---------- PHASE 3: FINAL REWARD ---------- */
    function renderReward() {
        clearPending();
        Voice.stop();
        hintBtn.style.display = 'none';
        progressFill.style.width = '100%';
        levelInd.textContent = 'Finished!';

        gameContent.innerHTML = `
            ${awningSVG('#ff8f00', 'reward')}
            <div class="bz-reward">
                <div class="bz-reward-stars">⭐⭐⭐</div>
                <div class="bz-reward-title">শাবাশ!</div>
                <div class="bz-reward-sub">${data.doneMessage || 'You shopped the whole Bangla bazaar!'}</div>
                <div class="bz-reward-bag">
                    <div class="bz-bag-wrap">
                        <div class="bz-bag-peeking">
                            <span>🥭</span><span>🍌</span><span>🥕</span><span>🍅</span><span>🍆</span>
                        </div>
                        ${bagSVG('jute')}
                        <div class="bz-bag-counter">🧺 দারুণ বাজার!</div>
                    </div>
                </div>
                <div class="bz-reward-actions">
                    <button type="button" class="btn-main bz-btn-replay" id="bzReplayBtn">আবার বাজার করো ↺</button>
                    <button type="button" class="btn-main bz-btn-home" id="bzHomeBtn">Back to Home</button>
                </div>
            </div>
        `;

        gameContent.querySelector('#bzReplayBtn').addEventListener('click', () => startTrip(0));
        gameContent.querySelector('#bzHomeBtn').addEventListener('click', () => { location.hash = '#home'; });

        createConfetti(gameBox);
        Voice.confetti();
    }

    renderLearn();

    return function unmount() {
        mounted = false;
        clearPending();
        Voice.stop();
        container.innerHTML = '';
    };
}
