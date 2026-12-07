/* Printables Engine — renders illustrated sentences in card grid */

function mountPrintables(container, data) {
    const images = window.PRINTABLES_IMAGES || {};

    const cardsHtml = data.map((item, idx) => {
        const svg = images[item.id];
        const imageHtml = svg
            ? `<div class="printable-image" data-image-id="${item.id}">${svg}</div>`
            : `<div class="printable-image-placeholder" data-image-id="${item.id}">🖼️ [${item.imageAlt}]</div>`;

        return `
        <div class="printable-card">
            ${imageHtml}
            <div class="printable-sentence">${item.sentence}</div>
            <div class="printable-pronunciation">${item.pronunciation}</div>
            <div class="printable-sentence-en">${item.sentenceEn}</div>
        </div>
    `;
    }).join('');

    container.innerHTML = `
        <div class="printables-container">
            <div class="printables-header">
                <h1>বাংলাকিডস — মুদ্রণযোগ্য</h1>
                <p>Print these cards and cut into small pages</p>
                <button class="print-button" onclick="window.print()">🖨️ Print</button>
            </div>
            <div class="printables-grid">
                ${cardsHtml}
            </div>
        </div>
    `;

    return function unmount() {
        container.innerHTML = '';
    };
}
