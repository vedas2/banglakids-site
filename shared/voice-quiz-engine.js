/* =============================================
   BanglaKids — Voice Reading Quiz Engine
   Shows the Bangla word only (no auto-audio or transliteration upfront)
   and checks the child's spoken reading against the local STT server.
   ============================================= */

function mountVoiceQuizGame(container, data, subtitle) {
    const rawWords = Array.isArray(data) ? data : (data.words || []);
    const allVocab = rawWords.map(w => w.bangla);

    let words = shuffle(rawWords);
    let currentIdx = 0;
    let attempts = 0;
    let hintLevel = 0;       // 0 = none, 1 = emoji+meaning, 2 = audio+translit
    let state = 'idle';      // idle | listening | checking | success
    let score = 0;
    let unmounted = false;
    let advanceTimer = null;
    let serverReady = true;

    container.innerHTML = `
        <div class="game-container" id="gameBox">
            <a href="#home" class="btn-back">✖</a>
            <div class="progress-bar"><div class="progress-fill" id="progressFill"></div></div>
            <div class="level-indicator" id="levelIndicator">${subtitle || 'Read Aloud'}</div>
            <div id="serverBanner" class="vq-banner" style="display:none;"></div>
            <div id="gameContent" class="screen active vq-screen"></div>
        </div>
    `;

    const gameBox      = document.getElementById('gameBox');
    const progressFill = document.getElementById('progressFill');
    const levelInd     = document.getElementById('levelIndicator');
    const serverBanner = document.getElementById('serverBanner');
    const gameContent  = document.getElementById('gameContent');

    function shuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    async function verifyServer() {
        const health = await SpeechInput.checkHealth();
        if (unmounted) return;
        serverReady = !!health.ok;
        if (serverReady) {
            serverBanner.style.display = 'none';
            serverBanner.innerHTML = '';
        } else {
            serverBanner.style.display = 'block';
            serverBanner.innerHTML = `
                <div class="vq-banner-title">Local voice server not running</div>
                <div class="vq-banner-cmd"><code>api/.venv/bin/uvicorn api.stt_server:app --port 8001</code></div>
                <button class="vq-banner-retry" id="retryServerBtn">Retry Connection</button>
            `;
            const retryBtn = document.getElementById('retryServerBtn');
            if (retryBtn) retryBtn.addEventListener('click', verifyServer);
        }
    }

    function updateProgress() {
        progressFill.style.width = ((currentIdx / words.length) * 100) + '%';
        levelInd.textContent = `Word ${currentIdx + 1} of ${words.length}`;
    }

    function renderWord() {
        if (unmounted) return;
        attempts = 0;
        hintLevel = 0;
        state = 'idle';
        updateProgress();

        const word = words[currentIdx];

        gameContent.innerHTML = `
            <div class="vq-prompt">Read this word aloud</div>
            <div class="vq-bangla">${word.bangla}</div>

            <div class="vq-reveal" id="revealArea"></div>

            <div class="vq-mic-wrap">
                <div class="vq-level-ring" id="levelRing"></div>
                <button class="vq-mic-btn" id="micBtn" aria-label="Tap to speak">
                    <span class="vq-mic-icon" id="micIcon">🎤</span>
                </button>
            </div>
            <div class="vq-status" id="statusText">Tap the mic and say the word</div>
            <div class="vq-heard" id="heardText"></div>

            <div class="vq-actions">
                <button class="vq-chip" id="hintBtn">💡 Hint</button>
                <button class="vq-chip" id="hearBtn" style="display:none;">🔊 Hear it</button>
                <button class="vq-chip vq-chip-ok" id="parentOkBtn" title="Parent override: mark as read correctly">✓ Got it</button>
                <button class="vq-chip" id="skipBtn">Skip ➜</button>
            </div>
        `;

        document.getElementById('micBtn').addEventListener('click', onMicClick);
        document.getElementById('hintBtn').addEventListener('click', onHintClick);
        document.getElementById('hearBtn').addEventListener('click', () => {
            if (state === 'listening') SpeechInput.cancel();
            Voice.bangla(word.bangla);
        });
        document.getElementById('parentOkBtn').addEventListener('click', () => onCorrect(word, true));
        document.getElementById('skipBtn').addEventListener('click', () => {
            SpeechInput.cancel();
            Voice.stop();
            advance();
        });
    }

    function setMicVisual(newState, statusMsg) {
        state = newState;
        const micBtn    = document.getElementById('micBtn');
        const micIcon   = document.getElementById('micIcon');
        const statusEl  = document.getElementById('statusText');
        const levelRing = document.getElementById('levelRing');
        if (!micBtn) return;

        micBtn.className = 'vq-mic-btn' + (newState !== 'idle' ? ` vq-${newState}` : '');
        if (newState === 'listening') {
            micIcon.textContent = '⏹';
        } else if (newState === 'checking') {
            micIcon.textContent = '⏳';
        } else if (newState === 'success') {
            micIcon.textContent = '⭐';
        } else {
            micIcon.textContent = '🎤';
        }
        if (levelRing && newState !== 'listening') {
            levelRing.style.transform = 'scale(1)';
            levelRing.style.opacity = '0';
        }
        if (statusEl && statusMsg !== undefined) {
            statusEl.textContent = statusMsg;
        }
    }

    function updateLevelRing(level) {
        const ring = document.getElementById('levelRing');
        if (!ring || state !== 'listening') return;
        const scale = 1 + level * 0.55;
        ring.style.transform = `scale(${scale.toFixed(2)})`;
        ring.style.opacity = String(Math.min(0.85, 0.2 + level * 0.7));
    }

    function showHint(word, level) {
        hintLevel = Math.max(hintLevel, level);
        const revealArea = document.getElementById('revealArea');
        const hintBtn    = document.getElementById('hintBtn');
        const hearBtn    = document.getElementById('hearBtn');
        if (!revealArea) return;

        if (hintLevel === 1) {
            revealArea.innerHTML = `
                <div class="vq-hint-card">
                    <span class="vq-hint-emoji">${word.emoji || ''}</span>
                    <span class="vq-hint-meaning">${word.english || ''}</span>
                </div>
            `;
            if (hintBtn) hintBtn.textContent = '🔊 Hear & Repeat';
        } else if (hintLevel >= 2) {
            revealArea.innerHTML = `
                <div class="vq-hint-card">
                    <span class="vq-hint-emoji">${word.emoji || ''}</span>
                    <span class="vq-hint-meaning">${word.english || ''} · <em>${word.translit || ''}</em></span>
                </div>
            `;
            if (hintBtn) hintBtn.style.display = 'none';
            if (hearBtn) hearBtn.style.display = 'inline-block';
            Voice.bangla(word.bangla);
        }
    }

    function onHintClick() {
        const word = words[currentIdx];
        showHint(word, hintLevel + 1);
    }

    async function onMicClick() {
        if (state === 'checking' || state === 'success') return;

        if (state === 'listening') {
            SpeechInput.stopRecording();
            return;
        }

        const word = words[currentIdx];
        const heardEl = document.getElementById('heardText');
        if (heardEl) heardEl.textContent = '';

        // Stop any hint/feedback narration so the mic never listens to the app itself.
        Voice.stop();

        if (!SpeechInput.isSupported()) {
            setMicVisual('idle', 'Microphone is not supported in this browser.');
            return;
        }

        setMicVisual('listening', 'Listening… speak now! (tap to stop)');

        let audioBlob;
        try {
            audioBlob = await SpeechInput.recordUtterance({
                maxDurationMs: 4500,
                silenceDurationMs: 950,
                onLevel: updateLevelRing,
            });
        } catch (err) {
            if (unmounted || err.name === 'AbortError') return;
            const msg = err.name === 'NotAllowedError'
                ? 'Please allow microphone access in your browser.'
                : 'Could not access microphone.';
            setMicVisual('idle', msg);
            return;
        }

        if (unmounted) return;
        setMicVisual('checking', 'Checking…');

        const result = await SpeechInput.recognize({
            audioBlob,
            expected: word.bangla,
            translit: word.translit || '',
            vocab: allVocab,
            accept: word.accept || [],
        });

        if (unmounted) return;

        if (result.error) {
            verifyServer();
            setMicVisual('idle', 'Could not reach local voice server.');
            return;
        }

        if (result.match) {
            if (heardEl && result.transcript) {
                heardEl.textContent = `Heard: "${result.transcript}"`;
            }
            onCorrect(word, false);
            return;
        }

        if (result.reason === 'too_quiet' || result.reason === 'no_speech') {
            setMicVisual('idle', "Didn't catch that — try a little louder!");
            return;
        }

        attempts++;
        if (heardEl && result.transcript) {
            heardEl.textContent = `Heard: "${result.transcript}"`;
        }
        setMicVisual('idle', 'Almost! Tap the mic and try again');
        Voice.tryAgain();

        // Gently unlock hints as attempts add up.
        if (attempts === 1 && hintLevel < 1) showHint(word, 1);
    }

    function onCorrect(word, byParent) {
        if (state === 'success') return;
        SpeechInput.cancel();
        Voice.stop();
        score++;

        const revealArea = document.getElementById('revealArea');
        if (revealArea) {
            revealArea.innerHTML = `
                <div class="vq-hint-card vq-hint-success">
                    <span class="vq-hint-emoji">${word.emoji || '✨'}</span>
                    <span class="vq-hint-meaning">${word.english || ''} · <em>${word.translit || ''}</em></span>
                </div>
            `;
        }

        setMicVisual('success', byParent ? 'Great reading! ⭐' : 'শাবাশ! You read it right!');
        Voice.correct();
        advanceTimer = setTimeout(advance, 1300);
    }

    function advance() {
        if (unmounted) return;
        currentIdx++;
        if (currentIdx >= words.length) {
            showReward();
        } else {
            renderWord();
        }
    }

    function showReward() {
        progressFill.style.width = '100%';
        levelInd.textContent = 'Finished!';
        gameContent.innerHTML = `
            <div style="text-align:center; padding: 20px 0;">
                <div style="font-size:4rem; margin-bottom:12px;">⭐⭐⭐</div>
                <div style="font-size:2.2rem; font-weight:bold; color:#1b5e20; margin-bottom:8px;">শাবাশ!</div>
                <div style="font-size:1.1rem; color:#555; margin-bottom:28px;">
                    You read ${score} of ${words.length} words aloud!
                </div>
                <button class="btn-main" id="againBtn" style="margin-bottom:12px;">Play Again 🎤</button>
                <button class="btn-secondary" id="homeBtn" style="width:85%; padding:12px 0; border-radius:30px; font-size:1.05rem; font-weight:bold;">Back to Home</button>
            </div>
        `;
        document.getElementById('againBtn').addEventListener('click', () => {
            words = shuffle(rawWords);
            currentIdx = 0;
            score = 0;
            renderWord();
        });
        document.getElementById('homeBtn').addEventListener('click', () => {
            location.hash = '#home';
        });
        createConfetti(gameBox);
        Voice.confetti();
    }

    verifyServer();
    renderWord();

    return function unmount() {
        unmounted = true;
        if (advanceTimer) clearTimeout(advanceTimer);
        SpeechInput.cancel();
        Voice.stop();
        container.innerHTML = '';
    };
}
