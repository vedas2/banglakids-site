/* Inline SVG illustrations for printable cards, keyed by printable id.
   Only ids present here render as illustrations; others fall back to the
   placeholder box in printables-engine.js. */

window.PRINTABLES_IMAGES = {
    water: `
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="water glass">
            <circle cx="100" cy="100" r="90" fill="#e3f2fd"/>
            <path d="M65 55 H135 L122 165 Q100 178 78 165 Z" fill="#ffffff" stroke="#1976d2" stroke-width="5" stroke-linejoin="round"/>
            <path d="M70 100 L130 100 L122 165 Q100 178 78 165 Z" fill="#4fc3f7"/>
            <ellipse cx="86" cy="95" rx="4" ry="6" fill="#ffffff" opacity="0.8"/>
            <ellipse cx="102" cy="118" rx="3" ry="5" fill="#ffffff" opacity="0.6"/>
            <line x1="72" y1="60" x2="80" y2="60" stroke="#bbdefb" stroke-width="4" stroke-linecap="round"/>
        </svg>
    `,
    school: `
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="school building">
            <circle cx="100" cy="100" r="90" fill="#fff3e0"/>
            <rect x="40" y="90" width="120" height="80" rx="4" fill="#ffb74d" stroke="#e65100" stroke-width="5"/>
            <polygon points="30,90 100,45 170,90" fill="#e57373" stroke="#c62828" stroke-width="5" stroke-linejoin="round"/>
            <rect x="88" y="125" width="24" height="45" fill="#5d4037"/>
            <rect x="52" y="105" width="22" height="22" fill="#e1f5fe" stroke="#0277bd" stroke-width="3"/>
            <rect x="126" y="105" width="22" height="22" fill="#e1f5fe" stroke="#0277bd" stroke-width="3"/>
            <line x1="100" y1="45" x2="100" y2="25" stroke="#795548" stroke-width="4"/>
            <path d="M100 25 L122 32 L100 39 Z" fill="#43a047"/>
        </svg>
    `,
    shoes: `
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="shoes">
            <circle cx="100" cy="100" r="90" fill="#ede7f6"/>
            <path d="M35 125 Q35 110 50 108 L100 100 Q120 96 138 108 L160 122 Q170 128 168 138 Q166 148 152 148 L45 148 Q33 148 33 138 Q33 130 35 125 Z" fill="#9575cd" stroke="#4527a0" stroke-width="5" stroke-linejoin="round"/>
            <rect x="33" y="145" width="137" height="14" rx="7" fill="#4527a0"/>
            <path d="M60 118 L80 100" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>
            <path d="M72 126 L92 108" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>
            <path d="M84 134 L104 116" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>
        </svg>
    `,
    toy: `
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="socks">
            <circle cx="100" cy="100" r="90" fill="#fce4ec"/>
            <path d="M70 40 H120 V110 Q120 120 130 124 L165 140 Q178 146 172 160 Q166 172 150 168 L90 150 Q65 143 62 118 L60 40 Z" fill="#f06292" stroke="#ad1457" stroke-width="5" stroke-linejoin="round"/>
            <rect x="70" y="40" width="50" height="16" fill="#ffffff"/>
            <rect x="70" y="60" width="50" height="10" fill="#ffffff" opacity="0.7"/>
        </svg>
    `,
    cold: `
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="winter cold">
            <circle cx="100" cy="100" r="90" fill="#e1f5fe"/>
            <g stroke="#0288d1" stroke-width="6" stroke-linecap="round">
                <line x1="100" y1="45" x2="100" y2="155"/>
                <line x1="45" y1="100" x2="155" y2="100"/>
                <line x1="65" y1="65" x2="135" y2="135"/>
                <line x1="135" y1="65" x2="65" y2="135"/>
            </g>
            <g stroke="#0288d1" stroke-width="5" stroke-linecap="round">
                <line x1="100" y1="45" x2="88" y2="60"/>
                <line x1="100" y1="45" x2="112" y2="60"/>
                <line x1="100" y1="155" x2="88" y2="140"/>
                <line x1="100" y1="155" x2="112" y2="140"/>
                <line x1="45" y1="100" x2="60" y2="88"/>
                <line x1="45" y1="100" x2="60" y2="112"/>
                <line x1="155" y1="100" x2="140" y2="88"/>
                <line x1="155" y1="100" x2="140" y2="112"/>
            </g>
            <circle cx="100" cy="100" r="14" fill="#4fc3f7"/>
        </svg>
    `,
    jacket: `
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="jacket">
            <circle cx="100" cy="100" r="90" fill="#e0f2f1"/>
            <path d="M100 45 L80 60 L60 55 L35 90 L55 105 L65 95 L65 165 H135 V95 L145 105 L165 90 L140 55 L120 60 Z" fill="#26a69a" stroke="#00695c" stroke-width="5" stroke-linejoin="round"/>
            <path d="M80 60 L100 75 L120 60" fill="none" stroke="#00695c" stroke-width="4" stroke-linejoin="round"/>
            <line x1="100" y1="75" x2="100" y2="160" stroke="#00695c" stroke-width="4"/>
            <circle cx="100" cy="90" r="3" fill="#004d40"/>
            <circle cx="100" cy="110" r="3" fill="#004d40"/>
            <circle cx="100" cy="130" r="3" fill="#004d40"/>
        </svg>
    `,
    tv: `
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="television">
            <circle cx="100" cy="100" r="90" fill="#eceff1"/>
            <rect x="40" y="55" width="120" height="80" rx="8" fill="#37474f" stroke="#263238" stroke-width="5"/>
            <rect x="52" y="67" width="96" height="56" rx="4" fill="#4fc3f7"/>
            <polygon points="90,85 90,105 110,95" fill="#ffffff"/>
            <rect x="90" y="135" width="20" height="16" fill="#37474f"/>
            <rect x="70" y="151" width="60" height="10" rx="4" fill="#263238"/>
        </svg>
    `,
    hungry: `
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="hungry child">
            <circle cx="100" cy="100" r="90" fill="#fff8e1"/>
            <path d="M40 100 Q40 145 100 145 Q160 145 160 100 Z" fill="#ffb74d" stroke="#e65100" stroke-width="5" stroke-linejoin="round"/>
            <ellipse cx="100" cy="100" rx="60" ry="14" fill="#fff3e0" stroke="#e65100" stroke-width="5"/>
            <path d="M75 80 Q72 65 80 55" stroke="#bdbdbd" stroke-width="5" stroke-linecap="round" fill="none" opacity="0.7"/>
            <path d="M100 80 Q97 62 105 50" stroke="#bdbdbd" stroke-width="5" stroke-linecap="round" fill="none" opacity="0.7"/>
            <path d="M125 80 Q122 65 130 55" stroke="#bdbdbd" stroke-width="5" stroke-linecap="round" fill="none" opacity="0.7"/>
        </svg>
    `,
    banana: `
        <div class="printable-emoji" style="background:#fffde7;" role="img" aria-label="banana">🍌</div>
    `,
    icecream: `
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ice cream">
            <circle cx="100" cy="100" r="90" fill="#fce4ec"/>
            <circle cx="100" cy="80" r="38" fill="#f8bbd0" stroke="#c2185b" stroke-width="5"/>
            <path d="M70 95 L100 165 L130 95 Z" fill="#ffcc80" stroke="#e65100" stroke-width="5" stroke-linejoin="round"/>
            <line x1="78" y1="108" x2="122" y2="108" stroke="#e65100" stroke-width="2" opacity="0.4"/>
            <line x1="84" y1="122" x2="116" y2="122" stroke="#e65100" stroke-width="2" opacity="0.4"/>
            <circle cx="90" cy="65" r="6" fill="#ffffff" opacity="0.7"/>
        </svg>
    `
};
