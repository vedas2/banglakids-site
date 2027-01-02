/* =============================================
   BanglaKids — Speech Input Module
   Records 16 kHz mono WAV from the browser microphone and sends it
   to the local/self-hosted Bangla STT server (api/stt_server.py).
   ============================================= */

const SpeechInput = (() => {
    const DEFAULT_API_URL = 'http://localhost:8001';
    const STORAGE_KEY = 'banglakids_stt_url';
    const TARGET_SAMPLE_RATE = 16000;

    let activeSession = null;

    function getApiUrl() {
        return (
            window.STT_API_URL ||
            localStorage.getItem(STORAGE_KEY) ||
            DEFAULT_API_URL
        ).replace(/\/+$/, '');
    }

    function getDefaultApiUrl() {
        return DEFAULT_API_URL;
    }

    function isCustomApiUrl() {
        return !!(window.STT_API_URL || localStorage.getItem(STORAGE_KEY));
    }

    function setApiUrl(url) {
        if (url && url.trim()) {
            localStorage.setItem(STORAGE_KEY, url.trim().replace(/\/+$/, ''));
        } else {
            localStorage.removeItem(STORAGE_KEY);
        }
    }

    function isSupported() {
        return !!(
            navigator.mediaDevices &&
            typeof navigator.mediaDevices.getUserMedia === 'function' &&
            (window.AudioContext || window.webkitAudioContext)
        );
    }

    async function checkHealth(timeoutMs = 2500) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const res = await fetch(`${getApiUrl()}/health`, {
                method: 'GET',
                signal: controller.signal,
            });
            if (!res.ok) return { ok: false, status: res.status };
            const data = await res.json();
            return { ok: data.status === 'ok', ...data };
        } catch (err) {
            return { ok: false, error: err.name === 'AbortError' ? 'timeout' : 'unreachable' };
        } finally {
            clearTimeout(timer);
        }
    }

    async function enableServer(timeoutMs = 120000) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const res = await fetch(`${getApiUrl()}/enable`, {
                method: 'POST',
                signal: controller.signal,
            });
            if (!res.ok) return { ok: false, status: res.status };
            const data = await res.json();
            return { ok: data.status === 'ok', ...data };
        } catch (err) {
            return { ok: false, error: err.name === 'AbortError' ? 'timeout' : 'unreachable' };
        } finally {
            clearTimeout(timer);
        }
    }

    async function disableServer(timeoutMs = 5000, { keepalive = false } = {}) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const res = await fetch(`${getApiUrl()}/disable`, {
                method: 'POST',
                keepalive,
                signal: controller.signal,
            });
            if (!res.ok) return { ok: false, status: res.status };
            const data = await res.json();
            return { ok: data.status === 'ok', ...data };
        } catch (err) {
            return { ok: false, error: err.name === 'AbortError' ? 'timeout' : 'unreachable' };
        } finally {
            clearTimeout(timer);
        }
    }

    function downsample(samples, inRate, outRate) {
        if (inRate === outRate || samples.length === 0) return samples;
        const ratio = inRate / outRate;
        const outLen = Math.max(1, Math.round(samples.length / ratio));
        const out = new Float32Array(outLen);
        for (let i = 0; i < outLen; i++) {
            const pos = i * ratio;
            const idx = Math.floor(pos);
            const frac = pos - idx;
            const a = samples[idx] || 0;
            const b = samples[Math.min(idx + 1, samples.length - 1)] || a;
            out[i] = a + (b - a) * frac;
        }
        return out;
    }

    function encodeWav(float32Samples, sampleRate) {
        const buffer = new ArrayBuffer(44 + float32Samples.length * 2);
        const view = new DataView(buffer);

        function writeStr(offset, str) {
            for (let i = 0; i < str.length; i++) {
                view.setUint8(offset + i, str.charCodeAt(i));
            }
        }

        writeStr(0, 'RIFF');
        view.setUint32(4, 36 + float32Samples.length * 2, true);
        writeStr(8, 'WAVE');
        writeStr(12, 'fmt ');
        view.setUint32(16, 16, true);             // PCM header size
        view.setUint16(20, 1, true);              // PCM format
        view.setUint16(22, 1, true);              // Mono
        view.setUint32(24, sampleRate, true);     // Sample rate
        view.setUint32(28, sampleRate * 2, true); // Byte rate
        view.setUint16(32, 2, true);              // Block align
        view.setUint16(34, 16, true);             // Bits per sample
        writeStr(36, 'data');
        view.setUint32(40, float32Samples.length * 2, true);

        let offset = 44;
        for (let i = 0; i < float32Samples.length; i++, offset += 2) {
            const s = Math.max(-1, Math.min(1, float32Samples[i]));
            view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
        }

        return new Blob([buffer], { type: 'audio/wav' });
    }

    function concatChunks(chunks) {
        const total = chunks.reduce((sum, c) => sum + c.length, 0);
        const merged = new Float32Array(total);
        let offset = 0;
        for (const c of chunks) {
            merged.set(c, offset);
            offset += c.length;
        }
        return merged;
    }

    function cancel() {
        if (activeSession) {
            activeSession.abort();
            activeSession = null;
        }
    }

    function stopRecording() {
        if (activeSession) {
            activeSession.finish();
        }
    }

    /**
     * Record a short utterance from the microphone as a 16 kHz mono WAV Blob.
     * Auto-stops shortly after the child finishes speaking, or when stopRecording() is called.
     */
    function recordUtterance({
        maxDurationMs = 4500,
        silenceDurationMs = 950,
        speechThreshold = 0.022,
        silenceThreshold = 0.015,
        onLevel = null,
    } = {}) {
        cancel();

        return new Promise(async (resolve, reject) => {
            if (!isSupported()) {
                reject(new Error('Microphone recording is not supported in this browser.'));
                return;
            }

            let stream = null;
            let audioCtx = null;
            let source = null;
            let processor = null;
            let maxTimer = null;
            let settled = false;
            let chunks = [];
            let heardSpeech = false;
            let speechFrames = 0;
            let silenceStartAt = null;
            let inputRate = 48000;

            function cleanup() {
                if (maxTimer) { clearTimeout(maxTimer); maxTimer = null; }
                if (processor) {
                    processor.onaudioprocess = null;
                    try { processor.disconnect(); } catch (_) {}
                }
                if (source) { try { source.disconnect(); } catch (_) {} }
                if (audioCtx) { audioCtx.close().catch(() => {}); }
                if (stream) { stream.getTracks().forEach(t => t.stop()); }
                if (onLevel) onLevel(0);
                activeSession = null;
            }

            function finish() {
                if (settled) return;
                settled = true;
                cleanup();
                const merged = concatChunks(chunks);
                const resampled = downsample(merged, inputRate, TARGET_SAMPLE_RATE);
                const wav = encodeWav(resampled, TARGET_SAMPLE_RATE);
                resolve(wav);
            }

            function abort() {
                if (settled) return;
                settled = true;
                cleanup();
                reject(new DOMException('Recording cancelled', 'AbortError'));
            }

            activeSession = { finish, abort };

            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    audio: {
                        channelCount: 1,
                        echoCancellation: true,
                        noiseSuppression: true,
                        autoGainControl: true,
                    },
                });
            } catch (err) {
                settled = true;
                cleanup();
                reject(err);
                return;
            }

            if (settled) {
                stream.getTracks().forEach(t => t.stop());
                return;
            }

            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioCtx();
            inputRate = audioCtx.sampleRate || 48000;
            source = audioCtx.createMediaStreamSource(stream);
            processor = audioCtx.createScriptProcessor(4096, 1, 1);

            processor.onaudioprocess = (e) => {
                if (settled) return;
                const input = e.inputBuffer.getChannelData(0);
                chunks.push(new Float32Array(input));

                // Compute frame RMS for visual meter + auto-stop silence detection
                let sumSq = 0;
                for (let i = 0; i < input.length; i++) sumSq += input[i] * input[i];
                const rms = Math.sqrt(sumSq / input.length);
                if (onLevel) onLevel(Math.min(1, rms * 8));

                const now = performance.now();
                if (rms >= speechThreshold) {
                    speechFrames++;
                    if (speechFrames >= 2) heardSpeech = true;
                    silenceStartAt = null;
                } else if (heardSpeech && rms < silenceThreshold) {
                    if (silenceStartAt === null) silenceStartAt = now;
                    if (now - silenceStartAt >= silenceDurationMs) {
                        finish();
                    }
                }
            };

            source.connect(processor);
            processor.connect(audioCtx.destination);
            maxTimer = setTimeout(finish, maxDurationMs);
        });
    }

    async function recognize({ audioBlob, expected, translit = '', vocab = [], accept = [] }) {
        const form = new FormData();
        form.append('audio', audioBlob, 'recording.wav');
        form.append('expected', expected);
        if (translit) form.append('translit', translit);
        if (vocab.length) form.append('vocab', vocab.join(', '));
        if (accept.length) form.append('accept', accept.join(', '));

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        try {
            const res = await fetch(`${getApiUrl()}/recognize`, {
                method: 'POST',
                body: form,
                signal: controller.signal,
            });
            if (!res.ok) {
                return { match: false, error: `server_error_${res.status}` };
            }
            return await res.json();
        } catch (err) {
            return {
                match: false,
                error: err.name === 'AbortError' ? 'timeout' : 'unreachable',
            };
        } finally {
            clearTimeout(timer);
        }
    }

    return {
        getApiUrl,
        getDefaultApiUrl,
        isCustomApiUrl,
        setApiUrl,
        isSupported,
        checkHealth,
        enableServer,
        disableServer,
        recordUtterance,
        stopRecording,
        cancel,
        recognize,
    };
})();
