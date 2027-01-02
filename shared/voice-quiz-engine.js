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
    let hintLevel = 0;          // 0 = none, 1 = emoji+meaning, 2 = audio+translit
    let state = 'idle';         // idle | listening | checking | success
    let score = 0;
    let unmounted = false;
    let advanceTimer = null;

    // Voice backend state: 'checking' | 'standby' | 'starting' | 'ready' | 'unavailable'
    let voiceState = 'checking';
    let setupExpanded = false;
    let setupHintMsg = '';

    const ua = navigator.userAgent || '';
    const isTouchMobile = /iPad|iPhone|iPod|Android/i.test(ua) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isMac = !isTouchMobile && /Mac/i.test(navigator.platform || ua);
    const isSafari = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(ua);
    const isHttps = location.protocol === 'https:';

    container.innerHTML = `
        <div class="game-container" id="gameBox">
            <a href="#home" class="btn-back">✖</a>
            <div class="progress-bar"><div class="progress-fill" id="progressFill"></div></div>
            <div class="level-indicator" id="levelIndicator">${subtitle || 'Read Aloud'}</div>
            <div id="voicePanel" class="vq-panel" style="display:none;"></div>
            <div id="gameContent" class="screen active vq-screen"></div>
        </div>
    `;

    const gameBox      = document.getElementById('gameBox');
    const progressFill = document.getElementById('progressFill');
    const levelInd     = document.getElementById('levelIndicator');
    const voicePanel   = document.getElementById('voicePanel');
    const gameContent  = document.getElementById('gameContent');

    function shuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function syncMicIdlePrompt() {
        const statusEl = document.getElementById('statusText');
        const micBtn = document.getElementById('micBtn');
        if (!statusEl || !micBtn || state !== 'idle') return;

        micBtn.classList.toggle('vq-mic-dim', voiceState !== 'ready');

        if (voiceState === 'ready') {
            statusEl.textContent = 'Tap the mic and say the word';
        } else if (voiceState === 'standby') {
            statusEl.textContent = 'Check "Enable voice" above or tap the mic to start';
        } else if (voiceState === 'starting') {
            statusEl.textContent = 'Starting local Bangla voice engine…';
        } else if (voiceState === 'unavailable') {
            statusEl.textContent = 'Voice setup needed above (or use ✓ Got it)';
        }
    }

    function renderVoicePanel() {
        if (unmounted) return;
        if (voiceState === 'checking') {
            voicePanel.style.display = 'none';
            return;
        }

        voicePanel.style.display = 'block';
        voicePanel.className = `vq-panel vq-panel-${voiceState}`;

        const checked = (voiceState === 'ready' || voiceState === 'starting') ? 'checked' : '';
        const disabled = voiceState === 'starting' ? 'disabled' : '';

        let statusBadge = '';
        if (voiceState === 'ready') {
            statusBadge = '<span class="vq-badge vq-badge-ready">● Voice ready</span>';
        } else if (voiceState === 'starting') {
            statusBadge = '<span class="vq-badge vq-badge-starting">⏳ Starting…</span>';
        } else if (voiceState === 'standby') {
            statusBadge = '<span class="vq-badge vq-badge-standby">Background service ready</span>';
        } else {
            statusBadge = `
                <button class="vq-panel-link" id="toggleSetupBtn" type="button">
                    ${setupExpanded ? 'Hide setup ▴' : 'How to set up ▾'}
                </button>
                <button class="vq-panel-retry" id="retryServerBtn" type="button">Retry</button>
            `;
        }

        let detailsHtml = '';
        if (voiceState === 'unavailable' && setupExpanded) {
            const safariHttpsWarning = (isSafari && isHttps && !SpeechInput.isCustomApiUrl())
                ? `<div class="vq-setup-note vq-setup-warn">
                       <strong>Safari note:</strong> Safari blocks <code>http://localhost</code> from HTTPS pages.
                       Open BanglaKids locally (<code>http://localhost:8000</code>), use Chrome on Mac, or connect an HTTPS voice server below.
                   </div>`
                : '';

            const installBlock = isTouchMobile
                ? `<div class="vq-setup-step">
                       <strong>No voice server connected on this device.</strong>
                       You can play right now using <em>Hint</em>, <em>Hear it</em>, and <em>✓ Got it</em>.
                   </div>
                   <div class="vq-setup-step">
                       <strong>To enable voice checking:</strong>
                       <ul>
                           <li><strong>On a Mac:</strong> clone BanglaKids, install Python 3, and run <code>sh scripts/install-voice-service.sh</code> once (auto-starts in background).</li>
                           <li><strong>On this device:</strong> connect to a hosted HTTPS Bangla STT server URL below.</li>
                       </ul>
                   </div>`
                : `<div class="vq-setup-step">
                       <strong>${isMac ? 'One-time Mac setup (auto-starts in background):' : 'Local setup (requires Python 3):'}</strong>
                       <div class="vq-cmd-row">
                           <code id="installCmdText">${isMac ? 'sh scripts/install-voice-service.sh' : 'sh scripts/run-local.sh'}</code>
                           <button class="vq-copy-btn" id="copyCmdBtn" type="button">Copy</button>
                       </div>
                       <div class="vq-setup-sub">
                           Installs Python dependencies and downloads the offline Bangla speech model (~778 MB, once).
                           ${isMac ? 'Starts automatically on login and unloads when you leave this card. Or run <code>sh scripts/run-local.sh</code> for one session.' : ''}
                       </div>
                   </div>`;

            const currentUrl = SpeechInput.getApiUrl();
            const isCustom = SpeechInput.isCustomApiUrl();

            detailsHtml = `
                <div class="vq-setup-body">
                    ${setupHintMsg ? `<div class="vq-setup-note">${escapeHtml(setupHintMsg)}</div>` : ''}
                    ${safariHttpsWarning}
                    ${installBlock}
                    <div class="vq-setup-step vq-url-section">
                        <label class="vq-url-label" for="sttUrlInput">Voice server URL (optional, for another host):</label>
                        <div class="vq-url-row">
                            <input id="sttUrlInput" class="vq-url-input" type="url"
                                value="${escapeHtml(currentUrl)}"
                                placeholder="https://your-stt-host or http://localhost:8001" />
                            <button class="vq-panel-retry" id="saveUrlBtn" type="button">Connect</button>
                            ${isCustom ? '<button class="vq-copy-btn" id="resetUrlBtn" type="button">Reset</button>' : ''}
                        </div>
                    </div>
                </div>
            `;
        } else if (voiceState === 'starting') {
            detailsHtml = `
                <div class="vq-setup-sub" style="margin-top:4px;">
                    Loading offline Bangla speech model… (a few seconds; first download may take ~1 min)
                </div>
            `;
        }

        voicePanel.innerHTML = `
            <div class="vq-panel-row">
                <label class="vq-enable-label">
                    <input type="checkbox" id="enableVoiceChk" ${checked} ${disabled} />
                    <span>Enable voice</span>
                </label>
                <div class="vq-panel-right">${statusBadge}</div>
            </div>
            ${detailsHtml}
        `;

        const chk = document.getElementById('enableVoiceChk');
        if (chk) {
            chk.addEventListener('change', onEnableToggle);
        }
        const toggleBtn = document.getElementById('toggleSetupBtn');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                setupExpanded = !setupExpanded;
                renderVoicePanel();
            });
        }
        const retryBtn = document.getElementById('retryServerBtn');
        if (retryBtn) {
            retryBtn.addEventListener('click', () => {
                setupHintMsg = '';
                verifyServer();
            });
        }
        const copyBtn = document.getElementById('copyCmdBtn');
        if (copyBtn) {
            copyBtn.addEventListener('click', () => {
                const cmdEl = document.getElementById('installCmdText');
                const cmd = cmdEl ? cmdEl.textContent : '';
                if (navigator.clipboard && cmd) {
                    navigator.clipboard.writeText(cmd).then(() => {
                        copyBtn.textContent = 'Copied!';
                        setTimeout(() => { if (!unmounted) copyBtn.textContent = 'Copy'; }, 1500);
                    }).catch(() => {});
                }
            });
        }
        const saveUrlBtn = document.getElementById('saveUrlBtn');
        if (saveUrlBtn) {
            saveUrlBtn.addEventListener('click', () => {
                const input = document.getElementById('sttUrlInput');
                const val = input ? input.value.trim() : '';
                SpeechInput.setApiUrl(val);
                setupHintMsg = '';
                verifyServer({ autoEnable: true });
            });
        }
        const resetUrlBtn = document.getElementById('resetUrlBtn');
        if (resetUrlBtn) {
            resetUrlBtn.addEventListener('click', () => {
                SpeechInput.setApiUrl('');
                setupHintMsg = '';
                verifyServer();
            });
        }

        syncMicIdlePrompt();
    }

    async function enableVoiceEngine() {
        voiceState = 'starting';
        setupHintMsg = '';
        renderVoicePanel();

        const res = await SpeechInput.enableServer();
        if (unmounted) return false;

        if (res.ok && res.ready) {
            voiceState = 'ready';
            setupExpanded = false;
            renderVoicePanel();
            return true;
        }

        // If /enable returned 404 (older server without /enable), check if /health is ready.
        if (res.status === 404) {
            const h = await SpeechInput.checkHealth();
            if (unmounted) return false;
            if (h.ok) {
                voiceState = 'ready';
                renderVoicePanel();
                return true;
            }
        }

        voiceState = 'unavailable';
        setupExpanded = true;
        setupHintMsg = res.error === 'timeout'
            ? 'Voice engine is still starting or downloading the model — tap Retry in a moment.'
            : 'Could not reach the local voice service. Run the one-time setup below, then tap Retry.';
        renderVoicePanel();
        return false;
    }

    async function onEnableToggle(e) {
        const wantEnabled = e.target.checked;
        if (wantEnabled) {
            const health = await SpeechInput.checkHealth();
            if (unmounted) return;
            if (!health.ok) {
                voiceState = 'unavailable';
                setupExpanded = true;
                setupHintMsg = 'Browsers cannot launch local programs directly — run this one-time setup to auto-start voice in the background:';
                renderVoicePanel();
                return;
            }
            if (health.ready) {
                voiceState = 'ready';
                setupExpanded = false;
                renderVoicePanel();
                return;
            }
            await enableVoiceEngine();
        } else {
            SpeechInput.cancel();
            if (state === 'listening') setMicVisual('idle');
            await SpeechInput.disableServer();
            if (unmounted) return;
            const health = await SpeechInput.checkHealth();
            if (unmounted) return;
            voiceState = health.ok ? (health.ready ? 'ready' : 'standby') : 'unavailable';
            renderVoicePanel();
        }
    }

    async function verifyServer({ autoEnable = false } = {}) {
        const health = await SpeechInput.checkHealth();
        if (unmounted) return;

        if (!health.ok) {
            voiceState = 'unavailable';
            // Show setup guide right away on desktop so fresh installs know what to run;
            // keep compact on small touch devices until tapped.
            if (!setupExpanded && !isTouchMobile) setupExpanded = true;
            renderVoicePanel();
            return;
        }

        if (health.ready) {
            voiceState = 'ready';
            setupExpanded = false;
            renderVoicePanel();
            return;
        }

        if (health.loading || autoEnable) {
            await enableVoiceEngine();
            return;
        }

        voiceState = 'standby';
        setupExpanded = false;
        renderVoicePanel();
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

        syncMicIdlePrompt();
    }

    function setMicVisual(newState, statusMsg) {
        state = newState;
        const micBtn    = document.getElementById('micBtn');
        const micIcon   = document.getElementById('micIcon');
        const statusEl  = document.getElementById('statusText');
        const levelRing = document.getElementById('levelRing');
        if (!micBtn) return;

        micBtn.className = 'vq-mic-btn'
            + (newState !== 'idle' ? ` vq-${newState}` : '')
            + (newState === 'idle' && voiceState !== 'ready' ? ' vq-mic-dim' : '');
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

        if (voiceState === 'starting') {
            setMicVisual('idle', 'Starting local Bangla voice engine…');
            return;
        }

        // If the background service is sleeping, wake it up on demand when tapped.
        if (voiceState === 'standby') {
            const ok = await enableVoiceEngine();
            if (ok && !unmounted) {
                setMicVisual('idle', 'Voice ready! Tap the mic and say the word');
            }
            return;
        }

        // If not connected yet, do a quick re-check before failing so newly started servers connect seamlessly.
        if (voiceState !== 'ready') {
            const health = await SpeechInput.checkHealth();
            if (unmounted) return;
            if (health.ok && health.ready) {
                voiceState = 'ready';
                setupExpanded = false;
                renderVoicePanel();
            } else if (health.ok) {
                const ok = await enableVoiceEngine();
                if (ok && !unmounted) {
                    setMicVisual('idle', 'Voice ready! Tap the mic and say the word');
                }
                return;
            } else {
                voiceState = 'unavailable';
                setupExpanded = true;
                renderVoicePanel();
                setMicVisual('idle', 'Set up voice above, or tap ✓ Got it');
                return;
            }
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
            setMicVisual('idle', 'Voice server disconnected — check setup above.');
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

    function unloadOnExit() {
        if (voiceState === 'ready' || voiceState === 'starting') {
            SpeechInput.disableServer(3000, { keepalive: true });
        }
    }

    window.addEventListener('pagehide', unloadOnExit);

    verifyServer();
    renderWord();

    return function unmount() {
        unmounted = true;
        window.removeEventListener('pagehide', unloadOnExit);
        if (advanceTimer) clearTimeout(advanceTimer);
        SpeechInput.cancel();
        Voice.stop();
        unloadOnExit();
        container.innerHTML = '';
    };
}
