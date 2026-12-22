/* =============================================
   BanglaKids — Story Engine
   mountStoryGame(container, data, subtitle) → unmount()

   Each page provides a `photo` (image path), an `emoji` (+ optional `bg` gradient)
   or a `color` (gradient standing in for a future real photo) —
   the engine renders whichever the page supplies.
   Optional data.quiz (picture questions after the last page) and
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
        </style>
    `;

    const content = container.querySelector('#gameContent');
    const gameBox = container.querySelector('#gameBox');
    const nextBtn = container.querySelector('#nextBtn');
    const prevBtn = container.querySelector('#prevBtn');

    function renderVisual(page) {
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
        if (data.audioId) {
            const n = pages.indexOf(page) + 1;
            Voice.playStoryPage(`audio/stories/${data.audioId}-${n}.mp3`, page.bangla, page.translit);
        } else {
            Voice.playBanglaText(page.bangla, page.translit);
        }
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
        nextBtn.innerText = currentPage < pages.length - 1 ? 'Next ➜' : (data.quiz ? 'Quiz ➜' : 'The End ⭐');
    }

    function renderQuiz(i) {
        const item = data.quiz[i];
        const ask = () => Voice.playStoryPage(`audio/stories/${data.audioId}-q${i + 1}.mp3`, item.question, item.translit);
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
            quizTimer = setTimeout(() => (i + 1 < data.quiz.length ? renderQuiz(i + 1) : showReward()), 1200);
        }));
        if (VoiceToggle.isOn()) ask();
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
