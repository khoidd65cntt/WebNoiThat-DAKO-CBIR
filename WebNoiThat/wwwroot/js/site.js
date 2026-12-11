document.addEventListener('DOMContentLoaded', () => {
    const searchBox = document.querySelector('.porto-search');
    const searchInput = searchBox?.querySelector('input');
    if (!searchBox || !searchInput) return;

    const style = document.createElement('style');
    style.textContent = `
        .porto-search { position: relative; }
        .dako-search-pop {
            position: absolute; top: calc(100% + 8px); left: 0; right: 0; min-width: 320px;
            background: #ffffff; border: 1px solid #e7e7e7; border-radius: 12px;
            box-shadow: 0 14px 36px rgba(0, 0, 0, 0.14); z-index: 1200;
            max-height: 420px; overflow-y: auto; display: none;
        }
        .dako-search-item {
            display: flex; align-items: center; gap: 12px; padding: 10px 14px;
            text-decoration: none; color: #222529; border-bottom: 1px solid #f2f1ef;
            transition: background 0.15s;
        }
        .dako-search-item:hover { background: #f8f7f5; color: #111111; }
        .dako-search-item img {
            width: 48px; height: 48px; border-radius: 8px; object-fit: cover;
            flex-shrink: 0; background: #f4f4f4;
        }
        .dako-search-info { flex: 1; min-width: 0; }
        .dako-search-name {
            font-size: 13.5px; font-weight: 600; white-space: nowrap;
            overflow: hidden; text-overflow: ellipsis;
        }
        .dako-search-cat { font-size: 11.5px; color: #888888; }
        .dako-search-price { font-size: 13px; font-weight: 700; color: #d97b54; white-space: nowrap; }
        .dako-search-all {
            display: block; text-align: center; padding: 10px; font-size: 12.5px;
            font-weight: 600; color: #222529; background: #f7f6f4; text-decoration: none;
        }
        .dako-search-all:hover { background: #eceae5; color: #111111; }
        .dako-search-empty { padding: 16px; text-align: center; font-size: 13px; color: #777777; }
    `;
    document.head.appendChild(style);

    const pop = document.createElement('div');
    pop.className = 'dako-search-pop';
    searchBox.appendChild(pop);

    const fmtVnd = (n) => new Intl.NumberFormat('vi-VN').format(Math.round(Number(n) || 0)) + ' đ';
    const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

    let timer = null;
    let lastQuery = '';

    async function runSearch(q) {
        if (!q) {
            pop.style.display = 'none';
            pop.innerHTML = '';
            return;
        }
        try {
            const res = await fetch('/Home/GoiYTimKiem?tuKhoa=' + encodeURIComponent(q));
            const items = await res.json();
            if (searchInput.value.trim() !== q) return;

            if (!items.length) {
                pop.innerHTML = `<div class="dako-search-empty">Không tìm thấy sản phẩm cho "${escHtml(q)}"</div>`;
            } else {
                pop.innerHTML = items.map(sp => `
                    <a class="dako-search-item" href="/Home/ChiTiet/${sp.maSanPham}">
                        <img src="${escHtml(sp.anhChinh)}" alt="${escHtml(sp.tenSanPham)}" />
                        <div class="dako-search-info">
                            <div class="dako-search-name">${escHtml(sp.tenSanPham)}</div>
                            <div class="dako-search-cat">${escHtml(sp.tenDanhMuc)}</div>
                        </div>
                        <div class="dako-search-price">${fmtVnd(sp.giaBan)}</div>
                    </a>
                `).join('') + `<a class="dako-search-all" href="/Home/DanhMuc?tuKhoa=${encodeURIComponent(q)}">Xem tất cả kết quả cho "${escHtml(q)}" &rarr;</a>`;
            }
            pop.style.display = 'block';
        } catch {
            pop.style.display = 'none';
        }
    }

    searchInput.setAttribute('autocomplete', 'off');
    searchInput.addEventListener('input', () => {
        const q = searchInput.value.trim();
        lastQuery = q;
        clearTimeout(timer);
        if (!q) {
            pop.style.display = 'none';
            return;
        }
        timer = setTimeout(() => runSearch(q), 200);
    });

    searchInput.addEventListener('focus', () => {
        if (lastQuery && pop.innerHTML) pop.style.display = 'block';
    });

    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') pop.style.display = 'none';
    });

    document.addEventListener('pointerdown', (e) => {
        if (!searchBox.contains(e.target)) pop.style.display = 'none';
    });
});