/* BanglaKids — Shared narration on/off button.
   VoiceToggle.mount(parentEl, onChange?) → adds a 🔊/🔇 button to parentEl (prepended).
   VoiceToggle.isOn()                      → whether auto-play narration is enabled.
   The choice is saved in localStorage and shared by every game that uses it.
   Games should check isOn() before auto-playing; tap-to-play stays available when off. */
const VoiceToggle = (() => {
    const KEY = 'banglakids-narration';
    const isOn = () => localStorage.getItem(KEY) !== 'off';

    function mount(parent, onChange) {
        const btn = document.createElement('button');
        btn.className = 'voice-toggle';
        const render = () => {
            const on = isOn();
            btn.textContent = on ? '🔊' : '🔇';
            btn.setAttribute('aria-pressed', String(on));
            btn.setAttribute('aria-label', on ? 'Narration on — tap to mute' : 'Narration off — tap to turn on');
        };
        btn.addEventListener('click', () => {
            localStorage.setItem(KEY, isOn() ? 'off' : 'on');
            if (!isOn()) Voice.stop();
            render();
            if (onChange) onChange(isOn());
        });
        render();
        parent.prepend(btn);
        return btn;
    }

    return { isOn, mount };
})();
