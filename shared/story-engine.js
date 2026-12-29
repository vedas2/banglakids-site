/* =============================================
   BanglaKids — Story Engine
   mountStoryGame(container, data, subtitle) → unmount()

   Each page provides a `backdrop` (animated full-bleed illustrated image with
   optional `anim` and `fx`), a `photo` (static image path), an `emoji`
   (+ optional `bg` gradient), or a `color` (gradient placeholder) —
   the engine renders whichever the page supplies.
   Optional data.quiz (picture questions after the last page),
   data.moral (question-and-answer lesson shown after the quiz), and
   data.credits (photo attributions, shown from the reward screen).
   ============================================= */

function mountStoryGame(container, data, subtitle) {
    const pages = data.pages;
    let currentPage = 0;
    let quizTimer = null;

    container.innerHTML = `
        <div class="game-container" id="gameBox">
            <a href="#home" class="btn-back">✖</a>
            <div class="progress-bar"><div class="progress-fill" id="progressFill"></div></div>
            <div class="level-indicator" id="levelIndicator">${subtitle || data.title || ''}</div>
            <div id="gameContent" class="screen active" style="padding: 0;"></div>
            <div class="story-nav" id="storyNav">
                <button class="btn-secondary" id="prevBtn" style="display:none;">◀ Back</button>
                <button class="btn-main" id="nextBtn" style="margin: 0; width: auto; flex: 1;">Next ➜</button>
            </div>
        </div>
        <style>
            .story-nav { display: flex; gap: 10px; padding: 0 18px 20px; align-items: center; }
            .story-page { display: flex; flex-direction: column; width: 100%; height: 100%; }
            .story-visual {
                position: relative;
                flex: 1;
                min-height: 0;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 5.5rem;
                cursor: pointer;
            }
            .story-visual img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
            .story-backdrop-wrap { overflow: hidden; background: #1f2a24; }
            .story-backdrop-wrap .story-backdrop-img {
                object-fit: cover;
                will-change: transform;
                animation-duration: 14s;
                animation-timing-function: ease-in-out;
                animation-iteration-count: infinite;
                animation-direction: alternate;
            }
            .story-backdrop-wrap[data-anim="zoom-in"] .story-backdrop-img  { animation-name: storyZoomIn; }
            .story-backdrop-wrap[data-anim="zoom-out"] .story-backdrop-img { animation-name: storyZoomOut; }
            .story-backdrop-wrap[data-anim="pan-right"] .story-backdrop-img { animation-name: storyPanRight; }
            .story-backdrop-wrap[data-anim="pan-left"] .story-backdrop-img  { animation-name: storyPanLeft; }
            .story-backdrop-wrap[data-anim="pan-up"] .story-backdrop-img    { animation-name: storyPanUp; }
            .story-backdrop-wrap[data-anim="drift"] .story-backdrop-img     { animation-name: storyDrift; }
            @keyframes storyZoomIn {
                from { transform: scale(1.01) translate(0%, 0%); }
                to   { transform: scale(1.15) translate(-2%, -1.5%); }
            }
            @keyframes storyZoomOut {
                from { transform: scale(1.16) translate(1.5%, -1%); }
                to   { transform: scale(1.01) translate(-1%, 1%); }
            }
            @keyframes storyPanRight {
                from { transform: scale(1.14) translate(-4%, 0%); }
                to   { transform: scale(1.14) translate(4%, -1.5%); }
            }
            @keyframes storyPanLeft {
                from { transform: scale(1.14) translate(4%, -1%); }
                to   { transform: scale(1.14) translate(-4%, 0.5%); }
            }
            @keyframes storyPanUp {
                from { transform: scale(1.16) translate(0%, 4.5%); }
                to   { transform: scale(1.12) translate(0%, -4.5%); }
            }
            @keyframes storyDrift {
                from { transform: scale(1.08) translate(-2.5%, 2%); }
                to   { transform: scale(1.16) translate(2.5%, -2%); }
            }
            .story-backdrop-fade {
                position: absolute;
                inset: 0;
                pointer-events: none;
                background: linear-gradient(to top, rgba(255,255,255,0.22), transparent 24%);
            }
            .story-backdrop-fx {
                position: absolute;
                inset: 0;
                pointer-events: none;
                overflow: hidden;
            }
            .story-backdrop-fx span {
                position: absolute;
                display: block;
                opacity: 0;
            }
            /* Sunbeams + golden motes */
            .story-fx-sunbeams::before {
                content: '';
                position: absolute;
                inset: -30%;
                background: linear-gradient(125deg, transparent 28%, rgba(255, 244, 184, 0.22) 45%, transparent 62%);
                animation: storySunSweep 9s ease-in-out infinite alternate;
            }
            @keyframes storySunSweep {
                from { transform: translateX(-12%) rotate(-2deg); opacity: 0.55; }
                to   { transform: translateX(12%) rotate(2deg); opacity: 0.9; }
            }
            .story-fx-sunbeams span,
            .story-fx-sparkles span {
                width: 8px; height: 8px; border-radius: 50%;
                background: radial-gradient(circle, #fffde7 0%, rgba(255, 224, 102, 0.85) 50%, transparent 75%);
                box-shadow: 0 0 8px rgba(255, 235, 130, 0.8);
                animation: storyFloatUp 6.5s ease-in-out infinite;
            }
            /* Drifting flower petals */
            .story-fx-petals span {
                width: 11px; height: 7px;
                border-radius: 70% 30% 70% 30%;
                background: rgba(255, 198, 224, 0.82);
                box-shadow: 0 1px 4px rgba(180, 70, 120, 0.25);
                animation: storyFallSway 8s linear infinite;
            }
            /* Drifting breeze leaves */
            .story-fx-leaves span {
                width: 12px; height: 7px;
                border-radius: 80% 0 80% 0;
                background: rgba(139, 195, 74, 0.78);
                animation: storyFallSway 8.5s linear infinite;
            }
            /* Drifting sunlit cloud wisps */
            .story-fx-clouds span {
                width: 90px; height: 26px; border-radius: 999px;
                background: rgba(255, 255, 255, 0.24);
                filter: blur(6px);
                animation: storyCloudGlide 14s linear infinite;
            }
            /* Warm sunset fireflies */
            .story-fx-fireflies span {
                width: 9px; height: 9px; border-radius: 50%;
                background: radial-gradient(circle, #fff9c4 0%, #ffd54f 45%, transparent 75%);
                box-shadow: 0 0 12px 2px rgba(255, 213, 79, 0.85);
                animation: storyFirefly 5.5s ease-in-out infinite;
            }
            .story-backdrop-fx span:nth-child(1) { left: 12%; top: 18%; animation-delay: 0s;   animation-duration: 6.2s; }
            .story-backdrop-fx span:nth-child(2) { left: 32%; top: 68%; animation-delay: 1.1s; animation-duration: 7.4s; }
            .story-backdrop-fx span:nth-child(3) { left: 54%; top: 30%; animation-delay: 2.2s; animation-duration: 6.8s; }
            .story-backdrop-fx span:nth-child(4) { left: 74%; top: 62%; animation-delay: 0.7s; animation-duration: 7.9s; }
            .story-backdrop-fx span:nth-child(5) { left: 86%; top: 24%; animation-delay: 1.8s; animation-duration: 6.5s; }
            .story-backdrop-fx span:nth-child(6) { left: 22%; top: 48%; animation-delay: 2.9s; animation-duration: 7.1s; }
            .story-fx-petals span:nth-child(n),
            .story-fx-leaves span:nth-child(n)   { top: -12px; }
            .story-fx-clouds span:nth-child(1)   { top: 10%; left: -30%; animation-delay: 0s;   animation-duration: 15s; }
            .story-fx-clouds span:nth-child(2)   { top: 22%; left: -30%; animation-delay: 4s;   animation-duration: 18s; }
            .story-fx-clouds span:nth-child(3)   { top: 16%; left: -30%; animation-delay: 8s;   animation-duration: 14s; }
            .story-fx-clouds span:nth-child(4)   { top: 30%; left: -30%; animation-delay: 2s;   animation-duration: 20s; }
            .story-fx-clouds span:nth-child(5)   { top: 8%;  left: -30%; animation-delay: 11s;  animation-duration: 16s; }
            .story-fx-clouds span:nth-child(6)   { top: 26%; left: -30%; animation-delay: 6s;   animation-duration: 17s; }
            @keyframes storyFloatUp {
                0%   { transform: translate(0, 14px) scale(0.6); opacity: 0; }
                30%  { opacity: 0.9; }
                70%  { opacity: 0.75; }
                100% { transform: translate(12px, -34px) scale(1.1); opacity: 0; }
            }
            @keyframes storyFallSway {
                0%   { transform: translate(0, 0) rotate(0deg); opacity: 0; }
                12%  { opacity: 0.85; }
                50%  { transform: translate(26px, 170px) rotate(160deg); opacity: 0.8; }
                88%  { opacity: 0.75; }
                100% { transform: translate(-14px, 340px) rotate(320deg); opacity: 0; }
            }
            @keyframes storyCloudGlide {
                0%   { transform: translateX(0); opacity: 0; }
                15%  { opacity: 0.85; }
                85%  { opacity: 0.85; }
                100% { transform: translateX(520px); opacity: 0; }
            }
            @keyframes storyFirefly {
                0%, 100% { transform: translate(0, 0) scale(0.65); opacity: 0.15; }
                35%      { transform: translate(14px, -16px) scale(1.15); opacity: 0.95; }
                70%      { transform: translate(-10px, -24px) scale(0.85); opacity: 0.55; }
            }
            @media (prefers-reduced-motion: reduce) {
                .story-backdrop-wrap .story-backdrop-img,
                .story-backdrop-fx::before,
                .story-backdrop-fx span { animation: none !important; }
            }
            .story-quiz { display: flex; flex-direction: column; height: 100%; padding: 0 14px 14px; text-align: center; }
            .story-options { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 10px; margin-top: 12px; }
            .story-option { min-height: 0; padding: 0; border: 4px solid #eee; border-radius: 14px; overflow: hidden; background: #eee; cursor: pointer; }
            .story-option img { display: block; width: 100%; height: 100%; object-fit: cover; }
            .story-option.right { border-color: #43a047; }
            .story-option.wrong { border-color: #e53935; opacity: 0.5; }
            .story-credits { overflow-y: auto; height: 100%; padding: 12px 18px; font-size: 0.8rem; text-align: left; }
            .story-photo-note {
                position: absolute;
                bottom: 10px;
                right: 14px;
                font-size: 0.7rem;
                font-style: italic;
                color: rgba(255,255,255,0.75);
            }
            .story-text-box {
                background: white;
                padding: 16px 20px 20px;
                text-align: center;
                cursor: pointer;
            }
            .story-bangla { font-size: 1.6rem; font-weight: bold; color: #333; line-height: 1.3; }
            .story-translit { font-size: 1rem; color: #888; margin-top: 4px; }
            .story-english { font-size: 0.95rem; color: #aaa; margin-top: 6px; }
            .story-moral { display: flex; flex-direction: column; width: 100%; height: 100%; }
            .story-moral .story-visual { flex: 0 0 185px; }
            .story-moral-body {
                flex: 1;
                min-height: 0;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 10px;
                padding: 14px 18px 18px;
                overflow-y: auto;
                text-align: center;
            }
            .story-moral-badge {
                display: inline-block;
                padding: 4px 12px;
                border-radius: 999px;
                background: #fce4ec;
                color: #c2185b;
                font-size: 0.8rem;
                font-weight: bold;
            }
            .story-moral-q {
                width: 100%;
                padding: 10px 12px;
                border-radius: 14px;
                background: #f8f9fa;
                cursor: pointer;
            }
            .story-moral-q .story-bangla { font-size: 1.3rem; }
            .story-moral-q .story-translit { font-size: 0.88rem; }
            .story-moral-q .story-english { font-size: 0.84rem; margin-top: 3px; }
            .story-moral-a {
                display: none;
                width: 100%;
                padding: 12px 14px;
                border-radius: 16px;
                background: #fff8e1;
                border: 2px solid #ffd54f;
                cursor: pointer;
            }
            .story-moral-a.revealed {
                display: block;
                animation: storyMoralReveal 0.45s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            }
            .story-moral-a .story-bangla { font-size: 1.28rem; color: #5d4037; }
            .story-moral-a .story-translit { font-size: 0.86rem; color: #8d6e63; }
            .story-moral-a .story-english { font-size: 0.84rem; color: #8d6e63; margin-top: 3px; }
            @keyframes storyMoralReveal {
                from { opacity: 0; transform: translateY(10px) scale(0.95); }
                to   { opacity: 1; transform: translateY(0) scale(1); }
            }
            .story-moral-btn { margin-top: auto; margin-bottom: 0; width: 100%; }
        </style>
    `;

    const content = container.querySelector('#gameContent');
    const gameBox = container.querySelector('#gameBox');
    const nextBtn = container.querySelector('#nextBtn');
    const prevBtn = container.querySelector('#prevBtn');

    function renderVisual(page) {
        if (page.backdrop) {
            return `
                <div class="story-visual story-backdrop-wrap" data-anim="${page.anim || 'zoom-in'}">
                    <img class="story-backdrop-img" src="${page.backdrop}" alt="${page.english}">
                    <div class="story-backdrop-fx story-fx-${page.fx || 'sparkles'}" aria-hidden="true">
                        <span></span><span></span><span></span><span></span><span></span><span></span>
                    </div>
                    <div class="story-backdrop-fade" aria-hidden="true"></div>
                </div>`;
        }
        if (page.photo) {
            return `
                <div class="story-visual" style="background:#263238;">
                    <img src="${page.photo}" alt="${page.english}">
                </div>`;
        }
        if (page.color) {
            return `
                <div class="story-visual" style="background:${page.color};">
                    <span class="story-photo-note">photo coming soon</span>
                </div>`;
        }
        return `
            <div class="story-visual" style="background:${page.bg || 'linear-gradient(160deg, #e0f7fa, #b2ebf2)'};">
                ${page.emoji || ''}
            </div>`;
    }

    function playPage(page) {
        Voice.playClip(`audio/stories/${data.audioId}-${pages.indexOf(page) + 1}.mp3`);
    }

    function renderPage() {
        const page = pages[currentPage];
        container.querySelector('#progressFill').style.width = (currentPage / pages.length) * 100 + '%';

        content.innerHTML = `
            <div class="story-page">
                ${renderVisual(page)}
                <div class="story-text-box">
                    <div class="story-bangla">${page.bangla}</div>
                    <div class="story-translit">(${page.translit})</div>
                    <div class="story-english">${page.english}</div>
                </div>
            </div>
        `;
        content.querySelector('.story-visual').addEventListener('click', () => playPage(page));
        content.querySelector('.story-text-box').addEventListener('click', () => playPage(page));
        if (VoiceToggle.isOn()) playPage(page);

        prevBtn.style.display = currentPage > 0 ? 'inline-block' : 'none';
        nextBtn.innerText = currentPage < pages.length - 1 ? 'Next ➜' : (data.quiz ? 'Quiz ➜' : (data.moral ? 'Moral ➜' : 'The End ⭐'));
    }

    function renderQuiz(i) {
        const item = data.quiz[i];
        const ask = () => Voice.playClip(`audio/stories/${data.audioId}-q${i + 1}.mp3`);
        container.querySelector('#storyNav').style.display = 'none';
        content.innerHTML = `
            <div class="story-quiz">
                <div class="story-text-box">
                    <div class="story-bangla">${item.question}</div>
                    <div class="story-translit">(${item.translit})</div>
                    <div class="story-english">${item.english}</div>
                </div>
                <div class="story-options">
                    ${item.options.map((src, n) => `<button class="story-option" data-src="${src}" aria-label="Picture ${n + 1}"><img src="${src}" alt=""></button>`).join('')}
                </div>
            </div>
        `;
        content.querySelector('.story-text-box').addEventListener('click', ask);
        let solved = false;
        content.querySelectorAll('.story-option').forEach(btn => btn.addEventListener('click', () => {
            if (solved) return;
            if (btn.dataset.src !== item.answer) {
                btn.classList.add('wrong');
                return;
            }
            solved = true;
            btn.classList.add('right');
            Voice.correct();
            quizTimer = setTimeout(() => {
                if (i + 1 < data.quiz.length) renderQuiz(i + 1);
                else if (data.moral) renderMoral();
                else showReward();
            }, 1200);
        }));
        if (VoiceToggle.isOn()) ask();
    }

    function renderMoral() {
        const moral = data.moral;
        const askPrompt = () => Voice.playClip(`audio/stories/${data.audioId}-moral-q.mp3`);
        const speakLesson = () => Voice.playClip(`audio/stories/${data.audioId}-moral-a.mp3`);
        container.querySelector('#storyNav').style.display = 'none';
        content.innerHTML = `
            <div class="story-moral">
                ${moral.backdrop ? renderVisual({ backdrop: moral.backdrop, anim: moral.anim || 'drift', fx: moral.fx || 'sparkles', english: moral.lessonEnglish }) : ''}
                <div class="story-moral-body">
                    <div class="story-moral-badge">💡 গল্পের শিক্ষা · Moral</div>
                    <div class="story-moral-q" id="moralQuestion">
                        <div class="story-bangla">${moral.prompt}</div>
                        <div class="story-translit">(${moral.promptTranslit})</div>
                        <div class="story-english">${moral.promptEnglish}</div>
                    </div>
                    <div class="story-moral-a" id="moralAnswer">
                        <div class="story-bangla">✨ ${moral.lesson}</div>
                        <div class="story-translit">(${moral.lessonTranslit})</div>
                        <div class="story-english">${moral.lessonEnglish}</div>
                    </div>
                    <button class="btn-main story-moral-btn" id="moralActionBtn">উত্তর দেখো · See Answer ➜</button>
                </div>
            </div>
        `;
        const qBox = content.querySelector('#moralQuestion');
        const aBox = content.querySelector('#moralAnswer');
        const actionBtn = content.querySelector('#moralActionBtn');
        let revealed = false;

        qBox.addEventListener('click', askPrompt);
        aBox.addEventListener('click', speakLesson);
        actionBtn.addEventListener('click', () => {
            if (!revealed) {
                revealed = true;
                aBox.classList.add('revealed');
                actionBtn.innerText = 'The End ⭐';
                if (VoiceToggle.isOn()) speakLesson();
            } else {
                showReward();
            }
        });
        if (VoiceToggle.isOn()) askPrompt();
    }

    function showCredits() {
        content.innerHTML = `
            <div class="story-credits">
                <h3>Photo credits (Wikimedia Commons)</h3>
                ${data.credits.map(c => `<p>${c.page}. ${c.artist}, <a href="${c.licenseUrl || c.source}" target="_blank" rel="noopener">${c.license}</a>, <a href="${c.source}" target="_blank" rel="noopener">source</a> (${c.changes})</p>`).join('')}
                <button class="btn-main" id="homeBtn">Back to Home ➜</button>
            </div>
        `;
        content.querySelector('#homeBtn').addEventListener('click', () => { location.hash = '#home'; });
    }

    function showReward() {
        container.querySelector('#progressFill').style.width = '100%';
        container.querySelector('#storyNav').style.display = 'none';
        content.innerHTML = `
            <div class="star-container" style="margin-top: 40px;">
                <span class="star">⭐</span>
                <span class="star">⭐</span>
                <span class="star">⭐</span>
            </div>
            <div class="reward-text">শাবাশ!</div>
            <div class="sub-text">${data.title ? `You finished "${data.title}"!` : 'You finished the story!'}</div>
            <button class="btn-main" id="homeBtn">Back to Home ➜</button>
            ${data.credits ? '<button class="btn-secondary" id="creditsBtn">📷 Photo credits</button>' : ''}
        `;
        content.querySelector('#homeBtn').addEventListener('click', () => { location.hash = '#home'; });
        const creditsBtn = content.querySelector('#creditsBtn');
        if (creditsBtn) creditsBtn.addEventListener('click', showCredits);
        createConfetti(gameBox);
        Voice.confetti();
    }

    nextBtn.addEventListener('click', () => {
        if (currentPage < pages.length - 1) {
            currentPage++;
            renderPage();
        } else if (data.quiz) {
            container.querySelector('#progressFill').style.width = '100%';
            renderQuiz(0);
        } else if (data.moral) {
            container.querySelector('#progressFill').style.width = '100%';
            renderMoral();
        } else {
            showReward();
        }
    });
    prevBtn.addEventListener('click', () => {
        if (currentPage > 0) {
            currentPage--;
            renderPage();
        }
    });

    VoiceToggle.mount(container.querySelector('#storyNav'), on => {
        if (on) playPage(pages[currentPage]);
    });

    renderPage();

    return function unmount() {
        clearTimeout(quizTimer);
        Voice.stop();
        container.innerHTML = '';
    };
}
