/* Book Engine — one letter per page, like a toddler alphabet book.
   On screen: page through one at a time. In print: every page is laid out
   at a chosen physical size, scaled to the paper, or tiled several per sheet.
   Everything inside a page is sized in container units (cqw), so changing
   the page size scales the whole layout. */

const BOOK_SIZES = {
    '4x4':  { label: '4 × 4 in (mini square)', w: 4,   h: 4,   unit: 'in' },
    '5x5':  { label: '5 × 5 in (square)',      w: 5,   h: 5,   unit: 'in' },
    '6x6':  { label: '6 × 6 in (square)',      w: 6,   h: 6,   unit: 'in' },
    'a6':   { label: 'A6 (105 × 148 mm)',      w: 105, h: 148, unit: 'mm' },
    'a5':   { label: 'A5 (148 × 210 mm)',      w: 148, h: 210, unit: 'mm' }
};

const BOOK_PRINT_MODES = {
    actual: 'Actual size — one page per sheet',
    fit:    'Fit to A4 — one page per sheet, scaled up',
    grid:   'Several per A4 sheet — cut apart'
};

function mountBook(container, letters) {
    let index = 0;
    let sizeKey = '5x5';
    let mode = 'grid';

    const pages = [{ kind: 'cover' }]
        .concat(letters.map(l => ({ kind: 'letter', item: l })))
        .concat([{ kind: 'end' }]);

    function wordHtml(item) {
        const chars = Array.from(item.word);
        const hi = item.highlightIndex || 0;
        return chars.map((c, i) => i === hi ? `<span class="bk-hl">${c}</span>` : c).join('');
    }

    function pageHtml(p, n) {
        if (p.kind === 'cover') {
            return `<section class="book-page bk-cover"><div class="bk-title">বাংলা বর্ণমালা</div>
                <div class="bk-sub">Bangla Alphabet</div><div class="bk-emoji">🌈</div></section>`;
        }
        if (p.kind === 'end') {
            return `<section class="book-page bk-cover"><div class="bk-emoji">⭐</div>
                <div class="bk-title">শেষ</div><div class="bk-sub">The End</div></section>`;
        }
        const it = p.item;
        return `<section class="book-page" data-page="${n}">
            <div class="bk-letter">${it.char}</div>
            <div class="bk-sound">${it.soundText}</div>
            <div class="bk-emoji">${it.emoji}</div>
            <div class="bk-word">${wordHtml(it)}</div>
            <div class="bk-meaning">${it.meaning}</div>
        </section>`;
    }

    container.innerHTML = `
        <div class="book-root">
            <div class="book-controls">
                <a href="#home" class="book-home">✖</a>
                <label>Page size
                    <select id="bk-size">${Object.entries(BOOK_SIZES).map(([k, s]) =>
                        `<option value="${k}"${k === sizeKey ? ' selected' : ''}>${s.label}</option>`).join('')}</select></label>
                <label>Print layout
                    <select id="bk-mode">
                        <option value="actual">Actual size, one per sheet</option>
                        <option value="fit">Fit to A4, one per sheet</option>
                        <option value="grid" selected>Several per A4 sheet (cut)</option>
                    </select></label>
                <button class="print-button" id="bk-print">🖨️ Print book</button>
            </div>
            <div class="book-stage">
                <button class="book-nav" id="bk-prev" aria-label="Previous">◀</button>
                <div class="book-pages" id="bk-pages">${pages.map(pageHtml).join('')}</div>
                <button class="book-nav" id="bk-next" aria-label="Next">▶</button>
            </div>
            <div class="book-count" id="bk-count"></div>
        </div>`;

    const root = container.querySelector('.book-root');
    const printStyle = document.createElement('style');
    document.head.appendChild(printStyle);

    function applySize() {
        const s = BOOK_SIZES[sizeKey];
        root.style.setProperty('--pw', s.w + s.unit);
        root.style.setProperty('--ph', s.h + s.unit);
        root.style.setProperty('--ratio', s.w / s.h);
        root.dataset.mode = mode;
        const pageRule = mode === 'actual'
            ? `@page { size: ${s.w}${s.unit} ${s.h}${s.unit}; margin: 0; }`
            : `@page { size: A4; margin: 10mm; }`;
        printStyle.textContent = pageRule;
    }

    function show() {
        container.querySelectorAll('.book-page').forEach((el, i) =>
            el.classList.toggle('bk-current', i === index));
        container.querySelector('#bk-count').textContent = `${index + 1} / ${pages.length}`;
        container.querySelector('#bk-prev').disabled = index === 0;
        container.querySelector('#bk-next').disabled = index === pages.length - 1;
    }

    function go(d) { index = Math.max(0, Math.min(pages.length - 1, index + d)); show(); }

    container.querySelector('#bk-prev').onclick = () => go(-1);
    container.querySelector('#bk-next').onclick = () => go(1);
    container.querySelector('#bk-size').onchange = e => { sizeKey = e.target.value; applySize(); };
    container.querySelector('#bk-mode').onchange = e => { mode = e.target.value; applySize(); };
    container.querySelector('#bk-print').onclick = () => window.print();

    function onKey(e) {
        if (e.key === 'ArrowRight') go(1);
        else if (e.key === 'ArrowLeft') go(-1);
    }
    document.addEventListener('keydown', onKey);

    applySize();
    show();

    return function unmount() {
        document.removeEventListener('keydown', onKey);
        printStyle.remove();
        container.innerHTML = '';
    };
}
