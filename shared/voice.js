/* =============================================
   BanglaKids — Voice Module
   All speech is pre-recorded Sarvam AI audio; the browser's built-in
   speech synthesis is never used. A missing clip stays silent, and
   scripts/check.py fails when one is missing.
   Record new clips: python3 api/generate_word_audio.py (words, letters)
                     python3 api/generate_story_audio.py (stories)

   Methods:
   - Voice.letter(char)      — audio/letters/{char}.mp3
   - Voice.bangla(text)      — audio/words/{text}.mp3
   - Voice.tryAgain()        — spoken after a wrong answer
   - Voice.playClip(url)     — any clip (story pages)
   - Voice.stop()
   - Voice.correct()         — synthesized sound effect
   - Voice.confetti()        — synthesized sound effect
   ============================================= */

const Voice = (() => {
    let currentAudio = null;

    /** Stop any narration that is currently playing. */
    function stop() {
        if (currentAudio) { currentAudio.pause(); currentAudio.currentTime = 0; }
    }

    function playClip(url) {
        stop();
        currentAudio = new Audio(url);
        currentAudio.play().catch(err => {
            // AbortError = another clip took over before this one started.
            if (err.name !== 'AbortError') console.warn(`Audio playback failed for ${url}:`, err);
        });
    }

    const bangla = text => playClip(`audio/words/${encodeURIComponent(text)}.mp3`);

    function correct() {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            // Quick two-note ding: G5 → C6
            [[784, 0], [1047, 0.15]].forEach(([freq, delay]) => {
                const osc  = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.type = 'sine';
                osc.frequency.value = freq;
                const t = ctx.currentTime + delay;
                gain.gain.setValueAtTime(0.3, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
                osc.start(t);
                osc.stop(t + 0.3);
            });
        } catch (e) { /* AudioContext not available */ }
    }

    function confetti() {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            // Ascending arpeggio: C5 E5 G5 C6
            [523, 659, 784, 1047].forEach((freq, i) => {
                const osc  = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.type = 'sine';
                osc.frequency.value = freq;
                const t = ctx.currentTime + i * 0.1;
                gain.gain.setValueAtTime(0.28, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
                osc.start(t);
                osc.stop(t + 0.45);
            });
        } catch (e) { /* AudioContext not available */ }
    }

    return {
        letter: char => playClip(`audio/letters/${encodeURIComponent(char)}.mp3`),
        bangla,
        tryAgain: () => bangla('আবার চেষ্টা করো'),
        playClip,
        stop,
        correct,
        confetti
    };
})();
